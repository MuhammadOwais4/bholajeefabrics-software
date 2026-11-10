import React, { useState, useEffect } from 'react';
import { Search, Package, AlertCircle, Calendar, Filter, X, ChevronDown, ChevronUp, Loader, RefreshCw, AlertTriangle, Receipt, ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react';

const API_BASE_URL = 'https://bholajeefabrics-software.vercel.app/api';

const apiClient = {
  get: async (url) => {
    try {
      const response = await fetch(`${API_BASE_URL}${url}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }
      return { data: await response.json() };
    } catch (error) {
      if (error.message.includes('Failed to fetch') || error.name === 'TypeError')
        throw new Error('Cannot connect to server. Please check if the server is running at ' + API_BASE_URL);
      throw error;
    }
  }
};

const productAPI = {
  getProducts: async (filters = {}) => { const p = new URLSearchParams(); Object.entries(filters).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.append(k, v) }); const url = p.toString() ? `/products?${p}` : "/products"; return (await apiClient.get(url)).data; },
  getLowStockProducts: async (filters = {}) => { const p = new URLSearchParams(); Object.entries(filters).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.append(k, v) }); const url = p.toString() ? `/products/filter/low-stock?${p}` : "/products/filter/low-stock"; return (await apiClient.get(url)).data; },
  getExpiringProducts: async (filters = {}) => { const p = new URLSearchParams(); Object.entries(filters).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.append(k, v) }); const url = p.toString() ? `/products/filter/expiring?${p}` : "/products/filter/expiring"; return (await apiClient.get(url)).data; },
  getExpiredProducts: async (filters = {}) => { const p = new URLSearchParams(); Object.entries(filters).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== '') p.append(k, v) }); const url = p.toString() ? `/products/filter/expired?${p}` : "/products/filter/expired"; return (await apiClient.get(url)).data; },
  getProductCategories: async () => (await apiClient.get("/products/meta/categories")).data,
  getOverheadVouchers: async () => {
    try {
      const res = await apiClient.get("/overhead-voucher");
      const data = res.data;
      if (Array.isArray(data)) return data;
      if (data?.data && Array.isArray(data.data)) return data.data;
      return [];
    } catch { return []; }
  },
};

const fmtNum = (n) => {
  const num = Number(n || 0);
  return num % 1 === 0 ? num.toLocaleString('en-US') : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const formatDate = (d) => {
  if (!d) return 'N/A';
  try { return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }
  catch { return d; }
};

const getExpiryStatus = (expiryDate) => {
  if (!expiryDate) return { status: 'unknown', color: 'bg-gray-100 text-gray-600', text: 'No date' };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate); expiry.setHours(0, 0, 0, 0);
  const d = Math.ceil((expiry - today) / 86400000);
  if (d < 0)  return { status: 'expired',  color: 'bg-red-100 text-red-700',    text: 'Expired' };
  if (d === 0) return { status: 'today',   color: 'bg-red-100 text-red-700',    text: 'Today' };
  if (d <= 3)  return { status: 'critical', color: 'bg-orange-100 text-orange-700', text: `${d}d left` };
  if (d <= 7)  return { status: 'warning', color: 'bg-yellow-100 text-yellow-700', text: `${d}d left` };
  if (d <= 30) return { status: 'caution', color: 'bg-blue-100 text-blue-700',  text: `${d}d left` };
  return              { status: 'good',    color: 'bg-green-100 text-green-700', text: `${d}d left` };
};

const PAYMENT_BADGE = { Cash: 'bg-green-100 text-green-800', Bank: 'bg-blue-100 text-blue-800', Accrued: 'bg-purple-100 text-purple-800' };
const STATUS_BADGE  = { SAVED: 'bg-emerald-100 text-emerald-700', POSTED: 'bg-blue-100 text-blue-700', DRAFT: 'bg-yellow-100 text-yellow-800', CANCELLED: 'bg-red-100 text-red-800' };
const CAT_COLORS    = { labour: 'bg-blue-100 text-blue-800', transport: 'bg-green-100 text-green-800', packaging: 'bg-purple-100 text-purple-800', customs: 'bg-red-100 text-red-800', insurance: 'bg-yellow-100 text-yellow-800', loading: 'bg-orange-100 text-orange-800', other: 'bg-gray-100 text-gray-700' };

// ─── Sortable column header ────────────────────────────────────────────────
const SortTh = ({ label, colKey, sortKey, sortDir, onSort, className = '' }) => {
  const active = sortKey === colKey;
  const Icon = active ? (sortDir === 1 ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <th
      onClick={() => onSort(colKey)}
      className={`px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide cursor-pointer select-none whitespace-nowrap hover:text-slate-700 ${className}`}
    >
      <span className="flex items-center gap-1">
        {label}
        <Icon className={`w-3 h-3 ${active ? 'text-blue-500' : 'text-slate-300'}`} />
      </span>
    </th>
  );
};

// ─── Main Component ────────────────────────────────────────────────────────
const ProductManagementDashboard = () => {
  const [products, setProducts]     = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState(null);
  const [activeTab, setActiveTab]   = useState('all');
  const [showFilters, setShowFilters] = useState(false);

  // Sort state for products table
  const [sortKey, setSortKey]   = useState('');
  const [sortDir, setSortDir]   = useState(1); // 1 = asc, -1 = desc

  // Overhead state
  const [ohvList, setOhvList]     = useState([]);
  const [ohvLoading, setOhvLoading] = useState(false);
  const [ohvError, setOhvError]   = useState(null);
  const [ohvSearch, setOhvSearch] = useState('');
  const [ohvMode, setOhvMode]     = useState('All');

  const [filters, setFilters]     = useState({ search: '', category: '', lowStock: '', vendorName: '', startDate: '', endDate: '' });
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => { loadCategories(); loadOhvBadge(); }, []);
  useEffect(() => {
    if (activeTab === 'overhead') loadOverheadVouchers();
    else loadProducts();
  }, [activeTab]);

  const loadCategories = async () => {
    try { const d = await productAPI.getProductCategories(); setCategories(Array.isArray(d) ? d : []); } catch {}
  };

  const loadOhvBadge = async () => {
    try { const d = await productAPI.getOverheadVouchers(); setOhvList(Array.isArray(d) ? d : []); } catch {}
  };

  const loadOverheadVouchers = async () => {
    setOhvLoading(true); setOhvError(null);
    try { const d = await productAPI.getOverheadVouchers(); setOhvList(Array.isArray(d) ? d : []); }
    catch (err) { setOhvError(err.message); }
    finally { setOhvLoading(false); }
  };

  const loadProducts = async () => {
    setLoading(true); setError(null);
    try {
      const cf = {};
      if (filters.search)     cf.search     = filters.search;
      if (filters.category)   cf.category   = filters.category;
      if (filters.vendorName) cf.vendorName = filters.vendorName;
      if (filters.startDate)  cf.startDate  = filters.startDate;
      if (filters.endDate)    cf.endDate    = filters.endDate;

      let data;
      if (activeTab === 'all')      { if (filters.lowStock === 'true') cf.lowStock = 'true'; data = await productAPI.getProducts(cf); }
      else if (activeTab === 'lowStock') { cf.threshold = 5; data = await productAPI.getLowStockProducts(cf); }
      else if (activeTab === 'expiring') { cf.days = 30;     data = await productAPI.getExpiringProducts(cf); }
      else if (activeTab === 'expired')  {                   data = await productAPI.getExpiredProducts(cf); }
      else                               {                   data = await productAPI.getProducts(cf); }

      if (Array.isArray(data)) setProducts(data);
      else if (data?.products) setProducts(data.products);
      else setProducts([]);
    } catch (err) { setError(err.message); setProducts([]); }
    finally { setLoading(false); }
  };

  const handleSearch  = () => { setFilters(p => ({ ...p, search: searchQuery })); setTimeout(loadProducts, 100); };
  const handleFilterChange = (k, v) => setFilters(p => ({ ...p, [k]: v }));
  const clearFilters  = () => { setFilters({ search: '', category: '', lowStock: '', vendorName: '', startDate: '', endDate: '' }); setSearchQuery(''); setTimeout(loadProducts, 100); };

  const handleSort = (key) => {
    if (sortKey === key) setSortDir(d => d * -1);
    else { setSortKey(key); setSortDir(1); }
  };

  // Sorted products
  const sortedProducts = [...products].sort((a, b) => {
    if (!sortKey) return 0;
    let av = sortKey === 'total' ? (a.quantity || 0) * (a.purchaseRate || 0) : (a[sortKey] ?? '');
    let bv = sortKey === 'total' ? (b.quantity || 0) * (b.purchaseRate || 0) : (b[sortKey] ?? '');
    if (typeof av === 'string') { av = av.toLowerCase(); bv = (bv || '').toString().toLowerCase(); }
    return av < bv ? -sortDir : av > bv ? sortDir : 0;
  });

  const grandTotal = sortedProducts.reduce((s, p) => s + (p.quantity || 0) * (p.purchaseRate || 0), 0);

  // Filtered OHV
  const filteredOhv = ohvList.filter(v => {
    const modeOk   = ohvMode === 'All' || v.paymentMode === ohvMode;
    const searchOk = !ohvSearch || [v.voucherNumber, v.description, v.accountName].some(s => s?.toLowerCase().includes(ohvSearch.toLowerCase()));
    return modeOk && searchOk;
  });
  const ohvTotal = filteredOhv.reduce((s, v) => s + (v.totalAmount || 0), 0);

  const TAB_CONFIG = [
    { id: 'all',      label: 'All Products',       Icon: Package,       active: 'bg-blue-500 text-white'   },
    { id: 'lowStock', label: 'Low Stock',           Icon: AlertCircle,   active: 'bg-blue-500 text-white'   },
    { id: 'expiring', label: 'Expiring Soon',       Icon: Calendar,      active: 'bg-orange-500 text-white' },
    { id: 'expired',  label: 'Expired',             Icon: AlertTriangle, active: 'bg-red-500 text-white'    },
    { id: 'overhead', label: 'Overhead Vouchers',   Icon: Receipt,       active: 'bg-amber-500 text-white'  },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-800 mb-1">Product Management</h1>
            <p className="text-slate-500 text-sm">Monitor inventory & overhead expenses</p>
          </div>
          <button
            onClick={() => activeTab === 'overhead' ? loadOverheadVouchers() : loadProducts()}
            disabled={loading || ohvLoading}
            className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${(loading || ohvLoading) ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-6 bg-white p-2 rounded-xl shadow-sm">
          {TAB_CONFIG.map(({ id, label, Icon, active }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 md:px-4 md:py-3 rounded-lg transition-all min-w-fit font-medium text-xs md:text-sm ${activeTab === id ? active : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <Icon className="w-4 h-4" />
              {label}
              {id === 'overhead' && ohvList.length > 0 && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${activeTab === 'overhead' ? 'bg-white text-amber-600' : 'bg-amber-100 text-amber-700'}`}>
                  {ohvList.length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ══ OVERHEAD VOUCHERS TAB ══ */}
        {activeTab === 'overhead' && (
          <div>
            {/* Summary cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
              {[
                { label: 'Total Vouchers', value: ohvList.length,                                                                            color: 'text-slate-700',  bg: 'bg-white'       },
                { label: 'Total Amount',   value: `Rs. ${fmtNum(ohvList.reduce((s, v) => s + (v.totalAmount || 0), 0))}`,                    color: 'text-amber-700',  bg: 'bg-amber-50'    },
                { label: 'Cash',           value: `Rs. ${fmtNum(ohvList.filter(v => v.paymentMode === 'Cash').reduce((s, v) => s + (v.totalAmount || 0), 0))}`,    color: 'text-green-700',  bg: 'bg-green-50'    },
                { label: 'Bank',           value: `Rs. ${fmtNum(ohvList.filter(v => v.paymentMode === 'Bank').reduce((s, v) => s + (v.totalAmount || 0), 0))}`,    color: 'text-blue-700',   bg: 'bg-blue-50'     },
                { label: 'Accrued',        value: `Rs. ${fmtNum(ohvList.filter(v => v.paymentMode === 'Accrued').reduce((s, v) => s + (v.totalAmount || 0), 0))}`, color: 'text-purple-700', bg: 'bg-purple-50'   },
              ].map(s => (
                <div key={s.label} className={`${s.bg} rounded-xl p-4 shadow-sm border border-slate-100`}>
                  <div className="text-xs text-slate-500 uppercase tracking-wide mb-1">{s.label}</div>
                  <div className={`text-base font-bold ${s.color} font-mono`}>{s.value}</div>
                </div>
              ))}
            </div>

            {/* Toolbar */}
            <div className="bg-white rounded-xl shadow-sm p-4 mb-4 flex flex-col md:flex-row gap-3 items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text" placeholder="Search voucher no, description, account..."
                  value={ohvSearch} onChange={e => setOhvSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-400 text-sm"
                />
              </div>
              <div className="flex gap-2">
                {['All', 'Cash', 'Bank', 'Accrued'].map(m => (
                  <button key={m} onClick={() => setOhvMode(m)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${ohvMode === m ? (m === 'Cash' ? 'bg-green-500 text-white' : m === 'Bank' ? 'bg-blue-500 text-white' : m === 'Accrued' ? 'bg-purple-500 text-white' : 'bg-amber-500 text-white') : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {ohvLoading && <div className="flex justify-center py-16"><Loader className="w-8 h-8 text-amber-500 animate-spin" /></div>}
            {ohvError   && <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 text-sm mb-4">{ohvError}</div>}

            {!ohvLoading && !ohvError && (
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px]">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide w-10">#</th>
                        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Voucher No.</th>
                        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Date</th>
                        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Mode</th>
                        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</th>
                        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Account</th>
                        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Description</th>
                        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Lines</th>
                        <th className="px-3 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOhv.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-16 text-center">
                            <Receipt className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500 font-medium">No vouchers found</p>
                          </td>
                        </tr>
                      ) : filteredOhv.map((v, i) => (
                        <tr key={v._id || i} className="hover:bg-slate-50 transition-colors">
                          <td className="px-3 py-3 text-sm text-slate-400">{i + 1}</td>
                          <td className="px-3 py-3 text-sm font-mono font-semibold text-slate-700">{v.voucherNumber || '—'}</td>
                          <td className="px-3 py-3 text-sm text-slate-600 whitespace-nowrap">{formatDate(v.voucherDate)}</td>
                          <td className="px-3 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${PAYMENT_BADGE[v.paymentMode] || 'bg-gray-100 text-gray-700'}`}>
                              {v.paymentMode || '—'}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_BADGE[v.status] || 'bg-gray-100 text-gray-700'}`}>
                              {v.status || '—'}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-sm font-medium text-slate-700 max-w-[140px] truncate" title={v.accountName || ''}>
                            {v.accountName || v.account || '—'}
                          </td>
                          <td className="px-3 py-3 text-sm text-slate-500 max-w-[160px] truncate italic" title={v.description || ''}>
                            {v.description || '—'}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex flex-col gap-1.5">
                              {(v.lines || []).map((line, li) => (
                                <div key={li} className="flex items-center justify-between gap-2 text-xs">
                                  <span className={`px-1.5 py-0.5 rounded-full font-semibold ${CAT_COLORS[line.category] || 'bg-gray-100 text-gray-700'}`}>
                                    {line.categoryLabel || line.category}
                                  </span>
                                  <span className="font-mono text-slate-600">Rs. {fmtNum(line.amount)}</span>
                                  {line.note && (
                                    <span className="font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
                                      {line.note}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-bold text-amber-700">
                            Rs. {fmtNum(v.totalAmount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    {filteredOhv.length > 0 && (
                      <tfoot className="bg-slate-50 border-t border-slate-200">
                        <tr>
                          <td colSpan={8} className="px-3 py-3 text-sm font-semibold text-slate-600">
                            Showing {filteredOhv.length} voucher{filteredOhv.length !== 1 ? 's' : ''}
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-bold text-amber-700">
                            Rs. {fmtNum(ohvTotal)}
                          </td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ══ PRODUCTS TABS ══ */}
        {activeTab !== 'overhead' && (
          <>
            {/* Search and Filter Bar */}
            <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
              <div className="flex flex-col md:flex-row gap-3 mb-0">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="text" placeholder="Search by product name..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    onKeyPress={e => e.key === 'Enter' && handleSearch()}
                    className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <button onClick={handleSearch} className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
                  Search
                </button>
                <button onClick={() => setShowFilters(!showFilters)} className="px-6 py-3 border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  <span>Filters</span>
                  {showFilters ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>

              {showFilters && (
                <div className="pt-4 mt-4 border-t border-slate-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Category</label>
                      <select value={filters.category} onChange={e => handleFilterChange('category', e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                        <option value="">All Categories</option>
                        {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Vendor Name</label>
                      <input type="text" value={filters.vendorName} onChange={e => handleFilterChange('vendorName', e.target.value)}
                        placeholder="Search vendor..."
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                    {activeTab === 'all' && (
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Stock Status</label>
                        <select value={filters.lowStock} onChange={e => handleFilterChange('lowStock', e.target.value)}
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                          <option value="">All</option>
                          <option value="true">Low Stock Only</option>
                        </select>
                      </div>
                    )}
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Start Date</label>
                      <input type="date" value={filters.startDate} onChange={e => handleFilterChange('startDate', e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">End Date</label>
                      <input type="date" value={filters.endDate} onChange={e => handleFilterChange('endDate', e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    </div>
                  </div>
                  <div className="mt-4 flex justify-end gap-2">
                    <button onClick={clearFilters} className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:bg-slate-50 rounded-lg">
                      <X className="w-4 h-4" /> Clear Filters
                    </button>
                    <button onClick={loadProducts} className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">
                      Apply Filters
                    </button>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-medium text-red-800 mb-1">Error Loading Products</h3>
                  <p className="text-red-600 text-sm">{error}</p>
                  <button onClick={loadProducts} className="mt-3 text-sm text-red-700 underline">Try Again</button>
                </div>
              </div>
            )}

            {loading && (
              <div className="flex flex-col items-center justify-center py-20">
                <Loader className="w-8 h-8 text-blue-500 animate-spin mb-4" />
                <p className="text-slate-600">Loading products...</p>
              </div>
            )}

            {!loading && !error && (
              <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px]">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide w-10">#</th>
                        <SortTh label="Name"          colKey="name"         sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="w-48" />
                        <SortTh label="Category"      colKey="category"     sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="w-28" />
                        <SortTh label="Qty"           colKey="quantity"     sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="w-20" />
                        <SortTh label="Purchase Rate" colKey="purchaseRate" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="w-32" />
                        <SortTh label="Sale Rate"     colKey="saleRate"     sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="w-28" />
                        <SortTh label="Total Amount"  colKey="total"        sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="w-36" />
                        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide w-32">Vendor</th>
                        <SortTh label="Expiry"        colKey="expiryDate"   sortKey={sortKey} sortDir={sortDir} onSort={handleSort} className="w-28" />
                        <th className="px-3 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide w-24">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedProducts.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="py-16 text-center">
                            <Package className="w-14 h-14 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500 font-medium">No products found</p>
                            <p className="text-slate-400 text-sm mt-1">
                              {activeTab === 'lowStock' && 'No low stock products found'}
                              {activeTab === 'expiring' && 'No products expiring soon'}
                              {activeTab === 'expired'  && 'No expired products found'}
                              {activeTab === 'all'      && 'No products available'}
                            </p>
                          </td>
                        </tr>
                      ) : sortedProducts.map((product, i) => {
                        const exp    = getExpiryStatus(product.expiryDate);
                        const total  = (product.quantity || 0) * (product.purchaseRate || 0);
                        const qtyLow = (product.quantity || 0) < 5;
                        const vendor = product.vendorName ? (product.vendorName.name || product.vendorName) : '—';
                        return (
                          <tr key={product._id || i} className="hover:bg-slate-50 transition-colors">
                            <td className="px-3 py-3 text-sm text-slate-400">{i + 1}</td>
                            <td className="px-3 py-3 text-sm font-semibold text-slate-800 max-w-[180px] truncate" title={product.name}>
                              <div>{product.name}</div>
                              <div className="text-xs text-slate-400 font-mono font-normal">{product.grn || ''}</div>
                            </td>
                            <td className="px-3 py-3">
                              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                                {product.category || 'N/A'}
                              </span>
                            </td>
                            <td className={`px-3 py-3 text-sm font-semibold ${qtyLow ? 'text-orange-600' : 'text-slate-800'}`}>
                              {fmtNum(product.quantity || 0)}
                            </td>
                            <td className="px-3 py-3 text-sm font-mono text-slate-700">Rs. {fmtNum(product.purchaseRate || 0)}</td>
                            <td className="px-3 py-3 text-sm font-mono text-slate-700">Rs. {fmtNum(product.saleRate || 0)}</td>
                            <td className="px-3 py-3 text-sm font-mono font-semibold text-blue-700">Rs. {fmtNum(total)}</td>
                            <td className="px-3 py-3 text-sm text-slate-500 max-w-[120px] truncate" title={vendor}>{vendor}</td>
                            <td className="px-3 py-3 text-sm font-mono text-slate-600 whitespace-nowrap">{formatDate(product.expiryDate)}</td>
                            <td className="px-3 py-3">
                              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${exp.color}`}>
                                {exp.text}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    {sortedProducts.length > 0 && (
                      <tfoot className="bg-slate-50 border-t border-slate-200">
                        <tr>
                          <td colSpan={6} className="px-3 py-3 text-sm font-semibold text-slate-600">
                            Showing {sortedProducts.length} product{sortedProducts.length !== 1 ? 's' : ''}
                          </td>
                          <td className="px-3 py-3 text-sm font-mono font-bold text-blue-700">
                            Rs. {fmtNum(grandTotal)}
                          </td>
                          <td colSpan={3}></td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
};

export default ProductManagementDashboard;