const express = require("express")
const router = express.Router()
const {
  getAllAssets,
  getAssetById,
  createAsset,
  updateAsset,
  deleteAsset,
  getNextAssetCode,
} = require("../controllers/chart-of-accounts/assetController")

// Note: "/next-code" ko "/:id" se PEHLE rakha hai, warna "next-code" ko id samjha jayega
router.get("/", getAllAssets)
router.get("/next-code", getNextAssetCode)
router.get("/:id", getAssetById)
router.post("/", createAsset)
router.put("/:id", updateAsset)
router.delete("/:id", deleteAsset)

module.exports = router
