"use client"
import { useState, useEffect } from "react"
import { ArrowLeft, Edit, Trash2, AlertCircle } from "lucide-react"
import ApiHandler from "@/Api/apihandle"

function ExpensesPage({ onBack }) {
  const [expenses, setExpenses] = useState([])
  const [editingExpense, setEditingExpense] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [duplicateInfo, setDuplicateInfo] = useState(null)
  const [filterType, setFilterType] = useState("ALL")
  const [formData, setFormData] = useState({ code: "", name: "", type: "EXPENSE ACCOUNT" })

  useEffect(() => { loadExpenses() }, [])

  const loadExpenses = async () => {
    try {
      setLoading(true); setError("")
      const response = await ApiHandler.getChartExpenses()
      let data = []
      if (response.data?.data) data = response.data.data
      else if (response.data) data = response.data
      else if (Array.isArray(response)) data = response
      setExpenses(data)
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  const deriveNextCodeFromLocal = () => {
    if (expenses.length === 0) return "5001"
    const codes = expenses.map((e) => parseInt(e.code, 10)).filter((c) => !isNaN(c))
    return codes.length === 0 ? "5001" : (Math.max(...codes) + 1).toString()
  }

  const fetchNextCode = async () => {
    try {
      const res = await ApiHandler.getNextChartExpenseCode()
      if (res?.data?.nextCode) return String(res.data.nextCode)
      if (res?.nextCode) return String(res.nextCode)
    } catch (e) { console.log("Next-code API failed:", e?.message) }
    return deriveNextCodeFromLocal()
  }

  useEffect(() => {
    let isMounted = true
    const run = async () => {
      if (!editingExpense) {
        const code = await fetchNextCode()
        if (isMounted) setFormData((prev) => ({ ...prev, code }))
      }
    }
    run()
    return () => { isMounted = false }
  }, [expenses, editingExpense])

  const filteredExpenses = filterType === "ALL" ? expenses : expenses.filter((e) => e.type === filterType)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) { setError("Account name is required"); return }
    try {
      setLoading(true); setError(""); setDuplicateInfo(null)
      if (editingExpense) {
        await ApiHandler.updateChartExpense(editingExpense._id, formData)
        setEditingExpense(null)
      } else {
        await ApiHandler.createChartExpense(formData)
      }
      await loadExpenses()
      const next = await fetchNextCode()
      setFormData({ code: next, name: "", type: "EXPENSE ACCOUNT" })
    } catch (err) {
      if (err.suggestedName) {
        setDuplicateInfo({ typedName: formData.name, suggestedName: err.suggestedName, existingAsset: err.existingAsset })
        setFormData((prev) => ({ ...prev, name: err.suggestedName }))
      } else { setError(err.message) }
    } finally { setLoading(false) }
  }

  const handleEdit = (item) => {
    setEditingExpense(item); setDuplicateInfo(null); setError("")
    setFormData({ code: item.code, name: item.name, type: item.type })
  }

  const handleCancel = async () => {
    setEditingExpense(null); setDuplicateInfo(null); setError("")
    const next = await fetchNextCode()
    setFormData({ code: next, name: "", type: "EXPENSE ACCOUNT" })
  }

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this expense account?")) return
    try {
      setLoading(true); setError("")
      await ApiHandler.deleteChartExpense(id)
      await loadExpenses()
      const next = await fetchNextCode()
      setFormData({ code: next, name: "", type: "EXPENSE ACCOUNT" })
    } catch (err) { setError(err.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center space-x-4">
          <button onClick={onBack} className="flex items-center text-gray-600 hover:text-gray-900"><ArrowLeft className="h-5 w-5 mr-2" /> Back to Chart of Accounts</button>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mt-4">Expenses</h2>
        <p className="text-gray-600">Manage your business expense accounts</p>
      </div>

      {error && <div className="bg-red-50 border border-red-200 rounded-lg p-4"><p className="text-red-600">{error}</p></div>}

      {duplicateInfo && (
        <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4 flex items-start space-x-3">
          <AlertCircle className="h-5 w-5 text-yellow-500 mt-0.5 shrink-0" />
          <div className="text-sm text-yellow-800 w-full">
            <p className="font-semibold mb-2">"{duplicateInfo.typedName}" already exists!</p>
            {duplicateInfo.existingAsset && (
              <div className="bg-white border border-yellow-200 rounded-md px-3 py-2 mb-2 flex items-center justify-between text-xs text-gray-700">
                <span>
                  <span className="font-medium text-gray-500 mr-1">Code:</span>{duplicateInfo.existingAsset.code}
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="font-medium">{duplicateInfo.existingAsset.name}</span>
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="text-gray-500">{duplicateInfo.existingAsset.type}</span>
                </span>
                <span className="text-yellow-600 font-medium">Already Exists</span>
              </div>
            )}
            <p className="text-yellow-700">Name updated to <span className="font-semibold text-yellow-900">"{duplicateInfo.suggestedName}"</span>. Press <span className="font-semibold">Add Account</span> to confirm.</p>
          </div>
        </div>
      )}

      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{editingExpense ? "Edit Expense Account" : "Add Child Account"}</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Parent Account</label>
              <input type="text" value="Expenses" disabled className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">New Child Account *</label>
              <input type="text" value={formData.name}
                onChange={(e) => { setFormData({ ...formData, name: e.target.value }); setDuplicateInfo(null) }}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${duplicateInfo ? "border-yellow-400 bg-yellow-50" : "border-gray-300"}`}
                placeholder="Enter account name" required disabled={loading} />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Account Code</label>
              <input type="text" value={formData.code} readOnly className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Account Type</label>
              <select value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" disabled={loading}>
                <option value="EXPENSE ACCOUNT">Expense Account</option>
                <option value="Purchases">Purchases</option>
                <option value="Accessories">Accessories</option>
              </select>
            </div>
          </div>
          <div className="flex space-x-4">
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50" disabled={loading}>
              {loading ? "Processing..." : editingExpense ? "Update Account" : "Add Account"}
            </button>
            {editingExpense && <button type="button" onClick={handleCancel} className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400" disabled={loading}>Cancel</button>}
          </div>
        </form>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Child Accounts</h3>
          <div className="flex items-center space-x-2">
            <label className="text-sm text-gray-500">Filter by Type:</label>
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
              className="text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="ALL">All Types</option>
              <option value="EXPENSE ACCOUNT">Expense Account</option>
              <option value="Purchases">Purchases</option>
              <option value="Accessories">Accessories</option>
            </select>
          </div>
        </div>
        <div className="px-6 py-3 bg-gray-100 border-b border-gray-200">
          <div className="grid grid-cols-4 gap-4">
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">Code</div>
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">Account Name</div>
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">Type</div>
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</div>
          </div>
        </div>
        <div className="divide-y divide-gray-200">
          {loading ? (
            <div className="px-6 py-8 text-center text-gray-500">Loading expenses...</div>
          ) : filteredExpenses.length === 0 ? (
            <div className="px-6 py-8 text-center text-gray-500">
              {filterType === "ALL" ? "No child accounts found. Add your first account above." : `No accounts found for type "${filterType}".`}
            </div>
          ) : (
            filteredExpenses.map((item) => (
              <div key={item._id} className="px-6 py-4 hover:bg-gray-50">
                <div className="grid grid-cols-4 gap-4 items-center">
                  <div className="text-sm font-medium text-gray-900">{item.code}</div>
                  <div className="text-sm text-gray-900">{item.name}</div>
                  <div className="text-sm text-gray-500">{item.type}</div>
                  <div className="flex space-x-2">
                    <button onClick={() => handleEdit(item)} className="text-blue-600 hover:text-blue-900 p-1 rounded" disabled={loading}><Edit className="h-4 w-4" /></button>
                    <button onClick={() => handleDelete(item._id)} className="text-red-600 hover:text-red-900 p-1 rounded" disabled={loading}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
        {expenses.length > 0 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-600">Showing: <span className="font-medium">{filteredExpenses.length}</span> of <span className="font-medium">{expenses.length}</span> Accounts</div>
            {filterType !== "ALL" && <button onClick={() => setFilterType("ALL")} className="text-xs text-blue-600 hover:underline">Clear Filter</button>}
          </div>
        )}
      </div>
    </div>
  )
}

export default ExpensesPage