"use client"
import { useState, useEffect } from "react"
import { ArrowLeft, Edit, Trash2, AlertCircle } from "lucide-react"
import ApiHandler from "@/Api/apihandle"

function AssetsPage({ onBack }) {
  const [assets, setAssets] = useState([])
  const [editingAsset, setEditingAsset] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [duplicateInfo, setDuplicateInfo] = useState(null)
  const [filterType, setFilterType] = useState("ALL")
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    type: "CASH ACCOUNT",
  })

  useEffect(() => { loadAssets() }, [])

  const loadAssets = async () => {
    try {
      setLoading(true)
      setError("")
      const response = await ApiHandler.getAssets()
      setAssets(response.data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const getNextAccountCode = () => {
    if (assets.length === 0) return "1001"
    const codes = assets.map((a) => Number.parseInt(a.code, 10))
    return (Math.max(...codes) + 1).toString()
  }

  useEffect(() => {
    if (!editingAsset) {
      setFormData((prev) => ({ ...prev, code: getNextAccountCode() }))
    }
  }, [assets, editingAsset])

  const filteredAssets = filterType === "ALL"
    ? assets
    : assets.filter((a) => a.type === filterType)

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)
      setError("")
      setDuplicateInfo(null)

      const dataToSubmit = { ...formData }
      if (!editingAsset) {
        try {
          const codeResponse = await ApiHandler.getNextAssetCode()
          dataToSubmit.code = codeResponse.nextCode
        } catch (codeError) {
          console.warn("Failed to get next code:", codeError)
        }
      }

      if (editingAsset) {
        await ApiHandler.updateAsset(editingAsset._id, dataToSubmit)
        setEditingAsset(null)
      } else {
        await ApiHandler.createAsset(dataToSubmit)
      }

      await loadAssets()
      setFormData({ code: getNextAccountCode(), name: "", type: "CASH ACCOUNT" })
    } catch (err) {
      if (err.suggestedName) {
        setDuplicateInfo({
          typedName: formData.name,
          suggestedName: err.suggestedName,
          existingAsset: err.existingAsset,
        })
        setFormData((prev) => ({ ...prev, name: err.suggestedName }))
      } else {
        setError(err.message)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (asset) => {
    setEditingAsset(asset)
    setDuplicateInfo(null)
    setError("")
    setFormData({ code: asset.code, name: asset.name, type: asset.type })
  }

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this asset?")) return
    try {
      setLoading(true)
      setError("")
      await ApiHandler.deleteAsset(id)
      await loadAssets()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center space-x-4">
          <button onClick={onBack} className="flex items-center text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-5 w-5 mr-2" />
            Back to Chart of Accounts
          </button>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mt-4">Assets</h2>
        <p className="text-gray-600">Manage your business asset accounts</p>
      </div>

      {/* Generic Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Duplicate Warning Box */}
      {duplicateInfo && (
        <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4 flex items-start space-x-3">
          <AlertCircle className="h-5 w-5 text-yellow-500 mt-0.5 shrink-0" />
          <div className="text-sm text-yellow-800 w-full">
            <p className="font-semibold mb-2">
              "{duplicateInfo.typedName}" already exists!
            </p>
            {duplicateInfo.existingAsset && (
              <div className="bg-white border border-yellow-200 rounded-md px-3 py-2 mb-2 flex items-center justify-between text-xs text-gray-700">
                <span>
                  <span className="font-medium text-gray-500 mr-1">Code:</span>
                  {duplicateInfo.existingAsset.code}
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="font-medium">{duplicateInfo.existingAsset.name}</span>
                  <span className="mx-2 text-gray-300">|</span>
                  <span className="text-gray-500">{duplicateInfo.existingAsset.type}</span>
                </span>
                <span className="text-yellow-600 font-medium">Already Exists</span>
              </div>
            )}
            <p className="text-yellow-700">
              Name updated to{" "}
              <span className="font-semibold text-yellow-900">"{duplicateInfo.suggestedName}"</span>.
              Press <span className="font-semibold">Add Account</span> to confirm.
            </p>
          </div>
        </div>
      )}

      {/* Form */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          {editingAsset ? "Edit Asset Account" : "Add Child Account"}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Parent Account</label>
              <input type="text" value="Assets" disabled
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">New Child Account</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => {
                  setFormData({ ...formData, name: e.target.value })
                  setDuplicateInfo(null)
                }}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  duplicateInfo ? "border-yellow-400 bg-yellow-50" : "border-gray-300"
                }`}
                placeholder="Enter account name"
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Account Code</label>
              <input type="text" value={formData.code} readOnly
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-600" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Account Type</label>
              <select value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={loading}>
                <option value="CASH ACCOUNT">Cash Account</option>
                <option value="BANK ACCOUNT">Bank Account</option>
                <option value="RECEIVABLES">Receivables</option>
                <option value="Stock">Stock</option>
                <option value="General Account">General Account</option>
              </select>
            </div>
          </div>

          <div className="flex space-x-4">
            <button type="submit"
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
              disabled={loading}>
              {loading ? "Processing..." : editingAsset ? "Update Account" : "Add Account"}
            </button>
            {editingAsset && (
              <button type="button"
                onClick={() => {
                  setEditingAsset(null)
                  setDuplicateInfo(null)
                  setError("")
                  setFormData({ code: getNextAccountCode(), name: "", type: "CASH ACCOUNT" })
                }}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400"
                disabled={loading}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Child Accounts</h3>
          {/* Filter Dropdown */}
          <div className="flex items-center space-x-2">
            <label className="text-sm text-gray-500">Filter by Type:</label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All Types</option>
              <option value="CASH ACCOUNT">Cash Account</option>
              <option value="BANK ACCOUNT">Bank Account</option>
              <option value="RECEIVABLES">Receivables</option>
              <option value="Stock">Stock</option>
              <option value="General Account">General Account</option>
            </select>
          </div>
        </div>

        {/* Table Header */}
        <div className="px-6 py-3 bg-gray-100 border-b border-gray-200">
          <div className="grid grid-cols-4 gap-4">
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">Code</div>
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">Account Name</div>
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">Type</div>
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</div>
          </div>
        </div>

        {/* Table Body */}
        <div className="divide-y divide-gray-200">
          {loading ? (
            <div className="px-6 py-8 text-center text-gray-500">Loading assets...</div>
          ) : filteredAssets.length === 0 ? (
            <div className="px-6 py-8 text-center text-gray-500">
              {filterType === "ALL"
                ? "No child accounts found. Add your first account above."
                : `No accounts found for type "${filterType}".`}
            </div>
          ) : (
            filteredAssets.map((asset) => (
              <div key={asset._id} className="px-6 py-4 hover:bg-gray-50">
                <div className="grid grid-cols-4 gap-4 items-center">
                  <div className="text-sm font-medium text-gray-900">{asset.code}</div>
                  <div className="text-sm text-gray-900">{asset.name}</div>
                  <div className="text-sm text-gray-500">{asset.type}</div>
                  <div className="flex space-x-2">
                    <button onClick={() => handleEdit(asset)}
                      className="text-blue-600 hover:text-blue-900 p-1 rounded" disabled={loading}>
                      <Edit className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(asset._id)}
                      className="text-red-600 hover:text-red-900 p-1 rounded" disabled={loading}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {assets.length > 0 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Showing: <span className="font-medium">{filteredAssets.length}</span> of{" "}
              <span className="font-medium">{assets.length}</span> Accounts
            </div>
            {filterType !== "ALL" && (
              <button
                onClick={() => setFilterType("ALL")}
                className="text-xs text-blue-600 hover:underline">
                Clear Filter
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default AssetsPage