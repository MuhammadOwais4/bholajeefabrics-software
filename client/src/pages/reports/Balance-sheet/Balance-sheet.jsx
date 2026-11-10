import React, { useState, useEffect } from "react";
import { Calendar, RefreshCw, Printer } from "lucide-react";

const API = "https://bholajeefabrics-software.vercel.app/api";

function BalanceSheet() {
  const [startDate, setStartDate] = useState("");
  const [endDate,   setEndDate]   = useState("");
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState(null);

  const [vendors,        setVendors]        = useState([]);
  const [loadingVendors, setLoadingVendors] = useState(false);

  const [currentAssets,        setCurrentAssets]        = useState([]);
  const [fixedAssets,          setFixedAssets]          = useState([]);
  const [currentLiabilities,   setCurrentLiabilities]   = useState([]);
  const [accruedPayments,      setAccruedPayments]      = useState([]);
  const [longTermLiabilities,  setLongTermLiabilities]  = useState([]);
  const [equity,               setEquity]               = useState([]);

  const [totalCurrentAssets,       setTotalCurrentAssets]       = useState(0);
  const [totalFixedAssets,         setTotalFixedAssets]         = useState(0);
  const [totalAssets,              setTotalAssets]              = useState(0);
  const [totalCurrentLiabilities,  setTotalCurrentLiabilities]  = useState(0);
  const [totalAccruedPayments,     setTotalAccruedPayments]     = useState(0);
  const [totalLongTermLiabilities, setTotalLongTermLiabilities] = useState(0);
  const [totalLiabilities,         setTotalLiabilities]         = useState(0);
  const [totalEquity,              setTotalEquity]              = useState(0);
  const [totalLiabilitiesEquity,   setTotalLiabilitiesEquity]   = useState(0);

  useEffect(() => {
    const today     = new Date().toISOString().split("T")[0];
    const yearStart = new Date(new Date().getFullYear(), 0, 1).toISOString().split("T")[0];
    setStartDate(yearStart);
    setEndDate(today);
  }, []);

  useEffect(() => {
    if (startDate && endDate) loadVendors();
  }, [startDate, endDate]);

  useEffect(() => {
    if (startDate && endDate && vendors.length >= 0) loadBalanceSheetData();
  }, [startDate, endDate, vendors]);

  const isCashOrBank = (type = "") => {
    const t = type.toUpperCase();
    return t.includes("CASH") || t.includes("BANK");
  };

  // ── Vendors ───────────────────────────────────────────────────────────────
  const loadVendors = async () => {
    try {
      setLoadingVendors(true);
      const res  = await fetch(`${API}/chart-of-accounts/liabilities`);
      const data = await res.json();
      if (!data.success) throw new Error("Failed");
      // PAYABLES = vendors, Accurued-Payment = alag section
      setVendors((data.data || []).filter(l => l.type === "PAYABLES"));
    } catch { setVendors([]); }
    finally { setLoadingVendors(false); }
  };

  // ── Closing Stock ─────────────────────────────────────────────────────────
  const loadClosingStock = async () => {
    try {
      const data = await fetch(`${API}/products/get-stock`).then(r => r.json());
      if (!data.success) return 0;
      return (data.data || []).reduce((s, p) => s + (p.balanceAmount || 0), 0);
    } catch { return 0; }
  };

  // ── Net Profit ────────────────────────────────────────────────────────────
  const loadNetProfit = async () => {
    try {
      const plJson = await fetch(`${API}/profit-loss?fromDate=${startDate}&toDate=${endDate}&startDate=${startDate}&endDate=${endDate}`).then(r => r.json());
      if (!plJson.success) return 0;
      const plData = plJson.data;

      let salesTotal = plData?.revenue?.totalSales || 0;
      let saleReturnsTotal = plData?.revenue?.totalSaleReturns || 0;
      let saleDiscountTotal = plData?.revenue?.totalSaleDiscounts || 0;

      try {
        const sj = await fetch(`${API}/sales?startDate=${startDate}&endDate=${endDate}`).then(r => r.json());
        const sl = sj?.data ?? (Array.isArray(sj) ? sj : []);
        if (sl.length > 0) {
          const from = new Date(startDate + "T00:00:00"), to = new Date(endDate + "T23:59:59");
          const filtered = sl.filter(s => { const d = new Date(s.date || s.saleDate || s.createdAt); return d >= from && d <= to; });
          if (filtered.length > 0) {
            const calc = filtered.reduce((sum, s) => sum + (s.totalAmount || (s.saleQuantity || s.quantity || 0) * (s.saleRate || s.salePrice || 0)), 0);
            if (calc > salesTotal) salesTotal = calc;
          }
        }
      } catch {}

      try {
        const rj = await fetch(`${API}/sales/return?startDate=${startDate}&endDate=${endDate}`).then(r => r.json());
        const rl = rj?.data ?? (Array.isArray(rj) ? rj : []);
        if (rl.length > 0) {
          const from = new Date(startDate + "T00:00:00"), to = new Date(endDate + "T23:59:59");
          const filtered = rl.filter(r => { const d = new Date(r.date || r.createdAt); return d >= from && d <= to; });
          const calc = filtered.reduce((s, r) => s + (r.refundAmount || 0), 0);
          if (calc > saleReturnsTotal) saleReturnsTotal = calc;
        }
      } catch {}

      const netRevenue = salesTotal - saleReturnsTotal - saleDiscountTotal;

      let ohvTotal = 0;
      try {
        const oj = await fetch(`${API}/overhead-voucher?fromDate=${startDate}&toDate=${endDate}`).then(r => r.json());
        const ol = (oj?.data ?? (Array.isArray(oj) ? oj : [])).filter(v => !v.status || ["SAVED","POSTED"].includes(v.status));
        ohvTotal = ol.reduce((s, v) => s + (v.totalAmount || 0), 0);
      } catch {}

      let closingStockVal = plData?.cogs?.closingStock || 0;
      try {
        const pj = await fetch(`${API}/products`).then(r => r.json());
        const pl = pj?.data ?? (Array.isArray(pj) ? pj : []);
        if (pl.length > 0) {
          const calc = pl.reduce((sum, p) => {
            const qty  = p.balanceQty ?? p.balance_qty ?? p.balanceQuantity ?? 0;
            const rate = p.purchaseRate ?? p.purchase_rate ?? p.costPrice ?? p.price ?? 0;
            return sum + (Number(qty) * Number(rate));
          }, 0);
          if (calc > 0) closingStockVal = calc;
        }
      } catch {}

      const cogsAvailable = (plData?.cogs?.cogsAvailableForSale || 0) + ohvTotal;
      const cogsTotal     = cogsAvailable - closingStockVal;
      const grossProfit   = netRevenue - cogsTotal;

      let vouchersTotal = 0;
      try {
        const [cr, br, jr] = await Promise.all([
          fetch(`${API}/vouchers?type=CPV&fromDate=${startDate}&toDate=${endDate}`).catch(() => null),
          fetch(`${API}/vouchers?type=BPV&fromDate=${startDate}&toDate=${endDate}`).catch(() => null),
          fetch(`${API}/vouchers?type=JV&fromDate=${startDate}&toDate=${endDate}`).catch(() => null),
        ]);
        const pv = async (res) => {
          if (!res || !res.ok) return 0;
          const j = await res.json();
          const l = j?.data ?? (Array.isArray(j) ? j : []);
          const from = new Date(startDate + "T00:00:00"), to = new Date(endDate + "T23:59:59");
          return l.filter(v => {
            const d = new Date(v.voucherDate || v.date || v.createdAt);
            return d >= from && d <= to && (!v.status || ["SAVED","POSTED","APPROVED","ACTIVE","draft","posted"].includes(v.status));
          }).reduce((s, v) => s + Number(v.totalAmount || v.amount || 0), 0);
        };
        const [c, b, j] = await Promise.all([pv(cr), pv(br), pv(jr)]);
        vouchersTotal = c + b + j;
      } catch {}

      const finalExpenses = vouchersTotal > 0 ? vouchersTotal : (plData?.expenses?.totalExpenses || 0);
      const otherIncome   = plData?.otherIncome?.totalOtherIncome || 0;
      return grossProfit - finalExpenses + otherIncome;
    } catch { return 0; }
  };

  // ── Tax Account Balances ──────────────────────────────────────────────────
  const loadTaxAccountBalances = async () => {
    const TAX_CODES = [
      { code: "TAX-0025-PAY", name: "Withholding Tax 0.25% Payable", category: "Liabilities", type: "TAX-WHT-PAYABLE" },
      { code: "TAX-0050-PAY", name: "Withholding Tax 0.50% Payable", category: "Liabilities", type: "TAX-WHT-PAYABLE" },
      { code: "TAX-0100-PAY", name: "Withholding Tax 1% Payable",    category: "Liabilities", type: "TAX-WHT-PAYABLE" },
      { code: "TAX-ADV-0025", name: "Advance Tax 0.25%",             category: "Assets",      type: "TAX-ADVANCE"    },
      { code: "TAX-ADV-0050", name: "Advance Tax 0.50%",             category: "Assets",      type: "TAX-ADVANCE"    },
      { code: "TAX-ADV-0100", name: "Advance Tax 1%",                category: "Assets",      type: "TAX-ADVANCE"    },
    ];
    const results = [];
    for (const tax of TAX_CODES) {
      try {
        const params = new URLSearchParams({ accountCode: tax.code, accountName: tax.name, fromDate: startDate, toDate: endDate });
        const data   = await fetch(`${API}/ledgers/account-ledger?${params}`).then(r => r.json());
        const bal = data.success ? (data.data?.summary?.closingBalance || 0) : 0;
        if (bal !== 0) results.push({ ...tax, balance: bal });
      } catch {}
    }
    return results;
  };

  // ── Get ledger closing balance ────────────────────────────────────────────
  const getLedgerBalance = async (code, name, fallback = 0) => {
    try {
      const params = new URLSearchParams({ accountCode: code || "", accountName: name || "", fromDate: startDate, toDate: endDate });
      const data   = await fetch(`${API}/ledgers/account-ledger?${params}`).then(r => r.json());
      if (data.success) {
        const ledgerBal  = data.data?.summary?.closingBalance || 0;
        const entryCount = data.data?.entries?.length || 0;
        if (entryCount > 0) return ledgerBal;
        return fallback;
      }
      return fallback;
    } catch {
      return fallback;
    }
  };

  // ── MAIN LOAD ─────────────────────────────────────────────────────────────
  const loadBalanceSheetData = async () => {
    try {
      setLoading(true);
      setError(null);

      // ✅ Chart-of-accounts/liabilities se SAARI liabilities fetch karo
      const [stockValue, netProfitValue, taxAccounts, accountsData, liabilitiesData] = await Promise.all([
        loadClosingStock(),
        loadNetProfit(),
        loadTaxAccountBalances(),
        fetch(`${API}/ledgers/accounts`).then(r => r.json()),
        fetch(`${API}/chart-of-accounts/liabilities`).then(r => r.json()),
      ]);

      if (!accountsData.success) throw new Error("Failed to fetch accounts");

      const currentAssetsList       = [];
      const fixedAssetsList         = [];
      const currentLiabilitiesList  = [];
      const accruedPaymentsList     = [];   // ✅ Accurued-Payment type
      const longTermLiabilitiesList = [];
      const equityList              = [];

      // ── ✅ Vendors (PAYABLES type) — ledger se exact balance ─────────────
      const payableAccounts = (liabilitiesData.success ? liabilitiesData.data || [] : [])
        .filter(l => l.type === "PAYABLES");

      for (const vendor of payableAccounts) {
        const bal = await getLedgerBalance(vendor.code, vendor.name, vendor.balance || 0);
        currentLiabilitiesList.push({
          code: vendor.code,
          name: `${vendor.name} (${vendor.code})`,
          type: "PAYABLES",
          balance: bal,
          category: "Liabilities",
          isVendor: true,
        });
      }

      // ── ✅ Accurued-Payment type — ledger se exact balance ────────────────
      const accruedAccounts = (liabilitiesData.success ? liabilitiesData.data || [] : [])
        .filter(l => l.type === "Accurued-Payment");

      for (const acc of accruedAccounts) {
        const bal = await getLedgerBalance(acc.code, acc.name, acc.balance || 0);
        // Zero balance bhi show karo agar account exist karta hai
        accruedPaymentsList.push({
          code:      acc.code,
          name:      acc.name,
          type:      "Accurued-Payment",
          balance:   bal,
          category:  "Liabilities",
          isAccrued: true,
        });
      }

      // WHT → Current Liabilities
      taxAccounts.filter(t => t.type === "TAX-WHT-PAYABLE").forEach(t =>
        currentLiabilitiesList.push({ code: t.code, name: t.name, type: t.type, balance: t.balance, category: "Liabilities", isWHT: true })
      );

      // Advance Tax → Current Assets
      taxAccounts.filter(t => t.type === "TAX-ADVANCE").forEach(t =>
        currentAssetsList.push({ code: t.code, name: t.name, type: t.type, balance: t.balance, category: "Assets", isAdvanceTax: true })
      );

      // Cash/Bank
      const cashBankAccs = accountsData.data.filter(acc =>
        acc.category === "Assets" && isCashOrBank(acc.type || "")
      );
      const cashBankBals = await Promise.all(
        cashBankAccs.map(acc => getLedgerBalance(acc.code, acc.name, acc.balance || 0))
      );
      cashBankAccs.forEach((acc, idx) => {
        const bal  = cashBankBals[idx];
        const t    = String(acc.type || "").toUpperCase();
        const icon = t.includes("BANK") ? "🏦" : "💵";
        currentAssetsList.push({
          code: acc.code, name: `${icon} ${acc.name}`,
          type: acc.type, balance: bal,
          category: "Assets", isCashBank: true, isBank: t.includes("BANK"),
        });
      });

      // Other accounts from ledgers/accounts
      accountsData.data.forEach(acc => {
        const rawBalance = acc.balance || 0;
        const isVendorOrAccrued = acc.category === "Liabilities"; // liabilities already handled above
        const isTaxAcc = String(acc.code || "").startsWith("TAX-");
        const isCB     = acc.category === "Assets" && isCashOrBank(acc.type || "");

        if (isVendorOrAccrued || isTaxAcc || isCB) return;
        if (rawBalance === 0) return;

        const accountData = { code: acc.code, name: acc.name || "Unknown", type: acc.type, balance: rawBalance, category: acc.category };

        if (acc.category === "Assets") {
          const t = String(acc.type || "").toLowerCase();
          if (t.includes("inventory") || t.includes("stock") || t.includes("raw material") || t.includes("purchases")) return;
          if (t.includes("receivable") || t === "receivables") {
            accountData.name = `${accountData.name} (Customer)`;
            currentAssetsList.push(accountData);
          } else if (t.includes("current")) {
            currentAssetsList.push(accountData);
          } else {
            fixedAssetsList.push(accountData);
          }
        } else if (acc.category === "Equity") {
          equityList.push(accountData);
        }
      });

      // Closing Stock
      currentAssetsList.push({ code: "CLOSING_STOCK", name: "Closing Stock (Inventory)", type: "INVENTORY", balance: stockValue, category: "Assets", isClosingStock: true });

      // Net Profit/Loss
      equityList.push({ code: "NET_PROFIT", name: netProfitValue >= 0 ? "Net Profit (Current Period)" : "Net Loss (Current Period)", type: "NET_PROFIT", balance: netProfitValue, category: "Equity", isNetProfit: true });

      setCurrentAssets(currentAssetsList);
      setFixedAssets(fixedAssetsList);
      setCurrentLiabilities(currentLiabilitiesList);
      setAccruedPayments(accruedPaymentsList);
      setLongTermLiabilities(longTermLiabilitiesList);
      setEquity(equityList);

      const curA  = currentAssetsList.reduce((s, a) => s + a.balance, 0);
      const fixA  = fixedAssetsList.reduce((s, a) => s + a.balance, 0);
      const totA  = curA + fixA;
      const curL  = currentLiabilitiesList.reduce((s, l) => s + l.balance, 0);
      const accrL = accruedPaymentsList.reduce((s, l) => s + l.balance, 0);
      const ltL   = longTermLiabilitiesList.reduce((s, l) => s + l.balance, 0);
      const totL  = curL + accrL + ltL;
      const totE  = equityList.reduce((s, e) => s + e.balance, 0);
      const totLE = totL + totE;

      setTotalCurrentAssets(curA);
      setTotalFixedAssets(fixA);
      setTotalAssets(totA);
      setTotalCurrentLiabilities(curL);
      setTotalAccruedPayments(accrL);
      setTotalLongTermLiabilities(ltL);
      setTotalLiabilities(totL);
      setTotalEquity(totE);
      setTotalLiabilitiesEquity(totLE);

    } catch (err) {
      console.error("Balance sheet error:", err);
      setError(err.message || "Failed to load balance sheet");
    } finally {
      setLoading(false);
    }
  };

  // ── Format helpers ────────────────────────────────────────────────────────
  const fmt = (v) =>
    new Intl.NumberFormat("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v || 0);

  const fmtBalance = (v, positiveColor = "#000") => ({
    value:    v < 0 ? `(${fmt(Math.abs(v))})` : fmt(v),
    color:    v < 0 ? "#dc2626" : positiveColor,
    negative: v < 0,
  });

  const fmtRange = () => {
    if (!startDate || !endDate) return "";
    return `From ${new Date(startDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} to ${new Date(endDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
  };

  const sHdr   = { backgroundColor: "#3f64a8", color: "white", fontWeight: "bold", padding: "10px 15px", fontSize: "16px" };
  const subHdr = (mt = "10px") => ({ background: "#e6edf8", fontWeight: "700", padding: "8px 15px", marginTop: mt });
  const subTot = { display: "flex", justifyContent: "space-between", padding: "10px 15px", backgroundColor: "#f8f9fa", fontWeight: "600", borderTop: "1px solid #dee2e6" };
  const iRow   = (bg) => ({ display: "flex", justifyContent: "space-between", padding: "6px 15px 6px 0", borderBottom: "1px solid #f0f0f0", backgroundColor: bg || "#fff" });

  const vendorCount  = currentLiabilities.filter(l => l.isVendor).length;

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto", padding: "20px", fontFamily: "system-ui, -apple-system, sans-serif" }}>

      {/* Controls */}
      <div style={{ marginBottom: "30px", padding: "20px", backgroundColor: "#f8f9fa", borderRadius: "8px", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: "15px", flexWrap: "wrap" }}>
          {[["Start Date", startDate, setStartDate], ["End Date", endDate, setEndDate]].map(([label, val, setter], i) => (
            <div key={i} style={{ flex: "1", minWidth: "200px" }}>
              <label style={{ display: "block", marginBottom: "8px", fontWeight: "600", color: "#495057", fontSize: "14px" }}>
                <Calendar style={{ width: "16px", height: "16px", display: "inline", marginRight: "5px" }} />{label}:
              </label>
              <input type="date" value={val} onChange={e => setter(e.target.value)}
                style={{ width: "100%", padding: "10px 12px", border: "2px solid #dee2e6", borderRadius: "6px", fontSize: "14px" }} />
            </div>
          ))}
          <button onClick={loadVendors} disabled={loading || loadingVendors || !startDate || !endDate}
            style={{ padding: "10px 20px", backgroundColor: loading ? "#6c757d" : "#0d6efd", color: "white", border: "none", borderRadius: "6px", cursor: loading ? "not-allowed" : "pointer", fontWeight: "500", fontSize: "14px", display: "flex", alignItems: "center", gap: "8px" }}>
            <RefreshCw style={{ width: "16px", height: "16px" }} />
            {loading ? "Loading..." : "Refresh"}
          </button>
          <button onClick={() => window.print()} disabled={loading}
            style={{ padding: "10px 20px", backgroundColor: "#198754", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "500", fontSize: "14px", display: "flex", alignItems: "center", gap: "8px" }}>
            <Printer style={{ width: "16px", height: "16px" }} /> Print
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: "15px", backgroundColor: "#f8d7da", color: "#721c24", border: "1px solid #f5c6cb", borderRadius: "6px", marginBottom: "20px" }}>
          ⚠️ {error}
        </div>
      )}

      <h2 style={{ color: "#2c5ca9", textAlign: "center", marginBottom: "5px", fontSize: "28px", fontWeight: "700" }}>
        BHOLA JEE FABRICS<br />Balance Sheet
      </h2>
      <p style={{ textAlign: "center", fontSize: "14px", color: "#6c757d", marginBottom: "40px" }}>{fmtRange()}</p>

      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "#6c757d" }}>
          <div style={{ display: "inline-block", width: "40px", height: "40px", border: "4px solid #f3f3f3", borderTop: "4px solid #3f64a8", borderRadius: "50%", animation: "spin 1s linear infinite" }} />
          <style>{`@keyframes spin{0%{transform:rotate(0deg)}100%{transform:rotate(360deg)}}`}</style>
          <p style={{ marginTop: "15px" }}>Loading Balance Sheet...</p>
        </div>
      ) : (
        <>
          {/* ══ ASSETS ══ */}
          <div style={sHdr}>Assets</div>

          <div style={subHdr()}>Current Assets</div>
          <div style={{ paddingLeft: "25px", backgroundColor: "#fff" }}>
            {currentAssets.length === 0
              ? <div style={{ padding: "10px 0", color: "#999", fontSize: "14px" }}>No current assets</div>
              : currentAssets.map((a, i) => {
                const f = fmtBalance(a.balance,
                  a.isClosingStock ? "#16a34a" :
                  a.isCashBank     ? "#0369a1" :
                  a.isAdvanceTax   ? "#6366f1" : "#000"
                );
                return (
                  <div key={i} style={iRow(
                    a.isClosingStock ? "#f0fff4" :
                    a.isCashBank     ? "#f0f7ff" :
                    a.isAdvanceTax   ? "#eef2ff" : "#fff"
                  )}>
                    <span style={{ fontSize: "15px", color: "#000", fontWeight: (a.isClosingStock || a.isCashBank || a.isAdvanceTax) ? "600" : "normal" }}>
                      {a.name}
                      {a.isClosingStock && <span style={{ fontSize: "11px", color: "#16a34a", marginLeft: "8px" }}>[Inventory]</span>}
                      {a.isAdvanceTax   && <span style={{ fontSize: "11px", color: "#6366f1", marginLeft: "8px" }}>[Advance Tax]</span>}
                      {a.isCashBank     && <span style={{ fontSize: "11px", color: "#0369a1", marginLeft: "8px" }}>[{a.isBank ? "Bank Account" : "Cash Account"}]</span>}
                    </span>
                    <span style={{ fontSize: "15px", fontFamily: "monospace", minWidth: "130px", textAlign: "right", fontWeight: (a.isClosingStock || a.isCashBank || a.isAdvanceTax) ? "600" : "normal", color: f.color }}>
                      {f.value}
                    </span>
                  </div>
                );
              })
            }
          </div>
          <div style={subTot}>
            <span>Total Current Assets</span>
            <span style={{ fontFamily: "monospace", color: totalCurrentAssets < 0 ? "#dc2626" : "#000" }}>
              {fmtBalance(totalCurrentAssets).value}
            </span>
          </div>

          <div style={subHdr("15px")}>Fixed (Long-Term) Assets</div>
          <div style={{ paddingLeft: "25px", backgroundColor: "#fff" }}>
            {fixedAssets.length === 0
              ? <div style={{ padding: "10px 0", color: "#999", fontSize: "14px" }}>No fixed assets</div>
              : fixedAssets.map((a, i) => {
                const f = fmtBalance(a.balance);
                return (
                  <div key={i} style={iRow()}>
                    <span style={{ fontSize: "15px", color: "#000" }}>{a.name}</span>
                    <span style={{ fontSize: "15px", fontFamily: "monospace", minWidth: "130px", textAlign: "right", color: f.color }}>{f.value}</span>
                  </div>
                );
              })
            }
          </div>
          <div style={subTot}>
            <span>Total Fixed Assets</span>
            <span style={{ fontFamily: "monospace", color: totalFixedAssets < 0 ? "#dc2626" : "#000" }}>
              {fmtBalance(totalFixedAssets).value}
            </span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", padding: "15px", backgroundColor: "#d1e7dd", fontWeight: "700", fontSize: "17px", marginTop: "15px", borderTop: "2px solid #0f5132", borderBottom: "2px solid #0f5132" }}>
            <span>TOTAL ASSETS</span>
            <span style={{ fontFamily: "monospace", color: totalAssets < 0 ? "#dc2626" : "#0f5132" }}>
              {fmtBalance(totalAssets, "#0f5132").value}
            </span>
          </div>

          {/* ══ LIABILITIES & EQUITY ══ */}
          <div style={{ ...sHdr, marginTop: "30px" }}>Liabilities and Owner's Equity</div>

          {/* Current Liabilities — Vendors (PAYABLES) */}
          <div style={subHdr()}>Current Liabilities ({vendorCount} vendors)</div>
          <div style={{ paddingLeft: "25px", backgroundColor: "#fff" }}>
            {currentLiabilities.length === 0
              ? <div style={{ padding: "10px 0", color: "#999", fontSize: "14px" }}>No current liabilities</div>
              : currentLiabilities.map((l, i) => {
                const defColor = l.isVendor ? "#d63384" : l.isWHT ? "#9333ea" : "#000";
                const f = fmtBalance(l.balance, defColor);
                return (
                  <div key={i} style={iRow(l.isVendor ? "#fff8f0" : l.isWHT ? "#fff0f5" : "#fff")}>
                    <span style={{ fontSize: "15px", color: "#000" }}>
                      {l.name}
                      {l.isVendor && <span style={{ fontSize: "11px", color: "#666",   marginLeft: "8px" }}>[Vendor Payable]</span>}
                      {l.isWHT   && <span style={{ fontSize: "11px", color: "#9333ea", marginLeft: "8px" }}>[WHT Payable]</span>}
                    </span>
                    <span style={{ fontSize: "15px", fontFamily: "monospace", minWidth: "130px", textAlign: "right", fontWeight: (l.isVendor || l.isWHT) ? "600" : "normal", color: f.color }}>
                      {f.value}
                    </span>
                  </div>
                );
              })
            }
          </div>
          <div style={subTot}>
            <span>Total Current Liabilities</span>
            <span style={{ fontFamily: "monospace", color: totalCurrentLiabilities < 0 ? "#dc2626" : "#000" }}>
              {fmtBalance(totalCurrentLiabilities).value}
            </span>
          </div>

          {/* ✅ Accrued Payments — Accurued-Payment type se real data */}
          <div style={subHdr("15px")}>
            Accrued Payments
            <span style={{ fontSize: "12px", fontWeight: "400", marginLeft: "10px", color: "#6b21a8" }}>
              ({accruedPayments.length} accounts)
            </span>
          </div>
          <div style={{ paddingLeft: "25px", backgroundColor: "#fff" }}>
            {accruedPayments.length === 0 ? (
              <div style={{ padding: "10px 0", color: "#999", fontSize: "14px" }}>
                No accrued payment accounts found
              </div>
            ) : accruedPayments.map((l, i) => {
              const f = fmtBalance(l.balance, "#7c3aed");
              return (
                <div key={i} style={iRow("#faf5ff")}>
                  <span style={{ fontSize: "15px", color: "#000", fontWeight: "600" }}>
                    {l.name}
                    <span style={{ fontSize: "11px", color: "#7c3aed", marginLeft: "8px" }}>[Accrued Payment]</span>
                  </span>
                  <span style={{ fontSize: "15px", fontFamily: "monospace", minWidth: "130px", textAlign: "right", fontWeight: "600", color: f.color }}>
                    {f.value}
                  </span>
                </div>
              );
            })}
          </div>
          <div style={subTot}>
            <span>Total Accrued Payments</span>
            <span style={{ fontFamily: "monospace", color: totalAccruedPayments < 0 ? "#dc2626" : "#000" }}>
              {fmtBalance(totalAccruedPayments).value}
            </span>
          </div>

          {longTermLiabilities.length > 0 && (
            <>
              <div style={subHdr("15px")}>Long-Term Liabilities</div>
              <div style={{ paddingLeft: "25px", backgroundColor: "#fff" }}>
                {longTermLiabilities.map((l, i) => {
                  const f = fmtBalance(l.balance);
                  return (
                    <div key={i} style={iRow()}>
                      <span style={{ fontSize: "15px", color: "#000" }}>{l.name}</span>
                      <span style={{ fontSize: "15px", fontFamily: "monospace", minWidth: "130px", textAlign: "right", color: f.color }}>{f.value}</span>
                    </div>
                  );
                })}
              </div>
              <div style={subTot}>
                <span>Total Long-Term Liabilities</span>
                <span style={{ fontFamily: "monospace", color: totalLongTermLiabilities < 0 ? "#dc2626" : "#000" }}>
                  {fmtBalance(totalLongTermLiabilities).value}
                </span>
              </div>
            </>
          )}

          <div style={subHdr("15px")}>Owner's Equity</div>
          <div style={{ paddingLeft: "25px", backgroundColor: "#fff" }}>
            {equity.length === 0
              ? <div style={{ padding: "10px 0", color: "#999", fontSize: "14px" }}>No equity accounts</div>
              : equity.map((e, i) => {
                const defColor = e.isNetProfit ? (e.balance >= 0 ? "#16a34a" : "#dc2626") : "#000";
                const f = fmtBalance(e.balance, defColor);
                return (
                  <div key={i} style={iRow(e.isNetProfit ? (e.balance >= 0 ? "#f0fff4" : "#fff5f5") : "#fff")}>
                    <span style={{ fontSize: "15px", color: "#000", fontWeight: e.isNetProfit ? "700" : "normal" }}>
                      {e.name}
                      {e.isNetProfit && (
                        <span style={{ fontSize: "11px", marginLeft: "8px", color: defColor }}>
                          [{e.balance >= 0 ? "Profit" : "Loss"} — from P&L]
                        </span>
                      )}
                    </span>
                    <span style={{ fontSize: "15px", fontFamily: "monospace", minWidth: "130px", textAlign: "right", fontWeight: e.isNetProfit ? "700" : "normal", color: f.color }}>
                      {f.value}
                    </span>
                  </div>
                );
              })
            }
          </div>
          <div style={subTot}>
            <span>Total Owner's Equity</span>
            <span style={{ fontFamily: "monospace", color: totalEquity < 0 ? "#dc2626" : "#000" }}>
              {fmtBalance(totalEquity).value}
            </span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", padding: "15px", backgroundColor: "#cfe2ff", fontWeight: "700", fontSize: "17px", marginTop: "15px", borderTop: "2px solid #084298", borderBottom: "2px solid #084298" }}>
            <span>TOTAL LIABILITIES AND OWNER'S EQUITY</span>
            <span style={{ fontFamily: "monospace", color: totalLiabilitiesEquity < 0 ? "#dc2626" : "#084298" }}>
              {fmtBalance(totalLiabilitiesEquity, "#084298").value}
            </span>
          </div>

          {Math.abs(totalAssets - totalLiabilitiesEquity) > 0.01 ? (
            <div style={{ marginTop: "20px", padding: "15px", backgroundColor: "#fff3cd", border: "1px solid #ffc107", borderRadius: "6px", color: "#856404" }}>
              ⚠️ Balance Sheet not balanced! Difference: {fmt(Math.abs(totalAssets - totalLiabilitiesEquity))}
            </div>
          ) : (
            <div style={{ marginTop: "20px", padding: "15px", backgroundColor: "#d1e7dd", border: "1px solid #198754", borderRadius: "6px", color: "#0f5132" }}>
              ✅ Balance Sheet is balanced!
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default BalanceSheet;