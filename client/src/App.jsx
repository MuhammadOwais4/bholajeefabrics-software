"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Shield, Lock, RefreshCw, AlertTriangle, Clock, User, LogOut } from "lucide-react";

import StockManagement from "@/pages/stock-management/stock-management";
import SalesTracking from "@/pages/sales-tracking/sales-tracking";
import Reports from "@/pages/reports//Business-reports/Business-reports";
import Notifications from "@/components/components/notifications";
import BalanceSheet from "./pages/reports/Balance-sheet/Balance-sheet";
import ProfitLoss from "@/pages/reports/Profit-Loss/Profit-Loss.jsx";
import AssetsPage from "@/pages/chart-of-accounts/assets-page";
import LiabilitiesPage from "@/pages/chart-of-accounts/liabilities-page";
import EquityPage from "@/pages/chart-of-accounts/equity-page";
import ExpensesPage from "@/pages/chart-of-accounts/expenses-page";
import RevenuePage from "@/pages/chart-of-accounts/revenue-page";
import CashPaymentVoucher from "@/pages/Accounts/Cash-Payment-Voucher/Cash-Payment-Voucher";
import CashReceiptVoucher from "@/pages/Accounts/Cash-Receipt-Voucher/Cash-Receipt-Voucher";
import JournalVoucher from "@/pages/Accounts/Journal-Voucher/Journal-Voucher";
import BankPaymentVoucher from "@/pages/Accounts/Bank-Payment-Voucher/Bank-Payment-Voucher";
import BankReceiptVoucher from "@/pages/Accounts/Bank-Receipt-Voucher/Bank-Receipt-Voucher";
import GeneralLedger from "@/pages/Accounts/General-Leager/General-Leager";
import TrialBalance from "@/pages/Accounts/TrialBalance/TrialBalance";
import VoucherQuery from "@/pages/Accounts/Voucher-Query/Voucher-Query";
import Dashboard from "@/pages/Dashboard/Dashboard.jsx";
import SalesDiscountVouchers from "./pages/Accounts/Sales-Discount-Vouchers/Sales-Discount-Vouchers";
import PurchaseDiscountVouchers from "./pages/Accounts/Purchase-Discount-Vouchers/Purchase-Discount-Vouchers";
import ProductManagementDashboard from "./pages/Product Management/Product-Management";
import SupplierPaymentVoucher from "./pages/Accounts/Supplier-Cash-payment-Voucher/Supplier-Cash-Payment -Voucher";
import CustomerReceiptVoucher from "./pages/Accounts/customer-Receip-Voucher/Customer-Receip-Voucher";
import OverheadPayment from "./pages/Accounts/Overhead-Payment/Overhead-Payment.jsx";
import Icon from "./assets/icon.png";

const AUTH_BASE_URL = "https://denminlocker.vercel.app/api";
const IDLE_TIMEOUT = 60 * 10000; // 10 minute

