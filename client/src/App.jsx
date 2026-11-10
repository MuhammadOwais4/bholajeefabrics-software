"use client"; // Next.js: ye component browser (client) par chalega, kyunki hooks, localStorage aur window events use ho rahe hain

import { useState, useEffect, useRef, useCallback } from "react"; // React hooks
import { Shield, Lock, RefreshCw, AlertTriangle, Clock, User, LogOut } from "lucide-react"; // Icons

// ─── Pages / Components imports ───────────────────────────────────────────────
import StockManagement from "@/pages/stock-management/stock-management";           // Goods Receipt Note (stock entry)
import SalesTracking from "@/pages/sales-tracking/sales-tracking";                 // Sales Tracking tab
import Reports from "@/pages/reports//Business-reports/Business-reports";          // Reports > Business Reports
import Notifications from "@/components/components/notifications";                // Notifications tab
import BalanceSheet from "./pages/reports/Balance-sheet/Balance-sheet";           // Reports > Balance Sheet
import ProfitLoss from "@/pages/reports/Profit-Loss/Profit-Loss.jsx";             // Reports > Profit and Loss
import AssetsPage from "@/pages/chart-of-accounts/assets-page";                   // Chart of Accounts > Assets
import LiabilitiesPage from "@/pages/chart-of-accounts/liabilities-page";         // Chart of Accounts > Liabilities
import EquityPage from "@/pages/chart-of-accounts/equity-page";                   // Chart of Accounts > Equity
import ExpensesPage from "@/pages/chart-of-accounts/expenses-page";               // Chart of Accounts > Expenses
import RevenuePage from "@/pages/chart-of-accounts/revenue-page";                 // Chart of Accounts > Revenue
import CashPaymentVoucher from "@/pages/Accounts/Cash-Payment-Voucher/Cash-Payment-Voucher";       // Accounts > Cash Payment Voucher
import CashReceiptVoucher from "@/pages/Accounts/Cash-Receipt-Voucher/Cash-Receipt-Voucher";       // Accounts > Cash Receipt Voucher
import JournalVoucher from "@/pages/Accounts/Journal-Voucher/Journal-Voucher";                     // Accounts > Journal Voucher
import BankPaymentVoucher from "@/pages/Accounts/Bank-Payment-Voucher/Bank-Payment-Voucher";       // Accounts > Bank Payment Voucher
import BankReceiptVoucher from "@/pages/Accounts/Bank-Receipt-Voucher/Bank-Receipt-Voucher";       // Accounts > Bank Receipt Voucher
import GeneralLedger from "@/pages/Accounts/General-Leager/General-Leager";                        // Reports > General Ledger
import TrialBalance from "@/pages/Accounts/TrialBalance/TrialBalance";                             // Reports > Trial Balance
import VoucherQuery from "@/pages/Accounts/Voucher-Query/Voucher-Query";                           // Reports > Voucher Query
import Dashboard from "@/pages/Dashboard/Dashboard.jsx";                                           // Dashboard tab (default)
import SalesDiscountVouchers from "./pages/Accounts/Sales-Discount-Vouchers/Sales-Discount-Vouchers";         // Accounts > Sales Discount Voucher
import PurchaseDiscountVouchers from "./pages/Accounts/Purchase-Discount-Vouchers/Purchase-Discount-Vouchers"; // Accounts > Purchase Discount Voucher
import ProductManagementDashboard from "./pages/Product Management/Product-Management";            // Reports > Product Management
import SupplierPaymentVoucher from "./pages/Accounts/Supplier-Cash-payment-Voucher/Supplier-Cash-Payment -Voucher"; // Accounts > Supplier Payment Voucher
import CustomerReceiptVoucher from "./pages/Accounts/customer-Receip-Voucher/Customer-Receip-Voucher";             // Accounts > Customer Receipt Voucher
import OverheadPayment from "./pages/Accounts/Overhead-Payment/Overhead-Payment.jsx";                                // Accounts > Overhead Payment
import Icon from "./assets/icon.png"; // Header ka logo

// Backend ka base URL (login API yahin hit hoti hai)
const AUTH_BASE_URL = "https://bholajeefabrics-software.vercel.app/api";
// Idle timeout: 60 * 10000 = 600000 ms = 10 minute. Itni der koi activity na ho to auto logout
const IDLE_TIMEOUT = 60 * 10000; // 10 minute

