const Asset = require("../models/chart-of-accounts/Asset")
const Equity = require("../models/chart-of-accounts/Equity")
const Expense = require("../models/chart-of-accounts/Expense")
const Liability = require("../models/chart-of-accounts/Liabilitys")
const Revenue = require("../models/chart-of-accounts/Revenue")
const Product = require("../models/Product")
const Sale = require("../models/Sale")
const Voucher = require("../models/Voucher")
const Ledger = require("../models/Leader")
const SaleDiscount = require("../models/Sale-discount")
const PurchasesDiscount = require("../models/Purchases-discount")
const { SupplierPaymentVoucher } = require("../models/Supplierpaymentvouchers")
const { CustomerReceiptVoucher } = require("../models/CustomerReceiptVoucher")
const OverheadVoucher = require("../models/Overheadcategory")

// ═══════════════════════════════════════════════════════════════════════════════
// HARDCODED TAX ACCOUNTS
// ═══════════════════════════════════════════════════════════════════════════════
const HARDCODED_TAX_ACCOUNTS = [
  { code: "TAX-0025-PAY", name: "Withholding Tax 0.25% Payable", type: "TAX-WHT-PAYABLE", fullName: "TAX-0025-PAY - WHT 0.25% Payable", category: "Liabilities", normalBalance: "credit", balance: 0, rate: 0.0025 },
  { code: "TAX-0050-PAY", name: "Withholding Tax 0.50% Payable", type: "TAX-WHT-PAYABLE", fullName: "TAX-0050-PAY - WHT 0.50% Payable", category: "Liabilities", normalBalance: "credit", balance: 0, rate: 0.005  },
  { code: "TAX-0100-PAY", name: "Withholding Tax 1% Payable",    type: "TAX-WHT-PAYABLE", fullName: "TAX-0100-PAY - WHT 1% Payable",    category: "Liabilities", normalBalance: "credit", balance: 0, rate: 0.01   },
  { code: "TAX-ADV-0025", name: "Advance Tax 0.25%", type: "TAX-ADVANCE", fullName: "TAX-ADV-0025 - Advance Tax 0.25%", category: "Assets", normalBalance: "debit", balance: 0, rate: 0.0025 },
  { code: "TAX-ADV-0050", name: "Advance Tax 0.50%", type: "TAX-ADVANCE", fullName: "TAX-ADV-0050 - Advance Tax 0.50%", category: "Assets", normalBalance: "debit", balance: 0, rate: 0.005  },
  { code: "TAX-ADV-0100", name: "Advance Tax 1%",    type: "TAX-ADVANCE", fullName: "TAX-ADV-0100 - Advance Tax 1%",    category: "Assets", normalBalance: "debit", balance: 0, rate: 0.01   },
]

const TAX_ACCOUNT_MAP = {}
HARDCODED_TAX_ACCOUNTS.forEach(t => { TAX_ACCOUNT_MAP[t.code] = t })

function isTaxAccount(code, name) {
  const c = (code || "").toUpperCase()
  const n = (name || "").toLowerCase()
  return HARDCODED_TAX_ACCOUNTS.some(t => t.code === c || t.name.toLowerCase() === n)
}

// ═══════════════════════════════════════════════════════════════════════════════
// STRICT matchAccount
// ═══════════════════════════════════════════════════════════════════════════════
function matchAccount(value, code, name) {
  if (!value || (!code && !name)) return false
  const v = value.toLowerCase().trim()
  const c = (code || "").toLowerCase().trim()
  const n = (name || "").toLowerCase().trim()
  if (v === "sales discount" || v === "sales-disc") return c === "sales-disc" || n === "sales discount"
  if (v === "purchases discount" || v === "purch-disc") return c === "purch-disc" || n === "purchases discount"
  if (v.startsWith("tax-") || v.startsWith("withholding") || v.startsWith("advance tax")) return v === c || v === n
  if (c.length > 0 && v === c) return true
  if (n.length > 0 && v === n) return true
  if (c.length >= 5 && v.length >= 5 && (v.includes(c) || c.includes(v))) return true
  if (n.length >= 5 && v.length >= 5 && (v.includes(n) || n.includes(v))) return true
  return false
}

// ═══════════════════════════════════════════════════════════════════════════════
// matchAccruedAccount
// ═══════════════════════════════════════════════════════════════════════════════
function matchAccruedAccount(ohv, accountCode, accountName) {
  const crAccount  = (ohv.account     || "").toString().toLowerCase().trim()
  const crCode     = (ohv.accountCode || "").toString().toLowerCase().trim()
  const crName     = (ohv.accountName || "").toString().toLowerCase().trim()
  const targetCode = (accountCode || "").toLowerCase().trim()
  const targetName = (accountName || "").toLowerCase().trim()

  if (targetCode && crCode && crCode === targetCode) return true
  if (targetName && crName && crName === targetName) return true
  if (targetCode && crAccount && crAccount === targetCode) return true
  if (targetName && crAccount && crAccount === targetName) return true
  if (targetName.length >= 5 && crName.length >= 5 && (crName.includes(targetName) || targetName.includes(crName))) return true
  if (targetCode.length >= 4 && crCode.length >= 4 && (crCode.includes(targetCode) || targetCode.includes(crCode))) return true
  return false
}

