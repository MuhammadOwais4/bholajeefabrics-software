import { useState, useEffect } from "react"
import {
  BarChart, Bar, LineChart, Line, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie,
} from "recharts"
import {
  AlertTriangle, TrendingUp, TrendingDown, Package,
  RefreshCw, ShoppingCart, ShoppingBag, DollarSign,
  ArrowUpRight, Clock, CheckCircle2, XCircle,
  Lock, Shield, LogOut, User, Key, X,
} from "lucide-react"

const COLORS = ["#8b5cf6", "#06b6d4", "#10b981", "#f59e0b", "#ec4899"]
const API_BASE_URL = "https://bholajeefabrics-software.vercel.app"

const apiClient = {
  get: async (url, token) => {
    const headers = { "Content-Type": "application/json" }
    if (token) headers["Authorization"] = `Bearer ${token}`
    const response = await fetch(`${API_BASE_URL}${url}`, { headers })
    if (!response.ok) throw new Error("Network response was not ok")
    return { data: await response.json() }
  },
}

const ApiHandler = {
  getSales: async (filters = {}, token) => {
    const params = new URLSearchParams()
    Object.keys(filters).forEach((key) => {
      if (filters[key] !== undefined && filters[key] !== null && filters[key] !== "")
        params.append(key, filters[key])
    })
    const url = params.toString() ? `/sales?${params.toString()}` : "/sales"
    return (await apiClient.get(url, token)).data
  },
  getProducts: async (token) => (await apiClient.get("/products", token)).data,
  getVouchers: async (filters = {}, token) => {
    const params = new URLSearchParams()
    Object.keys(filters).forEach((key) => {
      if (filters[key] !== undefined && filters[key] !== null && filters[key] !== "")
        params.append(key, filters[key])
    })
    const url = params.toString() ? `/vouchers?${params.toString()}` : "/vouchers"
    return (await apiClient.get(url, token)).data
  },
  getPurchaseDiscounts: async (token) => (await apiClient.get("/purchases-discount", token)).data,
  getSaleDiscounts:     async (token) => (await apiClient.get("/sale-discount",       token)).data,
  getReturns: async (filters = {}, token) => {
    const params = new URLSearchParams()
    Object.keys(filters).forEach((key) => {
      if (filters[key] !== undefined && filters[key] !== null && filters[key] !== "")
        params.append(key, filters[key])
    })
    const url = params.toString() ? `/sales/return?${params.toString()}` : "/sales/return"
    return (await apiClient.get(url, token)).data
  },
  getLowStockProducts: async (filters = {}, token) => {
    const params = new URLSearchParams()
    Object.keys(filters).forEach((key) => {
      if (filters[key] !== undefined && filters[key] !== null && filters[key] !== "")
        params.append(key, filters[key])
    })
    const url = params.toString() ? `/products/low-stock?${params.toString()}` : "/products/low-stock"
    return (await apiClient.get(url, token)).data
  },
}

