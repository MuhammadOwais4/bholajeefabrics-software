// ⚠️ Ye model equityController ke istemaal se dobara banaya gaya hai (asset model jaisa structure).
// Agar aapke original model mein aur fields hain, unhe wapas daalein.
const mongoose = require("mongoose")

const equitySchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ["Capital", "Drawings", "Retained Earnings", "EQUITY ACCOUNT"],
      default: "EQUITY ACCOUNT",
    },
    isActive: { type: Boolean, default: true },
    balance: { type: Number, default: 0 },
    description: { type: String, trim: true },
  },
  { timestamps: true }
)

equitySchema.index({ code: 1 })
equitySchema.index({ type: 1 })

module.exports = mongoose.models.Equity || mongoose.model("Equity", equitySchema)