// ═══════════════════════════════════════════════════════════════════════════════
// GET /api/ledgers/accounts
// ═══════════════════════════════════════════════════════════════════════════════
const getAllAccounts = async (req, res) => {
  try {
    const [assets, equity, expenses, liabilities, revenue] = await Promise.all([
      Asset.find({ isActive: true }).select("code name type balance").lean(),
      Equity.find({ isActive: true }).select("code name type balance").lean(),
      Expense.find({ isActive: true }).select("code name type balance").lean(),
      Liability.find({ isActive: true }).select("code name type balance").lean(),
      Revenue.find({ isActive: true }).select("code name type balance").lean(),
    ])

    const saleDiscountCount     = await SaleDiscount.countDocuments()
    const purchaseDiscountCount = await PurchasesDiscount.countDocuments()

    const allAccounts = [
      ...assets.map(acc      => ({ code: acc.code, name: acc.name, type: acc.type, balance: acc.balance || 0, fullName: `${acc.code} - ${acc.name}`, category: "Assets",      normalBalance: "debit"  })),
      ...equity.map(acc      => ({ code: acc.code, name: acc.name, type: acc.type, balance: acc.balance || 0, fullName: `${acc.code} - ${acc.name}`, category: "Equity",      normalBalance: "credit" })),
      ...expenses.map(acc    => ({ code: acc.code, name: acc.name, type: acc.type, balance: acc.balance || 0, fullName: `${acc.code} - ${acc.name}`, category: "Expenses",    normalBalance: "debit"  })),
      ...liabilities.map(acc => ({ code: acc.code, name: acc.name, type: acc.type, balance: acc.balance || 0, fullName: `${acc.code} - ${acc.name}`, category: "Liabilities", normalBalance: "credit" })),
      ...revenue.map(acc     => ({ code: acc.code, name: acc.name, type: acc.type, balance: acc.balance || 0, fullName: `${acc.code} - ${acc.name}`, category: "Revenue",     normalBalance: "credit" })),
    ]

    if (saleDiscountCount > 0)
      allAccounts.push({ code: "SALES-DISC", name: "SALES DISCOUNT", type: "SALES DISCOUNT", balance: 0, fullName: "SALES-DISC - SALES DISCOUNT", category: "Expenses", normalBalance: "debit" })
    if (purchaseDiscountCount > 0)
      allAccounts.push({ code: "PURCH-DISC", name: "PURCHASES DISCOUNT", type: "PURCHASES DISCOUNT", balance: 0, fullName: "PURCH-DISC - PURCHASES DISCOUNT", category: "Revenue", normalBalance: "credit" })

    const ohvCount = await OverheadVoucher.countDocuments({ status: { $in: ["SAVED", "POSTED"] } })
    if (ohvCount > 0) {
      allAccounts.push({
        code: "OHV-EXP", name: "Overhead Expenses", type: "OVERHEAD", balance: 0,
        fullName: "OHV-EXP - Overhead Expenses", category: "Expenses", normalBalance: "debit",
      })
    }

    const spvWithTax = await SupplierPaymentVoucher.find({ taxRate: { $gt: 0 } }, { taxRate: 1, _id: 0 }).lean()
    const crvWithTax = await CustomerReceiptVoucher.find({ taxRate: { $gt: 0 } }, { taxRate: 1, _id: 0 }).lean()

    if (spvWithTax.length > 0) {
      HARDCODED_TAX_ACCOUNTS.filter(t => t.type === "TAX-WHT-PAYABLE").forEach(t => allAccounts.push({ ...t }))
    }
    if (crvWithTax.length > 0) {
      HARDCODED_TAX_ACCOUNTS.filter(t => t.type === "TAX-ADVANCE").forEach(t => allAccounts.push({ ...t }))
    }

    for (const account of allAccounts) {
      try {
        const searchCriteria = account.code === "SALES-DISC" || account.code === "PURCH-DISC"
          ? { $or: [{ accountName: account.name }, { accountCode: account.code }] }
          : { accountCode: account.code }
        const ledgerEntries = await Ledger.find(searchCriteria)
          .sort({ date: 1, createdAt: 1 }).select("debit credit balance").lean()
        if (ledgerEntries.length > 0)
          account.balance = ledgerEntries[ledgerEntries.length - 1].balance || 0
      } catch (err) {
        console.error(`❌ Balance error for ${account.code}:`, err.message)
      }
    }

allAccounts.sort((a, b) => String(a.code || "").localeCompare(String(b.code || "")))
    console.log(`📊 Returning ${allAccounts.length} accounts`)
    res.status(200).json({ success: true, count: allAccounts.length, data: allAccounts })
  } catch (error) {
    console.error("Error fetching accounts:", error)
    res.status(500).json({ success: false, message: "Error fetching accounts", error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// GET /api/ledgers/account-ledger
// ═══════════════════════════════════════════════════════════════════════════════
const getAccountLedger = async (req, res) => {
  try {
    const { accountCode, accountName, fromDate, toDate } = req.query

    if (!accountCode && !accountName)
      return res.status(400).json({ success: false, message: "Account code or name is required" })
    if (!fromDate || !toDate)
      return res.status(400).json({ success: false, message: "From date and to date are required" })

    const from = new Date(fromDate + "T00:00:00")
    const to   = new Date(toDate   + "T23:59:59")

    const isDiscountAccount =
      accountCode === "SALES-DISC" || accountCode === "PURCH-DISC" ||
      accountName === "SALES DISCOUNT" || accountName === "PURCHASES DISCOUNT"

    const isTaxAcc   = isTaxAccount(accountCode, accountName)
    const taxAccInfo = isTaxAcc
      ? HARDCODED_TAX_ACCOUNTS.find(
          t => t.code === (accountCode || "").toUpperCase() ||
               t.name.toLowerCase() === (accountName || "").toLowerCase()
        )
      : null

    let normalBalance    = "debit"
    let finalAccountCode = accountCode
    let finalAccountName = accountName
    let accountCategory  = "Assets"

    if (isTaxAcc && taxAccInfo) {
      normalBalance    = taxAccInfo.normalBalance
      finalAccountCode = taxAccInfo.code
      finalAccountName = taxAccInfo.name
      accountCategory  = taxAccInfo.category
    } else {
      const accountInfo = await findAccountInfo(accountCode && accountCode.trim() ? accountCode : accountName)
      if (accountInfo) {
        normalBalance    = accountInfo.normalBalance
        finalAccountCode = accountInfo.code     || accountCode
        finalAccountName = accountInfo.name     || accountName
        accountCategory  = accountInfo.category || "Assets"
      }
    }

    console.log(`📋 Category: ${accountCategory} | normalBalance: ${normalBalance} | code: ${finalAccountCode} | name: ${finalAccountName}`)

    const ledgerEntries = []
    let runningBalance  = 0

    // ══════════════════════════════════════════════════════════════════════════
    // 1. VOUCHERS
    // ✅ FIX: Sale/Purchase type vouchers exclude karo — woh Section 5,6,7,8
    //         mein Sale/Product models se directly handle ho rahe hain.
    //         Agar Voucher model mein bhi wahi entries hain toh DOUBLE entry hogi.
    // ══════════════════════════════════════════════════════════════════════════
    if (!isDiscountAccount && !isTaxAcc) {
      const SALE_PURCHASE_VOUCHER_TYPES = ["Sale", "Purchase", "Sale Return", "Purchase Return"]

      const vouchers = await Voucher.find({
        voucherDate: { $gte: from, $lte: to },
        status: { $ne: "cancelled" },
        // ✅ KEY FIX: Sale aur Purchase type vouchers yahan se exclude karo
        voucherType: { $nin: SALE_PURCHASE_VOUCHER_TYPES },
      }).sort({ voucherDate: 1 }).lean()

      vouchers.forEach((voucher) => {
        voucher.entries?.forEach((entry) => {
          if (
            matchAccount(entry.account     || "", accountCode, accountName) ||
            matchAccount(entry.accountCode || "", accountCode, accountName)
          ) {
            const dr = parseFloat(entry.debitAmount  || 0)
            const cr = parseFloat(entry.creditAmount || 0)
            runningBalance += normalBalance === "debit" ? dr - cr : cr - dr
            ledgerEntries.push({
              id: `voucher-${voucher._id}-${entry.serialNo}`, date: voucher.voucherDate,
              voucherNo: voucher.voucherNo, voucherType: voucher.voucherType,
              description: entry.description || voucher.narration || "No description",
              debit: dr, credit: cr, balance: runningBalance,
              grn: null, sourceId: voucher._id,
            })
          }
        })
      })
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 2. SUPPLIER PAYMENT VOUCHERS (SPV)
    // ══════════════════════════════════════════════════════════════════════════
    if (!isDiscountAccount) {
      const spvVouchers = await SupplierPaymentVoucher.find({
        voucherDate: { $gte: from, $lte: to },
        status: { $in: ["SAVED", "POSTED"] },
      }).populate("accDrSupplier", "name code").sort({ voucherDate: 1 }).lean()

      spvVouchers.forEach((spv) => {
        const supplierName = spv.accDrSupplier?.name || spv.accDrSupplierName || ""
        const supplierCode = spv.accDrSupplier?.code || ""
        const bankName     = spv.accCrBankName || ""
        const bankCode     = spv.accCrBank     || ""
        const vNo          = spv.voucherNumber || "SPV"
        const fullAmt      = parseFloat(spv.voucherAmount  || 0)
        const taxAmt       = parseFloat(spv.totalTaxAmount || 0)
        const netAmt       = parseFloat(spv.netAmount      || fullAmt)
        const taxRate      = spv.taxRate || 0
        const taxCode      = spv.taxAccountCode || ""
        const taxName      = spv.taxAccountName || ""
        const narr         = spv.narration || `Payment to ${supplierName}`
        const taxPct       = taxRate > 0 ? `${(taxRate * 100).toFixed(2)}%` : ""

        if (matchAccount(supplierName, accountCode, accountName) || matchAccount(supplierCode, accountCode, accountName)) {
          runningBalance += normalBalance === "debit" ? fullAmt : -fullAmt
          ledgerEntries.push({
            id: `spv-${spv._id}-supplier`, date: spv.voucherDate, voucherNo: vNo, voucherType: "SPV",
            description: taxAmt > 0 ? `${narr} [Gross: Rs.${fullAmt.toLocaleString()} | WHT ${taxPct}: Rs.${taxAmt.toLocaleString()} | Net: Rs.${netAmt.toLocaleString()}]` : narr,
            debit: fullAmt, credit: 0, balance: runningBalance, grn: spv.lines?.[0]?.purchaseDetail || null, sourceId: spv._id,
          })
        }

        if (matchAccount(bankName, accountCode, accountName) || matchAccount(bankCode, accountCode, accountName)) {
          const cr = taxAmt > 0 ? netAmt : fullAmt
          runningBalance += normalBalance === "debit" ? -cr : cr
          ledgerEntries.push({
            id: `spv-${spv._id}-bank`, date: spv.voucherDate, voucherNo: vNo, voucherType: "SPV",
            description: taxAmt > 0 ? `${narr} — Paid Rs.${netAmt.toLocaleString()} (WHT Rs.${taxAmt.toLocaleString()} @ ${taxPct})` : `${narr} — via ${bankName}`,
            debit: 0, credit: cr, balance: runningBalance, grn: spv.lines?.[0]?.purchaseDetail || null, sourceId: spv._id,
          })
        }

        if (taxAmt > 0 && (matchAccount(taxCode, accountCode, accountName) || (isTaxAcc && taxAccInfo?.type === "TAX-WHT-PAYABLE" && taxAccInfo?.rate === taxRate))) {
          runningBalance += normalBalance === "debit" ? -taxAmt : taxAmt
          ledgerEntries.push({
            id: `spv-${spv._id}-wht-pay`, date: spv.voucherDate, voucherNo: vNo, voucherType: "WHT",
            description: `WHT Payable @ ${taxPct} on payment to ${supplierName} (${vNo})`,
            debit: 0, credit: taxAmt, balance: runningBalance, grn: null, sourceId: spv._id,
            accountCode: taxCode, accountName: taxName,
          })
        }
      })
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 3. SALE DISCOUNTS
    // ══════════════════════════════════════════════════════════════════════════
    const saleDiscounts = await SaleDiscount.find({ date: { $gte: from, $lte: to } }).populate("customer", "name code").lean()
    saleDiscounts.forEach((discount) => {
      const customerName = discount.customer?.name || ""
      const customerCode = discount.customer?.code || ""
      const dr = parseFloat(discount.debitAmount  || 0)
      const cr = parseFloat(discount.creditAmount || 0)

      if (accountCode === "SALES-DISC" || accountName === "SALES DISCOUNT") {
        runningBalance += normalBalance === "debit" ? dr : -dr
        ledgerEntries.push({ id: `sale-discount-${discount._id}-type`, date: discount.date, voucherNo: discount.invoice || "N/A", voucherType: "Sale Discount", description: discount.description || `Sale discount for ${customerName}`, debit: dr, credit: 0, balance: runningBalance, grn: null, sourceId: discount._id, accountCode: "SALES-DISC", accountName: "SALES DISCOUNT" })
      }
      if (!isDiscountAccount && accountCategory === "Assets" && (matchAccount(customerName, accountCode, accountName) || matchAccount(customerCode, accountCode, accountName))) {
        runningBalance += normalBalance === "debit" ? -cr : cr
        ledgerEntries.push({ id: `sale-discount-${discount._id}-customer`, date: discount.date, voucherNo: discount.invoice || "N/A", voucherType: "Sale Discount", description: discount.description || `Discount allowed to ${customerName}`, debit: 0, credit: cr, balance: runningBalance, grn: null, sourceId: discount._id })
      }
    })

    // ══════════════════════════════════════════════════════════════════════════
    // 4. PURCHASE DISCOUNTS
    // ══════════════════════════════════════════════════════════════════════════
    const purchaseDiscounts = await PurchasesDiscount.find({ date: { $gte: from, $lte: to } }).populate("vendor", "name code").lean()
    purchaseDiscounts.forEach((discount) => {
      const vendorName = discount.vendor?.name || ""
      const vendorCode = discount.vendor?.code || ""
      const dr = parseFloat(discount.debitAmount  || 0)
      const cr = parseFloat(discount.creditAmount || 0)

      if (accountCode === "PURCH-DISC" || accountName === "PURCHASES DISCOUNT") {
        runningBalance += normalBalance === "debit" ? -cr : cr
        ledgerEntries.push({ id: `purchase-discount-${discount._id}-type`, date: discount.date, voucherNo: discount.invoice || "N/A", voucherType: "Purchase Discount", description: discount.description || `Purchase discount from ${vendorName}`, debit: 0, credit: cr, balance: runningBalance, grn: null, sourceId: discount._id, accountCode: "PURCH-DISC", accountName: "PURCHASES DISCOUNT" })
      }
      if (!isDiscountAccount && accountCategory === "Liabilities" && (matchAccount(vendorName, accountCode, accountName) || matchAccount(vendorCode, accountCode, accountName))) {
        runningBalance += normalBalance === "debit" ? dr : -dr
        ledgerEntries.push({ id: `purchase-discount-${discount._id}-vendor`, date: discount.date, voucherNo: discount.invoice || "N/A", voucherType: "Purchase Discount", description: discount.description || `Discount received from ${vendorName}`, debit: dr, credit: 0, balance: runningBalance, grn: null, sourceId: discount._id })
      }
    })

    // ══════════════════════════════════════════════════════════════════════════
    // 5. SALES
    // ✅ FIX: deduplication Set already tha — ensure Sale model se sirf ek
    //         entry per sale per account side push ho.
    //         Ek sale ke liye sirf ek customer-side entry ya revenue-side entry
    //         — dono ek saath ek account mein kabhi nahi.
    // ══════════════════════════════════════════════════════════════════════════
    if (!isDiscountAccount && !isTaxAcc && accountCategory !== "Liabilities" && accountCategory !== "Expenses") {
      const sales = await Sale.find({ createdAt: { $gte: from, $lte: to } }).sort({ createdAt: 1, _id: 1 }).lean()

      // Ek invoice ki saari lines (invoiceGroup) ek hi ledger entry banengi; purani sales apni invoice se alag rahengi
      const saleGroups = new Map()
      sales.forEach((sale) => {
        const gKey = sale.invoiceGroup || sale.invoice || String(sale._id)
        if (!saleGroups.has(gKey)) saleGroups.set(gKey, [])
        saleGroups.get(gKey).push(sale)
      })

      const processedSaleKeys = new Set()

      saleGroups.forEach((lines, gKey) => {
        const first = lines[0]
        const customerName = first.customerName || ""
        if (customerName.toLowerCase().includes("test")) return
        const amount = lines.reduce((sum, l) => sum + parseFloat(l.totalAmount || 0), 0)
        const voucherNo = first.invoiceGroup || first.invoice || "N/A"
        const isMulti = lines.length > 1
        const itemNames = [...new Set(lines.map((l) => l.itemName).filter(Boolean))]
        const itemText = isMulti ? `${lines.length} items: ${itemNames.join(", ")}` : ""

        // Customer side (Assets) — receivable debit
        if (accountCategory === "Assets" && matchAccount(customerName, accountCode, accountName)) {
          const key = `sale-${gKey}-customer`
          if (processedSaleKeys.has(key)) return
          processedSaleKeys.add(key)
          runningBalance += normalBalance === "debit" ? amount : -amount
          ledgerEntries.push({
            id: key, date: first.createdAt,
            voucherNo, voucherType: "Sale",
            description: `${first.saleType || "Sale"} - ${isMulti ? itemText : first.notes || first.customerName}`,
            debit: amount, credit: 0, balance: runningBalance, grn: null, sourceId: first._id,
          })
        }

        // Revenue side — credit
        if (accountCategory === "Revenue" && matchAccount(first.saleType || "", accountCode, accountName)) {
          const key = `sale-${gKey}-revenue`
          if (processedSaleKeys.has(key)) return
          processedSaleKeys.add(key)
          runningBalance += normalBalance === "debit" ? -amount : amount
          ledgerEntries.push({
            id: key, date: first.createdAt,
            voucherNo, voucherType: "Sale",
            description: `Sale to ${customerName} - ${isMulti ? itemText : first.notes || "Sale"}`,
            debit: 0, credit: amount, balance: runningBalance, grn: null, sourceId: first._id,
          })
        }
      })
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 6. SALE RETURNS
    // ══════════════════════════════════════════════════════════════════════════
    if (!isDiscountAccount && !isTaxAcc && accountCategory !== "Liabilities" && accountCategory !== "Expenses") {
      const salesWithReturns = await Sale.find({
        returnedQuantity: { $gt: 0 },
        "returnHistory.date": { $gte: from, $lte: to },
      }).lean()

      const processedReturnKeys = new Set()

      salesWithReturns.forEach((sale) => {
        if (!sale.returnHistory?.length) return
        sale.returnHistory.forEach((ret) => {
          const retDate = new Date(ret.date)
          if (retDate < from || retDate > to) return
          const retAmt       = parseFloat(ret.refundAmount || (ret.quantity * sale.saleRate))
          const customerName = sale.customerName || ""
          const saleType     = sale.saleType     || ""

          if (accountCategory === "Revenue" && matchAccount(saleType, accountCode, accountName)) {
            const key = `sale-return-${sale._id}-${ret._id}-revenue`
            if (processedReturnKeys.has(key)) return
            processedReturnKeys.add(key)
            runningBalance += normalBalance === "debit" ? retAmt : -retAmt
            ledgerEntries.push({ id: key, date: retDate, voucherNo: sale.invoice || "N/A", voucherType: "Sale Return", description: `Return from ${customerName} - ${ret.reason || "Sale return"}`, debit: retAmt, credit: 0, balance: runningBalance, grn: null, sourceId: sale._id })
          }
          if (accountCategory === "Assets" && matchAccount(customerName, accountCode, accountName)) {
            const key = `sale-return-${sale._id}-${ret._id}-customer`
            if (processedReturnKeys.has(key)) return
            processedReturnKeys.add(key)
            runningBalance += normalBalance === "debit" ? -retAmt : retAmt
            ledgerEntries.push({ id: key, date: retDate, voucherNo: sale.invoice || "N/A", voucherType: "Sale Return", description: `Return: ${ret.quantity} units - ${ret.reason || "Sale return"}`, debit: 0, credit: retAmt, balance: runningBalance, grn: null, sourceId: sale._id })
          }
        })
      })
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 7. PRODUCTS (PURCHASES)
    // ══════════════════════════════════════════════════════════════════════════
    if (!isDiscountAccount && !isTaxAcc && accountCategory !== "Revenue") {
      const products = await Product.find({ createdAt: { $gte: from, $lte: to } })
        .populate({ path: "purchaseType", model: "Expense", select: "name code" })
        .populate("vendorName", "name code")
        .lean()

      const processedProductKeys = new Set()

      products.forEach((product) => {
        const amount = parseFloat(product.purchaseQuantity || 0) * parseFloat(product.purchaseRate || 0)
        if (amount <= 0) return
        const purchaseTypeName = product.purchaseType?.name || ""
        const purchaseTypeCode = product.purchaseType?.code || ""
        const vendorName       = product.vendorName?.name   || ""
        const vendorCode       = product.vendorName?.code   || ""

        if (accountCategory === "Expenses" && (matchAccount(purchaseTypeName, accountCode, accountName) || matchAccount(purchaseTypeCode, accountCode, accountName))) {
          const key = `product-${product._id}-purchaseType`
          if (processedProductKeys.has(key)) return
          processedProductKeys.add(key)
          runningBalance += normalBalance === "debit" ? amount : -amount
          ledgerEntries.push({ id: key, date: product.createdAt, voucherNo: product.grn || "N/A", voucherType: "Purchase", description: `Purchase from ${vendorName || "Vendor"} - ${product.name}: ${product.purchaseQuantity} units @ Rs.${product.purchaseRate}`, debit: amount, credit: 0, balance: runningBalance, grn: product.grn, sourceId: product._id })
        }
        if (accountCategory === "Liabilities" && (matchAccount(vendorName, accountCode, accountName) || matchAccount(vendorCode, accountCode, accountName))) {
          const key = `product-${product._id}-vendor`
          if (processedProductKeys.has(key)) return
          processedProductKeys.add(key)
          runningBalance += normalBalance === "debit" ? -amount : amount
          ledgerEntries.push({ id: key, date: product.createdAt, voucherNo: product.grn || "N/A", voucherType: "Purchase", description: `${purchaseTypeName || "Purchase"} - ${product.name}: ${product.purchaseQuantity} units @ Rs.${product.purchaseRate}`, debit: 0, credit: amount, balance: runningBalance, grn: product.grn, sourceId: product._id })
        }
      })
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 8. PURCHASE RETURNS
    // ══════════════════════════════════════════════════════════════════════════
    if (!isDiscountAccount && !isTaxAcc && accountCategory !== "Revenue") {
      const productsWithReturns = await Product.find({
        ReturnQuantity: { $gt: 0 },
        ReturnedDate: { $gte: from, $lte: to },
      })
        .populate({ path: "purchaseType", model: "Expense", select: "name code" })
        .populate("vendorName", "name code")
        .lean()

      productsWithReturns.forEach((product) => {
        const retAmt = parseFloat(product.ReturnedAmount || 0)
        if (retAmt <= 0) return
        const purchaseTypeName = product.purchaseType?.name || ""
        const purchaseTypeCode = product.purchaseType?.code || ""
        const vendorName       = product.vendorName?.name   || ""
        const vendorCode       = product.vendorName?.code   || ""
        const retDate          = new Date(product.ReturnedDate)

        if (accountCategory === "Liabilities" && (matchAccount(vendorName, accountCode, accountName) || matchAccount(vendorCode, accountCode, accountName))) {
          runningBalance += normalBalance === "debit" ? retAmt : -retAmt
          ledgerEntries.push({ id: `purchase-return-${product._id}-vendor`, date: retDate, voucherNo: product.grn || "N/A", voucherType: "Purchase Return", description: `Return to ${vendorName} - ${product.name}: ${product.ReturnQuantity} units`, debit: retAmt, credit: 0, balance: runningBalance, grn: product.grn, sourceId: product._id })
        }
        if (accountCategory === "Expenses" && (matchAccount(purchaseTypeName, accountCode, accountName) || matchAccount(purchaseTypeCode, accountCode, accountName))) {
          runningBalance += normalBalance === "debit" ? -retAmt : retAmt
          ledgerEntries.push({ id: `purchase-return-${product._id}-purchaseType`, date: retDate, voucherNo: product.grn || "N/A", voucherType: "Purchase Return", description: `Return to ${vendorName || "Vendor"} - ${product.name}: ${product.ReturnQuantity} units`, debit: 0, credit: retAmt, balance: runningBalance, grn: product.grn, sourceId: product._id })
        }
      })
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 9. CUSTOMER RECEIPT VOUCHERS (CRV)
    // ══════════════════════════════════════════════════════════════════════════
    if (!isDiscountAccount) {
      const crvVouchers = await CustomerReceiptVoucher.find({
        voucherDate: { $gte: from, $lte: to },
        status: { $in: ["SAVED", "POSTED"] },
      }).populate("accCrCustomer", "name code").sort({ voucherDate: 1 }).lean()

      crvVouchers.forEach((crv) => {
        const customerName = crv.accCrCustomer?.name || crv.accCrCustomerName || ""
        const customerCode = crv.accCrCustomer?.code || ""
        const bankName     = crv.accDrBankName || ""
        const bankCode     = crv.accDrBank     || ""
        const vNo          = crv.voucherNumber || "CRV"
        const fullAmt      = parseFloat(crv.voucherAmount  || 0)
        const taxAmt       = parseFloat(crv.totalTaxAmount || 0)
        const netAmt       = parseFloat(crv.netAmount      || fullAmt)
        const taxRate      = crv.taxRate || 0
        const taxCode      = crv.taxAccountCode || ""
        const taxName      = crv.taxAccountName || ""
        const narr         = crv.narration || `Receipt from ${customerName}`
        const taxPct       = taxRate > 0 ? `${(taxRate * 100).toFixed(2)}%` : ""

        if (matchAccount(bankName, accountCode, accountName) || matchAccount(bankCode, accountCode, accountName)) {
          const dr = taxAmt > 0 ? netAmt : fullAmt
          runningBalance += normalBalance === "debit" ? dr : -dr
          ledgerEntries.push({ id: `crv-${crv._id}-bank`, date: crv.voucherDate, voucherNo: vNo, voucherType: "CRV", description: taxAmt > 0 ? `${narr} — Received Rs.${netAmt.toLocaleString()} (Advance Tax Rs.${taxAmt.toLocaleString()} @ ${taxPct})` : `${narr} — via ${bankName}`, debit: dr, credit: 0, balance: runningBalance, grn: crv.lines?.[0]?.saleDetail || null, sourceId: crv._id })
        }

        if (accountCategory === "Assets" && (matchAccount(customerName, accountCode, accountName) || matchAccount(customerCode, accountCode, accountName))) {
          runningBalance += normalBalance === "debit" ? -fullAmt : fullAmt
          ledgerEntries.push({ id: `crv-${crv._id}-customer`, date: crv.voucherDate, voucherNo: vNo, voucherType: "CRV", description: taxAmt > 0 ? `${narr} [Total: Rs.${fullAmt.toLocaleString()} | Advance Tax ${taxPct}: Rs.${taxAmt.toLocaleString()} | Net: Rs.${netAmt.toLocaleString()}]` : narr, debit: 0, credit: fullAmt, balance: runningBalance, grn: crv.lines?.[0]?.saleDetail || null, sourceId: crv._id })
        }

        if (taxAmt > 0 && (matchAccount(taxCode, accountCode, accountName) || matchAccount(taxName, accountCode, accountName) || (isTaxAcc && taxAccInfo?.type === "TAX-ADVANCE" && taxAccInfo?.rate === taxRate))) {
          runningBalance += normalBalance === "debit" ? taxAmt : -taxAmt
          ledgerEntries.push({ id: `crv-${crv._id}-adv-tax`, date: crv.voucherDate, voucherNo: vNo, voucherType: "WHT", description: `Advance Tax @ ${taxPct} on receipt from ${customerName} (${vNo})`, debit: taxAmt, credit: 0, balance: runningBalance, grn: null, sourceId: crv._id, accountCode: taxCode, accountName: taxName })
        }
      })
    }

    // ══════════════════════════════════════════════════════════════════════════
    // 10. OVERHEAD VOUCHERS (OHV)
    // ══════════════════════════════════════════════════════════════════════════
    if (!isDiscountAccount && !isTaxAcc) {
      let overheadVouchers = []
      try {
        const q = {
          $or: [
            { voucherDate: { $gte: from, $lte: to } },
            { createdAt:   { $gte: from, $lte: to } },
          ],
          status: { $in: ["SAVED", "POSTED"] },
        }
        overheadVouchers = await OverheadVoucher.find(q).sort({ voucherDate: 1 }).lean()

        if (overheadVouchers.length === 0) {
          try {
            const OC = require("../models/Overheadcategory")
            const fallback = await OC.find(q).sort({ voucherDate: 1 }).lean()
            if (fallback.length > 0) {
              overheadVouchers = fallback
              console.log(`📋 Using Overheadcategory model: ${fallback.length} vouchers`)
            }
          } catch (_) {}
        }
      } catch (err) {
        console.error("OHV query error:", err.message)
      }

      console.log(`✅ Found ${overheadVouchers.length} Overhead Vouchers in range`)

      const accruedOHVs = overheadVouchers.filter(v => (v.paymentMode || "Cash") === "Accrued")
      const resolveMap  = {}

      if (accruedOHVs.length > 0) {
        const objectIdValues = [...new Set(
          accruedOHVs
            .map(v => (v.account || "").toString().trim())
            .filter(s => /^[a-f0-9]{24}$/i.test(s))
        )]

        if (objectIdValues.length > 0) {
          try {
            const liabs = await Liability.find({ _id: { $in: objectIdValues } })
                                         .select("_id code name type").lean()
            liabs.forEach(l => {
              resolveMap[l._id.toString()] = { code: l.code || "", name: l.name || "" }
            })
            console.log(`📋 Resolved ${liabs.length} Accrued ObjectIds:`, liabs.map(l => l.name))
          } catch (e) {
            console.error("Liability resolve error:", e.message)
          }
        }
      }

      overheadVouchers.forEach((ohv) => {
        const raw      = (ohv.account || "").toString().trim()
        const resolved = resolveMap[raw]
        const crName   = resolved?.name || ohv.accountName || ""
        const crCode   = resolved?.code || ohv.accountCode || ""
        const crRaw    = raw
        const mode     = ohv.paymentMode || "Cash"
        const vNo      = ohv.voucherNumber || "OHV"
        const amt      = parseFloat(ohv.totalAmount || 0)
        if (amt <= 0) return

        const narr = ohv.description || `Overhead expense`

        // DR — Overhead/Expense Account
        const isOhvExpAccount =
          accountCode === "OHV-EXP" ||
          accountName === "Overhead Expenses" ||
          accountName === "OHV-EXP"

        const expCode = ohv.overheadAccount     || "OHV-EXP"
        const expName = ohv.overheadAccountName || "Overhead Expenses"

        const expMatch =
          isOhvExpAccount ||
          (expCode.length < 24 && (expCode === accountCode || expCode === accountName)) ||
          matchAccount(expName, accountCode, accountName) ||
          (expCode.length < 24 && matchAccount(expCode, accountCode, accountName))

        if (expMatch) {
          runningBalance += normalBalance === "debit" ? amt : -amt
          ledgerEntries.push({
            id: `ohv-${ohv._id}-expense`, date: ohv.voucherDate, voucherNo: vNo, voucherType: "OHV",
            description: `${narr} [${mode}: ${crName || crRaw}]`,
            debit: amt, credit: 0, balance: runningBalance, grn: null, sourceId: ohv._id,
          })
        }

        // CR — Cash / Bank
        if (mode === "Cash" || mode === "Bank") {
          const cashBankMatch =
            (crCode && (crCode === accountCode || crCode === accountName)) ||
            (crName && (crName === accountCode || crName === accountName)) ||
            matchAccount(crName, accountCode, accountName) ||
            matchAccount(crCode, accountCode, accountName)

          if (cashBankMatch) {
            runningBalance += normalBalance === "debit" ? -amt : amt
            ledgerEntries.push({
              id: `ohv-${ohv._id}-cashbank`, date: ohv.voucherDate, voucherNo: vNo, voucherType: "OHV",
              description: `${narr} — ${mode === "Cash" ? "💵 Cash" : "🏦 Bank"} paid: ${crName}`,
              debit: 0, credit: amt, balance: runningBalance, grn: null, sourceId: ohv._id,
            })
          }
        }

        // CR — Accrued
        if (mode === "Accrued" && accountCategory === "Liabilities") {
          const directCodeMatch = crCode && accountCode && crCode.toLowerCase().trim() === accountCode.toLowerCase().trim()
          const directNameMatch = crName && accountName && crName.toLowerCase().trim() === accountName.toLowerCase().trim()
          const directRawMatch  = crRaw  && accountCode && crRaw.toLowerCase().trim()  === accountCode.toLowerCase().trim()
          const fuzzyMatch      = matchAccruedAccount(ohv, accountCode, accountName)
          const accruedMatch    = directCodeMatch || directNameMatch || directRawMatch || fuzzyMatch

          console.log(`📋 OHV Accrued CR: vNo=${vNo} | crCode="${crCode}" | crName="${crName}" | targetCode="${accountCode}" | match=${accruedMatch}`)

          if (accruedMatch) {
            runningBalance += normalBalance === "debit" ? -amt : amt
            ledgerEntries.push({
              id: `ohv-${ohv._id}-accrued`, date: ohv.voucherDate, voucherNo: vNo, voucherType: "OHV",
              description: `${narr} — 📋 Accrued Payable: ${crName || crCode || crRaw}`,
              debit: 0, credit: amt, balance: runningBalance, grn: null, sourceId: ohv._id,
            })
          }
        }
      })
    }

    // ══════════════════════════════════════════════════════════════════════════
    // SORT + RECALCULATE RUNNING BALANCE
    // ══════════════════════════════════════════════════════════════════════════
    ledgerEntries.sort((a, b) => new Date(a.date) - new Date(b.date))

    // ✅ FIX: Final deduplication — same sourceId + same side (DR/CR) ki
    //         duplicate entries remove karo jo kisi bhi wajah se aa gayi hon
    const deduplicatedEntries = []
    const seenIds = new Set()
    for (const entry of ledgerEntries) {
      // id already unique hai per source — agar same id dobara aayi toh skip
      if (seenIds.has(entry.id)) {
        console.warn(`⚠️ Duplicate entry skipped: ${entry.id}`)
        continue
      }
      seenIds.add(entry.id)
      deduplicatedEntries.push(entry)
    }

    // Recalculate running balance on deduplicated entries
    runningBalance = 0
    let serialNumber = 1
    const ledgerDocsToSave = []

    deduplicatedEntries.forEach((entry) => {
      runningBalance += normalBalance === "debit"
        ? entry.debit - entry.credit
        : entry.credit - entry.debit
      entry.balance = runningBalance

      let srcType = "Voucher"
      if      (entry.id.includes("ohv"))               srcType = "OverheadVoucher"
      else if (entry.id.includes("crv"))               srcType = "Voucher"
      else if (entry.id.includes("spv"))               srcType = "SupplierPaymentVoucher"
      else if (entry.id.includes("sale-return"))       srcType = "SaleReturn"
      else if (entry.id.includes("sale-discount"))     srcType = "SaleDiscount"
      else if (entry.id.includes("purchase-discount")) srcType = "PurchaseDiscount"
      else if (entry.id.includes("sale"))              srcType = "Sale"
      else if (entry.id.includes("purchase-return"))   srcType = "PurchaseReturn"
      else if (entry.id.includes("product"))           srcType = "Product"

      let dbVoucherType = entry.voucherType
      const allowedVoucherTypes = ["Sale","Purchase","CPV","BPV","CRV","BRV","JV","SPV","OHV","Sale Return","Purchase Return","Sale Discount","Purchase Discount","WHT"]
      if (!allowedVoucherTypes.includes(dbVoucherType)) dbVoucherType = "JV"

      ledgerDocsToSave.push({
        serialNumber:    serialNumber++,
        date:            entry.date,
        accountCode:     entry.accountCode || finalAccountCode,
        accountName:     entry.accountName || finalAccountName,
        accountCategory: accountCategory,
        voucherNo:       entry.voucherNo,
        voucherType:     dbVoucherType,
        sourceType:      srcType,
        sourceId:        entry.sourceId,
        grn:             entry.grn || null,
        description:     entry.description,
        debit:           entry.debit,
        credit:          entry.credit,
        balance:         runningBalance,
        entryType:       determineEntryType(entry.voucherType, entry.debit, entry.credit),
        isActive:        true,
      })
    })

    // ══════════════════════════════════════════════════════════════════════════
    // SAVE TO DB
    // ══════════════════════════════════════════════════════════════════════════
    try {
      await Ledger.deleteMany({ accountCode: finalAccountCode, date: { $gte: from, $lte: to } })
      if (ledgerDocsToSave.length > 0) {
        await Ledger.insertMany(ledgerDocsToSave)
        console.log(`✅ Saved ${ledgerDocsToSave.length} ledger entries`)
      }
    } catch (dbError) {
      console.error("❌ Ledger DB save error:", dbError.message)
    }

    const totalDebits  = deduplicatedEntries.reduce((s, e) => s + e.debit,  0)
    const totalCredits = deduplicatedEntries.reduce((s, e) => s + e.credit, 0)

    res.status(200).json({
      success: true,
      count: deduplicatedEntries.length,
      data: {
        entries: deduplicatedEntries,
        summary: {
          openingBalance: 0,
          totalDebits,
          totalCredits,
          closingBalance: runningBalance,
        },
      },
    })
  } catch (error) {
    console.error("Error fetching ledger entries:", error)
    res.status(500).json({ success: false, message: "Error fetching ledger entries", error: error.message })
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════
async function findAccountInfo(accountIdentifier) {
  try {
    if (accountIdentifier === "SALES-DISC" || accountIdentifier === "SALES DISCOUNT")
      return { code: "SALES-DISC", name: "SALES DISCOUNT", category: "Expenses", normalBalance: "debit" }
    if (accountIdentifier === "PURCH-DISC" || accountIdentifier === "PURCHASES DISCOUNT")
      return { code: "PURCH-DISC", name: "PURCHASES DISCOUNT", category: "Revenue", normalBalance: "credit" }
    if (accountIdentifier === "OHV-EXP" || accountIdentifier === "Overhead Expenses")
      return { code: "OHV-EXP", name: "Overhead Expenses", category: "Expenses", normalBalance: "debit" }

    const taxMatch = HARDCODED_TAX_ACCOUNTS.find(t => t.code === accountIdentifier || t.name === accountIdentifier)
    if (taxMatch) return taxMatch

    const searchQ = accountIdentifier
      ? { $or: [{ code: accountIdentifier }, { name: accountIdentifier }] }
      : { name: "__no_match__" }

    const [asset, equity, expense, liability, revenue] = await Promise.all([
      Asset.findOne(searchQ).lean(),
      Equity.findOne(searchQ).lean(),
      Expense.findOne(searchQ).lean(),
      Liability.findOne(searchQ).lean(),
      Revenue.findOne(searchQ).lean(),
    ])

    if (asset)     return { ...asset,     category: "Assets",      normalBalance: "debit"  }
    if (equity)    return { ...equity,    category: "Equity",      normalBalance: "credit" }
    if (expense)   return { ...expense,   category: "Expenses",    normalBalance: "debit"  }
    if (liability) return { ...liability, category: "Liabilities", normalBalance: "credit" }
    if (revenue)   return { ...revenue,   category: "Revenue",     normalBalance: "credit" }
    return null
  } catch (error) {
    console.error("Error finding account info:", error)
    return null
  }
}

function determineEntryType(voucherType, debit, credit) {
  if (voucherType === "OHV")               return debit > 0 ? "EXPENSE"          : "ACCRUED_PAYABLE"
  if (voucherType === "WHT")               return debit > 0 ? "WHT_EXPENSE"      : "WHT_PAYABLE"
  if (voucherType === "Sale")              return debit > 0 ? "RECEIVABLE"       : "REVENUE"
  if (voucherType === "Sale Return")       return debit > 0 ? "SALE_RETURN"      : "RECEIVABLE_REVERSAL"
  if (voucherType === "Sale Discount")     return debit > 0 ? "SALE_DISCOUNT"    : "RECEIVABLE_REVERSAL"
  if (voucherType === "Purchase")          return debit > 0 ? "PURCHASE"         : "PAYABLE"
  if (voucherType === "Purchase Return")   return debit > 0 ? "PAYABLE_REVERSAL" : "PURCHASE_RETURN"
  if (voucherType === "Purchase Discount") return debit > 0 ? "PAYABLE_REVERSAL" : "PURCHASE_DISCOUNT"
  if (voucherType === "CRV")               return debit > 0 ? "CASH"             : "RECEIVABLE_REVERSAL"
  if (voucherType === "BRV")               return "BANK"
  if (voucherType === "CPV" || voucherType === "BPV" || voucherType === "SPV") return "EXPENSE"
  if (voucherType === "JV")                return "JOURNAL"
  return "JOURNAL"
}

module.exports = { getAllAccounts, getAccountLedger }