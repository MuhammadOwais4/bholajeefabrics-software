const express = require("express")
const router = express.Router()
const {
  getAllAccounts,
  getAccountsByCategory,
  createAccount,
  updateAccount,
  deleteAccount,
  getAccountById,
} = require("./controllers/accountController")

// Note: "/by-type/:category" ko "/:id" se PEHLE rakha hai
router.get("/", getAllAccounts)
router.get("/by-type/:category", getAccountsByCategory)
router.get("/:id", getAccountById)
router.post("/", createAccount)
router.put("/:id", updateAccount)
router.delete("/:id", deleteAccount)

module.exports = router
