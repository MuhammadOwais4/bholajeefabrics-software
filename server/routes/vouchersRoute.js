// ⚠️ PLACEHOLDER: Ye file original zip mein khaali thi.
// Asli routes wapas daalein. Abhi ye sirf server boot hone deta hai.
const express = require("express")
const router = express.Router()

router.all("*", (req, res) => {
  res.status(501).json({ message: "vouchersRoute not restored yet" })
})

module.exports = router
