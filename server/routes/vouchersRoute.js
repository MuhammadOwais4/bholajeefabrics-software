const express = require("express")
const router = express.Router()
const {
  getAllVouchers,
  getVoucherById,
  createVoucher,
  updateVoucher,
  deleteVoucher,
  postVoucher,
  getVoucherStats,
} = require("./controllers/voucherController")

// Specific routes "/:id" se PEHLE
router.get("/", getAllVouchers)
router.get("/by-type", getAllVouchers) // frontend: /vouchers/by-type?type=CPV ... (controller req.query.type use karta hai)
router.get("/stats", getVoucherStats)

// ⚠️ TODO: frontend /vouchers/next-number/:type call karta hai, lekin ye handler voucherController mein nahi mila.
// Iska asli code aapki original copy se lena hoga. Abhi ye 501 dega.
router.get("/next-number/:type", (req, res) => {
  res.status(501).json({ message: "next-number handler not restored yet" })
})

router.get("/:id", getVoucherById)
router.post("/", createVoucher)
router.put("/:id", updateVoucher)
router.delete("/:id", deleteVoucher)
router.patch("/:id/post", postVoucher)

module.exports = router