// ─── LOGIN FORM (separate component — hooks rules ke liye) ────────────────────
// Hooks ko App ke andar conditionally call nahi kar sakte, isliye login form alag component hai
function LoginForm({ onLogin, sessionExpired }) {
  const [username, setUsername] = useState("");   // Username input ki value
  const [password, setPassword] = useState("");   // Password input ki value
  const [isLoading, setIsLoading] = useState(false); // Login request chal rahi hai ya nahi (button disable/spinner)
  const [error, setError] = useState("");         // Login error message

  // Login request bhejna
  const handleSubmit = () => {
    setError("");
    setIsLoading(true);
    fetch(`${AUTH_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    })
      // Response ko JSON mein parse karke ok status ke saath aage bhejna
      .then((r) => r.json().then((data) => ({ ok: r.ok, data })))
      .then(({ ok, data }) => {
        // Agar server ne error diya to usi ka message dikhao
        if (!ok) throw new Error(data.message || "Login failed");
        // Token, role, userId aur username localStorage mein save karo (page refresh par session ke liye)
        localStorage.setItem("token", data.token);
        localStorage.setItem("role", data.role);
        localStorage.setItem("userId", data.userId);
        localStorage.setItem("username", username);
        onLogin(data.role, data.token, username); // Parent (App) ko batao ke login ho gaya
      })
      .catch((err) => {
        setError(err.message);
        setIsLoading(false);
      });
  };

  return (
    // Full-screen gradient background, login card center mein
    <div className="min-h-screen bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md">
        {/* Logo aur title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg mb-4">
            <Shield className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent mb-2">
            BHOLA JEE FABRICS
          </h1>
          <p className="text-slate-600">Enter your credentials to continue</p>
        </div>

        {/* Session expire hone ka banner (idle timeout ke baad login screen par aata hai) */}
        {/* ⚠️ Yahan message text missing hai, sirf icon render ho raha hai */}
        {sessionExpired && (
          <div className="mb-6 flex items-center gap-2 bg-amber-50 border-2 border-amber-300 px-4 py-3 rounded-xl">
            <Clock className="h-5 w-5 text-amber-600 flex-shrink-0" />
          
          </div>
        )}

        <div className="space-y-6">
          {/* Username input — Enter dabane par bhi login ho jata hai */}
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
          {/* Password input — yahan bhi Enter se submit */}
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

          {/* Login error (galat credentials ya server error) */}
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border-2 border-red-200 px-4 py-3 rounded-xl">
              <AlertTriangle className="h-5 w-5 text-red-600" />
              <span className="text-sm text-red-700 font-medium">{error}</span>
            </div>
          )}

          {/* Sign In button — loading ke dauran disable aur spinner dikhta hai */}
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
// Poori app ka root component: auth, idle timer, navigation (tabs/dropdowns) aur tab content
export default function App() {
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false); // User logged in hai ya nahi
  const [sessionExpired,  setSessionExpired]  = useState(false); // Idle timeout ki wajah se logout hua?
  const [authToken,       setAuthToken]       = useState(null);  // API ke liye auth token
  const [userRole,        setUserRole]        = useState(null);  // User ka role (admin/staff etc.)
  const [loggedUsername,  setLoggedUsername]  = useState(null);  // Header mein dikhane ke liye username

  // App state
  const [activeTab,                   setActiveTab]                   = useState("dashboard"); // Abhi kaunsa tab khula hai (key: activeTab ki values neeche dropdown ke saath match hoti hain)
  const [chartOfAccountsPage,         setChartOfAccountsPage]         = useState("assets");    // Chart of Accounts ka sub-page
  const [products,                    setProducts]                    = useState([]);          // Stock ka data (StockManagement se aata hai)
  const [expenses,                    setExpenses]                    = useState([]);          // Reports ke liye expenses
  const [sales,                       setSales]                       = useState([]);          // Sales data (SalesTracking se aata hai)
  const [notifications,               setNotifications]               = useState([]);          // Notifications ki list
  const [accountsDropdownOpen,        setAccountsDropdownOpen]        = useState(false);       // Accounts dropdown open/close
  const [chartOfAccountsDropdownOpen, setChartOfAccountsDropdownOpen] = useState(false);       // Chart of Accounts dropdown open/close
  const [reportsDropdownOpen,         setReportsDropdownOpen]         = useState(false);       // Reports dropdown open/close

  // Refs: dropdown ke bahar click detect karne ke liye (DOM element), aur idle timer ki ID
  const accountsDropdownRef = useRef(null);
  const chartDropdownRef    = useRef(null);
  const reportsDropdownRef  = useRef(null);
  const idleTimerRef        = useRef(null);

  // ── Logout ──────────────────────────────────────────────────────────────────
  // expired = true ho to login screen par "session expired" banner dikhega
  const handleLogout = useCallback((expired = false) => {
    // localStorage se saara session data hata do
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("userId");
    localStorage.removeItem("username");
    clearTimeout(idleTimerRef.current); // Idle timer band karo
    setIsAuthenticated(false);
    setAuthToken(null);
    setUserRole(null);
    setLoggedUsername(null);
    setSessionExpired(expired);
  }, []);

  // ── Global idle timer — har page par kaam karta hai ─────────────────────────
  useEffect(() => {
    if (!isAuthenticated) return; // Logged in nahi to timer ki zaroorat nahi

    // Har activity par timer reset: pehle purana timer clear, phir naya 10 minute ka timer
    const resetTimer = () => {
      clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        handleLogout(true); // Koi activity nahi hui, to expired logout
      }, IDLE_TIMEOUT);
    };

    // Ye events user activity maante hain
    const events = [
      "mousemove", "mousedown", "keydown", "keypress",
      "touchstart", "touchmove", "scroll", "click", "wheel",
    ];

    // Sab events par timer reset listener lagao (passive: scroll performance ke liye behtar)
    events.forEach((e) => window.addEventListener(e, resetTimer, { passive: true }));
    resetTimer(); // Login ke waqt pehla timer start

    // Cleanup: component unmount ya dependencies badalne par listeners aur timer hatao
    return () => {
      clearTimeout(idleTimerRef.current);
      events.forEach((e) => window.removeEventListener(e, resetTimer));
    };
  }, [isAuthenticated, handleLogout]);

  // ── Auth init on mount ───────────────────────────────────────────────────────
  // Page load par localStorage check karo: token + role hon to user ko logged in maan lo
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

    // ⚠️ Ye function page band/refresh hone par session data hata deta hai.
    // Matlab har page refresh par user ko dobara login karna padega. Agar ye jaan-bujh kar hai to theek hai, warna remove kar dein.
    const clearOnUnload = () => {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("userId");
      localStorage.removeItem("username");
    };
    window.addEventListener("beforeunload", clearOnUnload);
    return () => window.removeEventListener("beforeunload", clearOnUnload); // Cleanup
  }, []);

  // ── Login handler ────────────────────────────────────────────────────────────
  // LoginForm login ho jaye to ye call hota hai: state update karke app dikhao
  const handleLogin = (role, token, username) => {
    setSessionExpired(false);
    setAuthToken(token);
    setUserRole(role);
    setLoggedUsername(username);
    setIsAuthenticated(true);
  };

  // ── Login screen ─────────────────────────────────────────────────────────────
  // Logged in nahi hai to sirf login form dikhao (hooks is se pehle hi call ho chuke hain, isliye yahan return safe hai)
  if (!isAuthenticated) {
    return <LoginForm onLogin={handleLogin} sessionExpired={sessionExpired} />;
  }

  // ── Dropdown outside click ───────────────────────────────────────────────────
  // Koi bhi dropdown ke bahar click ho to wo dropdown band kar do
  const handleDropdownOutside = (event) => {
    if (accountsDropdownRef.current && !accountsDropdownRef.current.contains(event.target))
      setAccountsDropdownOpen(false);
    if (chartDropdownRef.current && !chartDropdownRef.current.contains(event.target))
      setChartOfAccountsDropdownOpen(false);
    if (reportsDropdownRef.current && !reportsDropdownRef.current.contains(event.target))
      setReportsDropdownOpen(false);
  };

  // Low stock notifications
  // ⚠️ Ye block incomplete hai: newNotifs banta hai lekin kahin set/use nahi hota, is liye koi effect nahi hota.
  // Behtar: useEffect ke andar setNotifications karein (direct render mein state set karna loop bana sakta hai).
  const lowStockItems = products.filter((p) => p.quantity < 5); // Quantity 5 se kam wale items
  if (lowStockItems.length > 0) {
    const newNotifs = lowStockItems.map((item) => ({
      id: `lowStock-${item.id}`,
      type: "lowStock",
      message: `Low stock alert: ${item.name} (${item.quantity} remaining)`,
      date: new Date().toISOString(),
    }));
    // Only set if different (prevent infinite loop)
  }

  // Notification add karo, lekin same type + id ka duplicate na ho
  const handleNotification = (notification) => {
    const exists = notifications.some((n) => n.type === notification.type && n.id === notification.id);
    if (!exists) setNotifications((prev) => [notification, ...prev]); // Naya notification sabse upar
  };

  // Notification ko list se hatao (id ke hisaab se)
  const dismissNotification = (id) => setNotifications(notifications.filter((n) => n.id !== id));
  // Tab change ka simple helper
  const handleTabChange     = (tab)  => setActiveTab(tab);

  // Chart of Accounts ka sub-page badalna: page set karo, tab bhi chart-of-accounts par le jao, dropdown band karo
  const handleChartOfAccountsPageChange = (page) => {
    setChartOfAccountsPage(page);
    setActiveTab("chart-of-accounts");
    setChartOfAccountsDropdownOpen(false);
  };

  return (
    // Root div: koi bhi click ho to dropdown-outside check chale
    <div className="min-h-screen bg-gray-100" onClick={handleDropdownOutside}>

      {/* Header: title, logged-in user ki info, logout button aur logo */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8 flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-900">
            BHOLA JEE FABRICS
            <br />
            Accounting Software
          </h1>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              {/* Username aur role badge */}
              <span className="text-sm text-gray-600 font-medium flex items-center gap-1">
                <User className="h-4 w-4" /> {loggedUsername}
              </span>
              <span className="text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded-full font-semibold capitalize">
                {userRole}
              </span>
              {/* Manual logout (expired = false) */}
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

      {/* Main content area */}
      <main className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        {/* ── Top navigation tabs ── */}
        {/* Active tab par blue underline lagta hai. nav par stopPropagation taake root ka outside-click handler na chale */}
        <div className="mb-6 border-b border-gray-200">
          <nav className="-mb-px flex space-x-8" onClick={(e) => e.stopPropagation()}>

            {/* Dashboard (seedha tab, dropdown nahi) */}
            <button
              className={`${activeTab === "dashboard" ? "border-blue-500 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
              onClick={() => handleTabChange("dashboard")}
            >
              Dashboard
            </button>

            {/* Goods Receipt Note (seedha tab) */}
            <button
              className={`${activeTab === "stock" ? "border-blue-500 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
              onClick={() => handleTabChange("stock")}
            >
              Goods Receipt Note
            </button>

            {/* Sales Tracking (seedha tab) */}
            <button
              className={`${activeTab === "sales" ? "border-blue-500 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
              onClick={() => handleTabChange("sales")}
            >
              Sales Tracking
            </button>

            {/* Reports Dropdown */}
            {/* Button ko highlight tab tab karte hain jab activeTab in reports mein se koi ho */}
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
                  {/* [activeTab key, label] — key wahi hai jo activeTab mein store hogi aur neeche content switch mein use hogi */}
                  {/* Jo entries comment hain wo dropdown se hat gayi hain (menu mein nahi dikhengi) */}
                  {[
                    ["General Ledger",     "General Ledger"],
                    // ["Trial Balance",      "Trial Balance"],
                    // ["Balance Sheet",      "Balance Sheet"],
                    // ["ProfitLoss",         "Profit and Loss"],
                    // ["reports",            "Business Reports"],
                    // ["Product Management", "Product Management"],
                    // ["Voucher Query",      "Voucher Query"],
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
                  {/* [sub-page key, label] — current sub-page highlight hota hai */}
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

            {/* Accounts Dropdown (voucher screens) */}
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
                  {/* [activeTab key, label] — "purchase discoiunt" aur "sales discount" keys mein spelling wahi hai jo content switch mein hai, isliye change karte waqt dono jagah sath mein badlein */}
                  {/* Jo entries comment hain wo dropdown se hat gayi hain (menu mein nahi dikhengi) */}
                  {[
                    ["Cash Payment Voucher",      "Cash Payment Voucher"],
                    ["Cash Receipt Voucher",       "Cash Receipt Voucher"],
                    // ["Journal Voucher",            "Journal Voucher"],
                    ["Bank Payment Voucher",       "Bank Payment Voucher"],
                    ["Bank Receipt Voucher",       "Bank Receipt Voucher"],
                    // ["purchase discoiunt Voucher", "Purchase Discount Voucher"],
                    // ["Supplier Payment Voucher",   "Supplier Payment Voucher"],
                    // ["Customer Receipt Voucher",   "Customer Receipt Voucher"],
                    // ["sales discount Voucher",     "Sales Discount Voucher"],
                    // ["Overhead Payment",           "Overhead Payment"],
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

            {/* Notifications tab, count badge ke saath (notifications.length > 0 ho to) */}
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

        {/* ── Tab Content ── */}
        {/* activeTab ki value ke hisaab se sirf ek page render hota hai */}
        {/* Jo render lines comment hain wo us tab ka page nahi kholengi */}

        {/* Dashboard: sab data aur logout/tab-change props pass hote hain */}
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
        {/* Stock: product list update karta hai aur notifications bhejta hai */}
        {activeTab === "stock"             && <StockManagement onStockUpdate={setProducts} onNotification={handleNotification} />}
        {/* Sales: products lete hain, sale complete hone par sales state update hoti hai */}
        {activeTab === "sales"             && <SalesTracking products={products} onSaleComplete={setSales} onNotification={handleNotification} />}
        {/* Business Reports (activeTab key: "reports") — comment */}
        {/* {activeTab === "reports"           && <Reports products={products} expenses={expenses} sales={sales} />} */}
        {/* Chart of Accounts: sub-page state ke hisaab se ek page */}
        {activeTab === "chart-of-accounts" && (
          <>
            {chartOfAccountsPage === "assets"      && <AssetsPage />}
            {chartOfAccountsPage === "liabilities" && <LiabilitiesPage />}
            {chartOfAccountsPage === "equity"      && <EquityPage />}
            {chartOfAccountsPage === "expenses"    && <ExpensesPage />}
            {chartOfAccountsPage === "revenue"     && <RevenuePage />}
          </>
        )}
        {/* Accounts / Vouchers: activeTab key ke hisaab se */}
        {activeTab === "Cash Payment Voucher"       && <CashPaymentVoucher />}
        {activeTab === "Cash Receipt Voucher"       && <CashReceiptVoucher />}
        {/* {activeTab === "Journal Voucher"            && <JournalVoucher />} */}
        {activeTab === "Bank Payment Voucher"       && <BankPaymentVoucher />}
        {activeTab === "Bank Receipt Voucher"       && <BankReceiptVoucher />}
        {/* Reports (dropdown se) */}
        {activeTab === "General Ledger"             && <GeneralLedger />}
        {/* {activeTab === "Trial Balance"              && <TrialBalance />} */}
        {/* {activeTab === "Voucher Query"              && <VoucherQuery />} */}
        {/* {activeTab === "Balance Sheet"              && <BalanceSheet />} */}
        {/* {activeTab === "ProfitLoss"                 && <ProfitLoss />} */}
        {/* Vouchers jo baad mein add hue (discount, supplier/customer, overhead) */}
        {/* {activeTab === "sales discount Voucher"     && <SalesDiscountVouchers />} */}
        {/* {activeTab === "purchase discoiunt Voucher" && <PurchaseDiscountVouchers />} */}
        {/* {activeTab === "Product Management"         && <ProductManagementDashboard />} */}
        {/* {activeTab === "Supplier Payment Voucher"   && <SupplierPaymentVoucher />} */}
        {/* {activeTab === "Customer Receipt Voucher"   && <CustomerReceiptVoucher />} */}
        {/* {activeTab === "Overhead Payment"           && <OverheadPayment />} */}
        {/* Notifications list, dismiss function ke saath */}
        {activeTab === "notifications"              && <Notifications notifications={notifications} onDismiss={dismissNotification} />}
      </main>
    </div>
  );
}