function getCurrentDate()    { return new Date().toISOString().split("T")[0] }
function getFirstDayOfMonth() {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split("T")[0]
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
// Auth ab App.jsx handle karta hai — yahan sirf props aate hain
const Dashboard = ({ onTabChange, authToken, userRole, username, onLogout }) => {
  const [startDate, setStartDate] = useState(getFirstDayOfMonth())
  const [endDate,   setEndDate]   = useState(getCurrentDate())
  const [sales,     setSales]     = useState([])
  const [products,  setProducts]  = useState([])
  const [vouchers,  setVouchers]  = useState([])
  const [returns,   setReturns]   = useState([])
  const [lowStockProducts, setLowStockProducts] = useState([])
  const [isLoading,    setIsLoading]    = useState(true)
  const [error,        setError]        = useState(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // ─── CHANGE PASSWORD (admin) ─────────────────────────────────────────────────
  const [showPwModal, setShowPwModal] = useState(false)
  const [pwForm,      setPwForm]      = useState({ currentPassword: "", newPassword: "", confirmPassword: "" })
  const [pwError,     setPwError]     = useState("")
  const [pwSuccess,   setPwSuccess]   = useState("")
  const [pwLoading,   setPwLoading]   = useState(false)

  const closePwModal = () => {
    setShowPwModal(false)
    setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" })
    setPwError("")
    setPwSuccess("")
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setPwError("")
    setPwSuccess("")

    if (pwForm.newPassword.length < 6)
      return setPwError("Naya password kam az kam 6 characters ka hona chahiye")
    if (pwForm.newPassword !== pwForm.confirmPassword)
      return setPwError("Naya password aur confirm password match nahi karte")
    if (pwForm.newPassword === pwForm.currentPassword)
      return setPwError("Naya password purane password se different hona chahiye")

    try {
      setPwLoading(true)
      const res = await fetch(`${API_BASE_URL}/api/auth/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.message || "Password change nahi ho saka")
      setPwSuccess(data.message || "Password successfully change ho gaya")
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" })
    } catch (err) {
      setPwError(err.message)
    } finally {
      setPwLoading(false)
    }
  }

  const fetchDashboardData = async (showRefreshLoader = false) => {
    if (!authToken) return
    try {
      showRefreshLoader ? setIsRefreshing(true) : setIsLoading(true)
      setError(null)

      const [s, p, v, pd, sd, r, ls] = await Promise.allSettled([
        ApiHandler.getSales({ startDate, endDate }, authToken),
        ApiHandler.getProducts(authToken),
        ApiHandler.getVouchers({ startDate, endDate }, authToken),
        ApiHandler.getPurchaseDiscounts(authToken),
        ApiHandler.getSaleDiscounts(authToken),
        ApiHandler.getReturns({ startDate, endDate }, authToken),
        ApiHandler.getLowStockProducts({}, authToken),
      ])

      const extract = (res) => {
        if (res.status !== "fulfilled") return []
        const d = res.value
        if (Array.isArray(d))                           return d
        if (d?.data && Array.isArray(d.data))           return d.data
        if (d?.data?.data && Array.isArray(d.data.data)) return d.data.data
        return []
      }

      setSales(extract(s)); setProducts(extract(p)); setVouchers(extract(v))
      setReturns(extract(r)); setLowStockProducts(extract(ls))
    } catch (err) {
      setError(err.message || "Failed to load dashboard data")
    } finally {
      setIsLoading(false); setIsRefreshing(false)
    }
  }

  useEffect(() => {
    if (authToken) fetchDashboardData()
  }, [startDate, endDate, authToken])

  const formatCurrency = (v) =>
    new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 }).format(v)

  const hasAccess = (role) => {
    if (userRole === "developer") return true
    if (role === "admin"  && ["admin", "developer"].includes(userRole)) return true
    if (role === "user"   && userRole === "user") return true
    return false
  }

  const calculateKPIs = () => ({
    totalStockValue: products.reduce((s, p) => s + (p.purchaseRate || 0) * (p.quantity || 0), 0),
    lowStockCount:   products.filter((p) => (p.quantity || 0) <= (p.lowStockThreshold || 5)).length,
    totalSales:      sales.reduce((s, x) => s + (x.totalAmount || 0), 0),
    totalProfit:     sales.reduce((s, x) => s + (x.profit || 0), 0),
    totalPurchases:  vouchers.filter((v) => ["CPV", "BPV"].includes(v.type))
                             .reduce((s, v) => s + (v.entries?.reduce((a, e) => a + (e.debit || 0), 0) || 0), 0),
  })

  const getTopProducts = () => {
    const m = {}
    sales.forEach((x) => { const n = x.product?.name || "Unknown"; m[n] = (m[n] || 0) + (x.totalAmount || 0) })
    return Object.entries(m).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 5)
  }

  const getDailyData = () => {
    const d = {}
    sales.forEach((x) => {
      const date = x.date?.split("T")[0]
      if (!d[date]) d[date] = { sales: 0, profit: 0 }
      d[date].sales  += x.totalAmount || 0
      d[date].profit += x.profit || 0
    })
    return Object.keys(d).sort().slice(-7).map((date) => ({
      date:   new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      sales:  d[date].sales,
      profit: d[date].profit,
    }))
  }

  const getCategoryDistribution = () => {
    const m = {}
    products.forEach((p) => {
      const cat = p.category || "Uncategorized"
      m[cat] = (m[cat] || 0) + (p.purchaseRate || 0) * (p.quantity || 0)
    })
    return Object.entries(m).map(([name, value]) => ({ name, value }))
  }

  const getLowStockItems = () => {
    const src = lowStockProducts?.length
      ? lowStockProducts
      : products.filter((p) => (p.quantity || 0) <= (p.lowStockThreshold || 5))
    return src.sort((a, b) => (a.quantity || 0) - (b.quantity || 0)).slice(0, 5).map((p) => ({
      id: p._id || p.id, name: p.name, quantity: p.quantity || 0,
      category: p.category || "Uncategorized", lowStockThreshold: p.lowStockThreshold || 5,
    }))
  }

  const getRecentSales = () => [...sales].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5)
  const getRecentPurchases = () =>
    vouchers.filter((v) => ["CPV", "BPV"].includes(v.type))
      .sort((a, b) => new Date(b.voucherDate || b.date) - new Date(a.voucherDate || a.date))
      .slice(0, 5)
      .map((v) => ({
        id: v._id || v.id, voucherNo: v.voucherNo || "N/A",
        date: new Date(v.voucherDate || v.date).toLocaleDateString(),
        description: v.description || v.entries?.[0]?.accountName || "Purchase",
        amount: v.entries?.reduce((s, e) => s + (e.debit || 0), 0) || v.totalAmount || 0,
        type: v.type || "CPV",
      }))

  const getRoleBadge = () => {
    const cfg = {
      user:      { color: "bg-blue-100 text-blue-700 border-blue-200",     icon: User,   label: "User" },
      admin:     { color: "bg-purple-100 text-purple-700 border-purple-200", icon: Shield, label: "Admin" },
      developer: { color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: Shield, label: "Developer" },
    }
    const b = cfg[userRole] || cfg.user; const Icon = b.icon
    return (
      <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 ${b.color} font-semibold text-sm`}>
        <Icon className="h-4 w-4" />{b.label}
      </div>
    )
  }

  if (isLoading) return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="text-center">
        <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 shadow-2xl shadow-violet-500/50 mb-6">
          <RefreshCw className="h-10 w-10 animate-spin text-white" />
        </div>
        <p className="text-slate-600 font-semibold text-lg">Loading dashboard...</p>
      </div>
    </div>
  )

  const kpis            = calculateKPIs()
  const topProducts     = getTopProducts()
  const dailyData       = getDailyData()
  const categoryData    = getCategoryDistribution()
  const lowStockItems   = getLowStockItems()
  const recentSales     = getRecentSales()
  const recentPurchases = getRecentPurchases()

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Change Password Modal (admin) */}
        {showPwModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <Key className="h-5 w-5 text-violet-600" />Change Password
                </h2>
                <button onClick={closePwModal} className="text-slate-400 hover:text-slate-700">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-4">
                {[
                  ["currentPassword", "Current Password"],
                  ["newPassword", "New Password"],
                  ["confirmPassword", "Confirm New Password"],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-sm font-bold text-slate-700 mb-2">{label}</label>
                    <input
                      type="password"
                      value={pwForm[key]}
                      onChange={(e) => setPwForm({ ...pwForm, [key]: e.target.value })}
                      required
                      className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100 transition-all"
                    />
                  </div>
                ))}

                {pwError && (
                  <div className="bg-red-50 border-2 border-red-200 px-4 py-3 rounded-xl text-sm text-red-700 font-medium">{pwError}</div>
                )}
                {pwSuccess && (
                  <div className="bg-emerald-50 border-2 border-emerald-200 px-4 py-3 rounded-xl text-sm text-emerald-700 font-medium">{pwSuccess}</div>
                )}

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={closePwModal}
                    className="flex-1 px-4 py-3 rounded-xl border-2 border-slate-200 text-slate-700 font-semibold hover:bg-slate-50 transition-all">
                    {pwSuccess ? "Close" : "Cancel"}
                  </button>
                  <button type="submit" disabled={pwLoading}
                    className="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 text-white font-semibold disabled:opacity-50 transition-all">
                    {pwLoading ? "Saving..." : "Update Password"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="mb-10">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-4xl font-bold bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
                  Dashboard
                </h1>
                <div className="flex items-center gap-2">
                  {getRoleBadge()}
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-slate-200 bg-slate-50 font-semibold text-sm">
                    <User className="h-4 w-4 text-slate-600" />
                    <span className="text-slate-700">{username}</span>
                  </div>
                </div>
              </div>
              <p className="text-slate-600 text-lg">Real-time insights into your business performance</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex gap-3">
                <div className="flex flex-col">
                  <label className="text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider">From</label>
                  <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
                    className="px-4 py-2.5 bg-white border-2 border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100 transition-all" />
                </div>
                <div className="flex flex-col">
                  <label className="text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider">To</label>
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
                    className="px-4 py-2.5 bg-white border-2 border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100 transition-all" />
                </div>
              </div>
              <div className="flex items-end gap-2">
                <button onClick={() => fetchDashboardData(true)} disabled={isRefreshing}
                  className="px-6 py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl hover:shadow-lg hover:shadow-violet-500/50 disabled:opacity-50 transition-all flex items-center gap-2 font-semibold">
                  <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />Refresh
                </button>
                {userRole === "admin" && (
                  <button onClick={() => setShowPwModal(true)}
                    className="px-6 py-2.5 bg-slate-800 text-white rounded-xl hover:shadow-lg hover:shadow-slate-500/50 transition-all flex items-center gap-2 font-semibold">
                    <Key className="h-4 w-4" />Change Password
                  </button>
                )}
                <button onClick={() => onLogout(false)}
                  className="px-6 py-2.5 bg-red-600 text-white rounded-xl hover:shadow-lg hover:shadow-red-500/50 transition-all flex items-center gap-2 font-semibold">
                  <LogOut className="h-4 w-4" />Logout
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="mt-6 flex items-center gap-3 bg-red-50 border-2 border-red-200 px-5 py-4 rounded-xl">
              <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0" />
              <span className="text-sm text-red-700 font-medium">{error}</span>
            </div>
          )}
        </div>

        {userRole === "user" && (
          <div className="mb-6 flex items-center gap-3 bg-blue-50 border-2 border-blue-200 px-5 py-4 rounded-xl">
            <Lock className="h-5 w-5 text-blue-600 flex-shrink-0" />
            <span className="text-sm text-blue-700 font-medium">You have basic user access. Some features may be restricted.</span>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <div onClick={() => hasAccess("user") && onTabChange?.("stock")}
            className={`group bg-white border-2 border-slate-200 rounded-2xl p-6 ${hasAccess("user") ? "cursor-pointer hover:border-violet-400 hover:shadow-2xl hover:shadow-violet-200/50 hover:-translate-y-1" : "opacity-60"} transition-all duration-300`}>
            <div className="flex justify-between items-start mb-5">
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Stock Value</p>
                <h3 className="text-3xl font-bold text-slate-800">{hasAccess("user") ? formatCurrency(kpis.totalStockValue) : "••••••"}</h3>
              </div>
              <div className="p-3 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl shadow-lg shadow-violet-500/30 group-hover:scale-110 transition-transform">
                <Package className="h-6 w-6 text-white" />
              </div>
            </div>
            {hasAccess("user") ? (
              <div className="flex items-center gap-2">
                {kpis.lowStockCount > 0
                  ? <><div className="p-1.5 bg-red-100 rounded-lg"><AlertTriangle className="h-4 w-4 text-red-600" /></div><span className="text-sm text-red-600 font-semibold">{kpis.lowStockCount} items low stock</span></>
                  : <><CheckCircle2 className="h-5 w-5 text-emerald-500" /><span className="text-sm text-emerald-600 font-semibold">All stock optimal</span></>}
              </div>
            ) : <div className="flex items-center gap-2"><Lock className="h-4 w-4 text-slate-400" /><span className="text-sm text-slate-500 font-semibold">Access Restricted</span></div>}
          </div>

          <div onClick={() => hasAccess("admin") && onTabChange?.("sales")}
            className={`group bg-white border-2 border-slate-200 rounded-2xl p-6 ${hasAccess("admin") ? "cursor-pointer hover:border-cyan-400 hover:shadow-2xl hover:shadow-cyan-200/50 hover:-translate-y-1" : "opacity-60"} transition-all duration-300`}>
            <div className="flex justify-between items-start mb-5">
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Total Sales</p>
                <h3 className="text-3xl font-bold text-slate-800">{hasAccess("admin") ? formatCurrency(kpis.totalSales) : "••••••"}</h3>
              </div>
              <div className="p-3 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl shadow-lg shadow-cyan-500/30 group-hover:scale-110 transition-transform">
                <ShoppingCart className="h-6 w-6 text-white" />
              </div>
            </div>
            {hasAccess("admin")
              ? <div className="flex items-center gap-2 text-sm"><ArrowUpRight className="h-4 w-4 text-emerald-500" /><span className="text-slate-600 font-medium">{sales.length} transactions</span></div>
              : <div className="flex items-center gap-2"><Lock className="h-4 w-4 text-slate-400" /><span className="text-sm text-slate-500 font-semibold">Admin Access Required</span></div>}
          </div>

          <div className={`group bg-white border-2 border-slate-200 rounded-2xl p-6 ${hasAccess("developer") ? "hover:border-amber-400 hover:shadow-2xl hover:shadow-amber-200/50 hover:-translate-y-1" : "opacity-60"} transition-all duration-300`}>
            <div className="flex justify-between items-start mb-5">
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Purchases</p>
                <h3 className="text-3xl font-bold text-slate-800">{hasAccess("developer") ? formatCurrency(kpis.totalPurchases) : "••••••"}</h3>
              </div>
              <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl shadow-lg shadow-amber-500/30 group-hover:scale-110 transition-transform">
                <ShoppingBag className="h-6 w-6 text-white" />
              </div>
            </div>
            {hasAccess("developer")
              ? <div className="flex items-center gap-2 text-sm"><Clock className="h-4 w-4 text-slate-400" /><span className="text-slate-600 font-medium">{vouchers.filter((v) => ["CPV", "BPV"].includes(v.type)).length} vouchers</span></div>
              : <div className="flex items-center gap-2"><Lock className="h-4 w-4 text-slate-400" /><span className="text-sm text-slate-500 font-semibold">Developer Access Required</span></div>}
          </div>

          <div onClick={() => hasAccess("admin") && onTabChange?.("reports")}
            className={`group bg-white border-2 border-slate-200 rounded-2xl p-6 ${hasAccess("admin") ? "cursor-pointer hover:border-emerald-400 hover:shadow-2xl hover:shadow-emerald-200/50 hover:-translate-y-1" : "opacity-60"} transition-all duration-300`}>
            <div className="flex justify-between items-start mb-5">
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Net Profit</p>
                <h3 className={`text-3xl font-bold ${hasAccess("admin") ? (kpis.totalProfit >= 0 ? "text-emerald-600" : "text-red-600") : "text-slate-800"}`}>
                  {hasAccess("admin") ? formatCurrency(kpis.totalProfit) : "••••••"}
                </h3>
              </div>
              <div className={`p-3 rounded-xl shadow-lg group-hover:scale-110 transition-transform ${hasAccess("admin") && kpis.totalProfit >= 0 ? "bg-gradient-to-br from-emerald-500 to-green-600 shadow-emerald-500/30" : hasAccess("admin") ? "bg-gradient-to-br from-red-500 to-rose-600 shadow-red-500/30" : "bg-gradient-to-br from-slate-400 to-slate-500 shadow-slate-400/30"}`}>
                {hasAccess("admin") ? (kpis.totalProfit >= 0 ? <TrendingUp className="h-6 w-6 text-white" /> : <TrendingDown className="h-6 w-6 text-white" />) : <Lock className="h-6 w-6 text-white" />}
              </div>
            </div>
            {hasAccess("admin")
              ? <div className="flex items-center gap-2"><DollarSign className={`h-4 w-4 ${kpis.totalProfit >= 0 ? "text-emerald-500" : "text-red-500"}`} /><span className={`text-sm font-semibold ${kpis.totalProfit >= 0 ? "text-emerald-600" : "text-red-600"}`}>{kpis.totalSales > 0 ? ((kpis.totalProfit / kpis.totalSales) * 100).toFixed(1) : "0.0"}% margin</span></div>
              : <div className="flex items-center gap-2"><Lock className="h-4 w-4 text-slate-400" /><span className="text-sm text-slate-500 font-semibold">Admin Access Required</span></div>}
          </div>
        </div>

        {/* Charts */}
        {hasAccess("admin") && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
            <div className="lg:col-span-2 bg-white border-2 border-slate-200 rounded-2xl p-7 shadow-lg">
              <div className="mb-6">
                <h3 className="text-xl font-bold text-slate-800 mb-1">Daily Performance</h3>
                <p className="text-sm text-slate-500">Sales and profit trends over the last 7 days</p>
              </div>
              <div className="h-80">
                {dailyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dailyData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" stroke="#64748b" style={{ fontSize: "12px", fontWeight: 600 }} />
                      <YAxis stroke="#64748b" style={{ fontSize: "12px", fontWeight: 600 }} />
                      <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                      <Line type="monotone" dataKey="sales"  stroke="#06b6d4" strokeWidth={3} dot={{ fill: "#06b6d4", r: 5 }} />
                      <Line type="monotone" dataKey="profit" stroke="#8b5cf6" strokeWidth={3} dot={{ fill: "#8b5cf6", r: 5 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : <div className="flex items-center justify-center h-full text-slate-400 font-medium">No sales data available</div>}
              </div>
            </div>

            <div className="bg-white border-2 border-slate-200 rounded-2xl p-7 shadow-lg">
              <div className="mb-6">
                <h3 className="text-xl font-bold text-slate-800 mb-1">Stock Distribution</h3>
                <p className="text-sm text-slate-500">Value by category</p>
              </div>
              <div className="h-80">
                {categoryData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={categoryData} cx="50%" cy="50%" labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80} dataKey="value">
                        {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : <div className="flex items-center justify-center h-full text-slate-400 font-medium">No category data</div>}
              </div>
            </div>
          </div>
        )}

        {hasAccess("developer") && (
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-7 shadow-lg mb-10">
            <div className="mb-6">
              <h3 className="text-xl font-bold text-slate-800 mb-1">Top Selling Products</h3>
              <p className="text-sm text-slate-500">Best performing products by revenue</p>
            </div>
            <div className="h-80">
              {topProducts.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topProducts} margin={{ top: 5, right: 30, left: 0, bottom: 80 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} stroke="#64748b" style={{ fontSize: "12px", fontWeight: 600 }} />
                    <YAxis stroke="#64748b" style={{ fontSize: "12px", fontWeight: 600 }} />
                    <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                    <Bar dataKey="value" radius={[12, 12, 0, 0]}>
                      {topProducts.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : <div className="flex items-center justify-center h-full text-slate-400 font-medium">No sales data available</div>}
            </div>
          </div>
        )}

        {/* Bottom 3 cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-lg">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-red-100 rounded-xl"><AlertTriangle className="h-5 w-5 text-red-600" /></div>
              <div><h3 className="font-bold text-slate-800">Low Stock Alert</h3><p className="text-xs text-slate-500">Items needing restock</p></div>
            </div>
            {hasAccess("user") && lowStockItems.length > 0 ? (
              <div className="space-y-3">
                {lowStockItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-4 bg-gradient-to-r from-red-50 to-orange-50 rounded-xl border border-red-100">
                    <div><p className="font-semibold text-slate-800 text-sm">{item.name}</p><p className="text-xs text-slate-500">{item.category}</p></div>
                    <span className="text-red-600 font-bold text-lg">{item.quantity}</span>
                  </div>
                ))}
              </div>
            ) : !hasAccess("user")
              ? <div className="flex flex-col items-center justify-center py-12 text-slate-400"><Lock className="h-12 w-12 mb-2" /><p className="font-medium">Access Restricted</p></div>
              : <div className="flex flex-col items-center justify-center py-12 text-slate-400"><CheckCircle2 className="h-12 w-12 mb-2" /><p className="font-medium">No low stock items</p></div>}
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-lg">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-cyan-100 rounded-xl"><ShoppingCart className="h-5 w-5 text-cyan-600" /></div>
              <div><h3 className="font-bold text-slate-800">Recent Sales</h3><p className="text-xs text-slate-500">Latest transactions</p></div>
            </div>
            {hasAccess("admin") && recentSales.length > 0 ? (
              <div className="space-y-3">
                {recentSales.map((sale) => (
                  <div key={sale._id || sale.id} className="flex items-center justify-between p-4 bg-gradient-to-r from-cyan-50 to-blue-50 rounded-xl border border-cyan-100">
                    <div><p className="font-semibold text-slate-800 text-sm">{sale.product?.name || "Unknown"}</p><p className="text-xs text-slate-500">{new Date(sale.date).toLocaleDateString()}</p></div>
                    <span className="text-cyan-600 font-bold text-sm">{formatCurrency(sale.totalAmount)}</span>
                  </div>
                ))}
              </div>
            ) : !hasAccess("admin")
              ? <div className="flex flex-col items-center justify-center py-12 text-slate-400"><Lock className="h-12 w-12 mb-2" /><p className="font-medium">Admin Access Required</p></div>
              : <div className="flex flex-col items-center justify-center py-12 text-slate-400"><XCircle className="h-12 w-12 mb-2" /><p className="font-medium">No recent sales</p></div>}
          </div>

          <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-lg">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-amber-100 rounded-xl"><ShoppingBag className="h-5 w-5 text-amber-600" /></div>
              <div><h3 className="font-bold text-slate-800">Recent Purchases</h3><p className="text-xs text-slate-500">Latest purchase orders</p></div>
            </div>
            {hasAccess("developer") && recentPurchases.length > 0 ? (
              <div className="space-y-3">
                {recentPurchases.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-100">
                    <div><p className="font-semibold text-slate-800 text-sm">{p.voucherNo}</p><p className="text-xs text-slate-500">{p.date}</p></div>
                    <span className="text-amber-600 font-bold text-sm">{formatCurrency(p.amount)}</span>
                  </div>
                ))}
              </div>
            ) : !hasAccess("developer")
              ? <div className="flex flex-col items-center justify-center py-12 text-slate-400"><Lock className="h-12 w-12 mb-2" /><p className="font-medium">Developer Access Required</p></div>
              : <div className="flex flex-col items-center justify-center py-12 text-slate-400"><XCircle className="h-12 w-12 mb-2" /><p className="font-medium">No recent purchases</p></div>}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard