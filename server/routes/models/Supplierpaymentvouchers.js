// ⚠️ PARTIAL RECONSTRUCTION: Ye model Supplierpaymentcontroller ke istemaal se banaya gaya hai.
// TODO (zaroori):
//  1. TAX_ACCOUNTS: tax rate ke hisaab se { code, name } ka map. Original values yahan daalein.
//     Abhi khaali hai, is liye tax ledger entries nahi banengi.
//  2. lines ka schema: abhi Mixed hai. Original line schema se replace karein.
const mongoose = require("mongoose")

// TODO: original tax rate -> account mapping yahan daalein. Example: { 0.05: { code: "XXXX", name: "..." } }
const TAX_ACCOUNTS = {}

const supplierPaymentVoucherSchema = new mongoose.Schema(
  {
    voucherNumber: { type: String, unique: true, index: true },
    voucherDate: { type: Date, default: Date.now },
    accCrBank: { type: String, required: true },
    accCrBankName: { type: String },
    accDrSupplier: { type: String, required: true },
    accDrSupplierName: { type: String },
    narration: { type: String, default: "" },
    voucherAmount: { type: Number, required: true, min: 0 },
    taxRate: { type: Number, default: 0 },
    totalTaxAmount: { type: Number, default: 0 },
    netAmount: { type: Number, default: 0 },
    taxAccountCode: { type: String, default: "" },
    taxAccountName: { type: String, default: "" },
    lines: { type: [mongoose.Schema.Types.Mixed], default: [] },
    status: { type: String, enum: ["SAVED", "POSTED", "CANCELLED"], default: "SAVED" },
    period: { type: String },
  },
  { timestamps: true }
)

// voucherNumber auto-generate (SPV-0001, SPV-0002 ...). Original logic mein ye alag ho sakta hai.
supplierPaymentVoucherSchema.pre("validate", async function (next) {
  if (this.voucherNumber) return next()
  const last = await this.constructor.findOne().sort({ createdAt: -1 }).select("voucherNumber")
  const lastNum = last?.voucherNumber ? parseInt(last.voucherNumber.split("-").pop(), 10) || 0 : 0
  this.voucherNumber = `SPV-${String(lastNum + 1).padStart(4, "0")}`
  next()
})

const SupplierPaymentVoucher =
  mongoose.models.SupplierPaymentVoucher ||
  mongoose.model("SupplierPaymentVoucher", supplierPaymentVoucherSchema)

module.exports = { SupplierPaymentVoucher, TAX_ACCOUNTS }
