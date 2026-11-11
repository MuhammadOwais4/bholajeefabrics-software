// ⚠️ Ye model revenueController ke istemaal se dobara banaya gaya hai (asset model jaisa structure).
// Revenue controller mein type ki koi fixed list nahi hai, is liye type free text hai.
// Agar aapke original model mein aur fields/enum hain, unhe wapas daalein.
const mongoose = require("mongoose")

const revenueSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, required: true, trim: true, default: "REVENUE ACCOUNT" },
    isActive: { type: Boolean, default: true },
    balance: { type: Number, default: 0 },
    description: { type: String, trim: true },
  },
  { timestamps: true }
)

revenueSchema.index({ code: 1 })
revenueSchema.index({ type: 1 })

module.exports = mongoose.models.Revenue || mongoose.model("Revenue", revenueSchema)