// ─── LOGIN FORM (separate component — hooks rules ke liye) ────────────────────
function LoginForm({ onLogin, sessionExpired }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = () => {
    setError("");
    setIsLoading(true);
    fetch(`${AUTH_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    })
      .then((r) => r.json().then((data) => ({ ok: r.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) throw new Error(data.message || "Login failed");
        localStorage.setItem("token", data.token);
        localStorage.setItem("role", data.role);
        localStorage.setItem("userId", data.userId);
        localStorage.setItem("username", username);
        onLogin(data.role, data.token, username);
      })
      .catch((err) => {
        setError(err.message);
        setIsLoading(false);
      });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg mb-4">
            <Shield className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent mb-2">
            Denim Locker
          </h1>
          <p className="text-slate-600">Enter your credentials to continue</p>
        </div>

        {sessionExpired && (
          <div className="mb-6 flex items-center gap-2 bg-amber-50 border-2 border-amber-300 px-4 py-3 rounded-xl">
            <Clock className="h-5 w-5 text-amber-600 flex-shrink-0" />
          
          </div>
        )}

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100 transition-all"
              placeholder="Enter your username"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100 transition-all"
              placeholder="Enter your password"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border-2 border-red-200 px-4 py-3 rounded-xl">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <span className="text-sm text-red-700 font-medium">{error}</span>
            </div>
          )}

          <button
            onClick={handleSubmit}
            disabled={isLoading}
            className="w-full px-6 py-3 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl hover:shadow-lg hover:shadow-violet-500/50 disabled:opacity-50 transition-all flex items-center justify-center gap-2 font-bold"
          >
            {isLoading
              ? <><RefreshCw className="h-5 w-5 animate-spin" /> Logging in...</>
              : <><Lock className="h-5 w-5" /> Sign In</>
            }
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ──────────────────────────────────────────────────────────────────
export default function App() {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sessionExpired,  setSessionExpired]  = useState(false);
  const [authToken,       setAuthToken]       = useState(null);
  const [userRole,        setUserRole]        = useState(null);
  const [loggedUsername,  setLoggedUsername]  = useState(null);

  // App state
  const [activeTab,                   setActiveTab]                   = useState("dashboard");
  const [chartOfAccountsPage,         setChartOfAccountsPage]         = useState("assets");
  const [products,                    setProducts]                    = useState([]);
  const [expenses,                    setExpenses]                    = useState([]);
  const [sales,                       setSales]                       = useState([]);
  const [notifications,               setNotifications]               = useState([]);
  const [accountsDropdownOpen,        setAccountsDropdownOpen]        = useState(false);
  const [chartOfAccountsDropdownOpen, setChartOfAccountsDropdownOpen] = useState(false);
  const [reportsDropdownOpen,         setReportsDropdownOpen]         = useState(false);

  const accountsDropdownRef = useRef(null);
  const chartDropdownRef    = useRef(null);
  const reportsDropdownRef  = useRef(null);
  const idleTimerRef        = useRef(null);

  // ── Logout ──────────────────────────────────────────────────────────────────
  const handleLogout = useCallback((expired = false) => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("userId");
    localStorage.removeItem("username");
    clearTimeout(idleTimerRef.current);
    setIsAuthenticated(false);
    setAuthToken(null);
    setUserRole(null);
    setLoggedUsername(null);
    setSessionExpired(expired);
  }, []);

  // ── Global idle timer — har page par kaam karta hai ─────────────────────────
  useEffect(() => {
    if (!isAuthenticated) return;

    const resetTimer = () => {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        handleLogout(true);
      }, IDLE_TIMEOUT);
    };

    const events = [
      "mousemove", "mousedown", "keydown", "keypress",
      "touchstart", "touchmove", "scroll", "click", "wheel",
    ];

    events.forEach((e) => window.addEventListener(e, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      clearTimeout(idleTimerRef.current);
      events.forEach((e) => window.removeEventListener(e, resetTimer));
    };
  }, [isAuthenticated, handleLogout]);

  // ── Auth init on mount ───────────────────────────────────────────────────────
  useEffect(() => {
    const t = localStorage.getItem("token");
    const r = localStorage.getItem("role");
    const u = localStorage.getItem("username");
    if (t && r) {
      setAuthToken(t);
      setUserRole(r);
      setLoggedUsername(u || "");
      setIsAuthenticated(true);
    }

    const clearOnUnload = () => {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("userId");
      localStorage.removeItem("username");
    };
    window.addEventListener("beforeunload", clearOnUnload);
    return () => window.removeEventListener("beforeunload", clearOnUnload);
  }, []);

  // ── Login handler ────────────────────────────────────────────────────────────
  const handleLogin = (role, token, username) => {
    setSessionExpired(false);
    setAuthToken(token);
    setUserRole(role);
    setLoggedUsername(username);
    setIsAuthenticated(true);
  };

  // ── Login screen ─────────────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return <LoginForm onLogin={handleLogin} sessionExpired={sessionExpired} />;
  }

  // ── Dropdown outside click ───────────────────────────────────────────────────
  const handleDropdownOutside = (event) => {
    if (accountsDropdownRef.current && !accountsDropdownRef.current.contains(event.target))
      setAccountsDropdownOpen(false);
    if (chartDropdownRef.current && !chartDropdownRef.current.contains(event.target))
      setChartOfAccountsDropdownOpen(false);
    if (reportsDropdownRef.current && !reportsDropdownRef.current.contains(event.target))
      setReportsDropdownOpen(false);
  };

  // Low stock notifications
  const lowStockItems = products.filter((p) => p.quantity < 5);
  if (lowStockItems.length > 0) {
    const newNotifs = lowStockItems.map((item) => ({
      id: `lowStock-${item.id}`,
      type: "lowStock",
      message: `Low stock alert: ${item.name} (${item.quantity} remaining)`,
      date: new Date().toISOString(),
    }));
    // Only set if different (prevent infinite loop)
  }

  const handleNotification = (notification) => {
    const exists = notifications.some((n) => n.type === notification.type && n.id === notification.id);
    if (!exists) setNotifications((prev) => [notification, ...prev]);
  };

  const dismissNotification = (id) => setNotifications(notifications.filter((n) => n.id !== id));
  const handleTabChange     = (tab)  => setActiveTab(tab);

  const handleChartOfAccountsPageChange = (page) => {
    setChartOfAccountsPage(page);
    setActiveTab("chart-of-accounts");
    setChartOfAccountsDropdownOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-100" onClick={handleDropdownOutside}>

      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-900">
            Denim Locker
            <br />
            Accounting Software
          </h1>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-600 font-medium flex items-center gap-1">
                <User className="h-4 w-4" /> {loggedUsername}
              </span>
              <span className="text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded-full font-semibold capitalize">
                {userRole}
              </span>
              <button
                onClick={() => handleLogout(false)}
                className="text-xs bg-red-100 text-red-700 hover:bg-red-600 hover:text-white px-3 py-2 rounded-lg font-semibold transition-all flex items-center gap-1"
              >
                <LogOut className="h-3 w-3" /> Logout
              </button>
            </div>
            <img src={Icon} alt="Icon" className="w-32 h-auto" />
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        {/* Tabs */}
        <div className="mb-6 border-b border-gray-200">
          <nav className="-mb-px flex space-x-8" onClick={(e) => e.stopPropagation()}>

            {/* Dashboard */}
            <button
              className={`${activeTab === "dashboard" ? "border-blue-500 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
              onClick={() => handleTabChange("dashboard")}
            >
              Dashboard
            </button>

            {/* Goods Receipt Note */}
            <button
              className={`${activeTab === "stock" ? "border-blue-500 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
              onClick={() => handleTabChange("stock")}
            >
              Goods Receipt Note
            </button>

            {/* Sales Tracking */}
            <button
              className={`${activeTab === "sales" ? "border-blue-500 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
              onClick={() => handleTabChange("sales")}
            >
              Sales Tracking
            </button>

            {/* Reports Dropdown */}
            <div className="relative" ref={reportsDropdownRef}>
              <button
                className={`${["General Ledger","Trial Balance","Balance Sheet","ProfitLoss","reports","Product Management","Voucher Query"].includes(activeTab) ? "border-blue-500 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-1`}
                onClick={(e) => { e.stopPropagation(); setReportsDropdownOpen((p) => !p); }}
              >
                <span>Reports</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {reportsDropdownOpen && (
                <div className="absolute left-0 mt-2 w-48 bg-white border border-gray-200 rounded shadow-lg z-10">
                  {[
                    ["General Ledger",     "General Ledger"],
                    ["Trial Balance",      "Trial Balance"],
                    ["Balance Sheet",      "Balance Sheet"],
                    ["ProfitLoss",         "Profit and Loss"],
                    ["reports",            "Business Reports"],
                    ["Product Management", "Product Management"],
                    ["Voucher Query",      "Voucher Query"],
                  ].map(([tab, label]) => (
                    <button key={tab}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => { handleTabChange(tab); setReportsDropdownOpen(false); }}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Chart of Accounts Dropdown */}
            <div className="relative" ref={chartDropdownRef}>
              <button
                className={`${activeTab === "chart-of-accounts" ? "border-blue-500 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-1`}
                onClick={(e) => { e.stopPropagation(); setChartOfAccountsDropdownOpen((p) => !p); }}
              >
                <span>Chart of Accounts</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {chartOfAccountsDropdownOpen && (
                <div className="absolute left-0 mt-2 w-48 bg-white border border-gray-200 rounded shadow-lg z-10">
                  {[
                    ["assets",      "Assets"],
                    ["liabilities", "Liabilities"],
                    ["equity",      "Equity"],
                    ["revenue",     "Revenue"],
                    ["expenses",    "Expenses"],
                  ].map(([page, label]) => (
                    <button key={page}
                      className={`block w-full text-left px-4 py-2 text-sm hover:bg-gray-100 ${chartOfAccountsPage === page && activeTab === "chart-of-accounts" ? "bg-blue-50 text-blue-700" : "text-gray-700"}`}
                      onClick={() => handleChartOfAccountsPageChange(page)}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Accounts Dropdown */}
            <div className="relative" ref={accountsDropdownRef}>
              <button
                className={`${["Cash Payment Voucher","Cash Receipt Voucher","Journal Voucher","Bank Payment Voucher","Bank Receipt Voucher","purchase discoiunt Voucher","Supplier Payment Voucher","Customer Receipt Voucher","sales discount Voucher","Overhead Payment"].includes(activeTab) ? "border-blue-500 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-1`}
                onClick={(e) => { e.stopPropagation(); setAccountsDropdownOpen((p) => !p); }}
              >
                <span>Accounts</span>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {accountsDropdownOpen && (
                <div className="absolute left-0 mt-2 w-48 bg-white border border-gray-200 rounded shadow-lg z-10">
                  {[
                    ["Cash Payment Voucher",      "Cash Payment Voucher"],
                    ["Cash Receipt Voucher",       "Cash Receipt Voucher"],
                    ["Journal Voucher",            "Journal Voucher"],
                    ["Bank Payment Voucher",       "Bank Payment Voucher"],
                    ["Bank Receipt Voucher",       "Bank Receipt Voucher"],
                    ["purchase discoiunt Voucher", "Purchase Discount Voucher"],
                    ["Supplier Payment Voucher",   "Supplier Payment Voucher"],
                    ["Customer Receipt Voucher",   "Customer Receipt Voucher"],
                    ["sales discount Voucher",     "Sales Discount Voucher"],
                    ["Overhead Payment",           "Overhead Payment"],
                  ].map(([tab, label]) => (
                    <button key={tab}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => { handleTabChange(tab); setAccountsDropdownOpen(false); }}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notifications */}
            <button
              className={`${activeTab === "notifications" ? "border-blue-500 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm relative`}
              onClick={() => handleTabChange("notifications")}
            >
              Notifications
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  {notifications.length}
                </span>
              )}
            </button>

          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === "dashboard" && (
          <Dashboard
            products={products || []}
            expenses={expenses || []}
            sales={sales || []}
            notifications={notifications || []}
            onTabChange={handleTabChange}
            authToken={authToken}
            userRole={userRole}
            username={loggedUsername}
            onLogout={handleLogout}
          />
        )}
        {activeTab === "stock"             && <StockManagement onStockUpdate={setProducts} onNotification={handleNotification} />}
        {activeTab === "sales"             && <SalesTracking products={products} onSaleComplete={setSales} onNotification={handleNotification} />}
        {activeTab === "reports"           && <Reports products={products} expenses={expenses} sales={sales} />}
        {activeTab === "chart-of-accounts" && (
          <>
            {chartOfAccountsPage === "assets"      && <AssetsPage />}
            {chartOfAccountsPage === "liabilities" && <LiabilitiesPage />}
            {chartOfAccountsPage === "equity"      && <EquityPage />}
            {chartOfAccountsPage === "expenses"    && <ExpensesPage />}
            {chartOfAccountsPage === "revenue"     && <RevenuePage />}
          </>
        )}
        {activeTab === "Cash Payment Voucher"       && <CashPaymentVoucher />}
        {activeTab === "Cash Receipt Voucher"       && <CashReceiptVoucher />}
        {activeTab === "Journal Voucher"            && <JournalVoucher />}
        {activeTab === "Bank Payment Voucher"       && <BankPaymentVoucher />}
        {activeTab === "Bank Receipt Voucher"       && <BankReceiptVoucher />}
        {activeTab === "General Ledger"             && <GeneralLedger />}
        {activeTab === "Trial Balance"              && <TrialBalance />}
        {activeTab === "Voucher Query"              && <VoucherQuery />}
        {activeTab === "Balance Sheet"              && <BalanceSheet />}
        {activeTab === "ProfitLoss"                 && <ProfitLoss />}
        {activeTab === "sales discount Voucher"     && <SalesDiscountVouchers />}
        {activeTab === "purchase discoiunt Voucher" && <PurchaseDiscountVouchers />}
        {activeTab === "Product Management"         && <ProductManagementDashboard />}
        {activeTab === "Supplier Payment Voucher"   && <SupplierPaymentVoucher />}
        {activeTab === "Customer Receipt Voucher"   && <CustomerReceiptVoucher />}
        {activeTab === "Overhead Payment"           && <OverheadPayment />}
        {activeTab === "notifications"              && <Notifications notifications={notifications} onDismiss={dismissNotification} />}
      </main>
    </div>
  );
}