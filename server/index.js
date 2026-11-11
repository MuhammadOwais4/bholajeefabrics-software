const express = require("express")
const mongoose = require("mongoose")
const cors = require("cors")
require("dotenv").config()

const app = express()

// Middleware
// CORS: sirf ye frontends API call kar sakte hain
app.use(
  cors({
    origin: [
      "https://denminlocker-84mg.vercel.app",
      "https://bholajeefabrics-software.vercel.app",
      "https://bholajeefabrics-software-yy2n.vercel.app",
    ],
    credentials: true,
  })
)
app.use(express.json())

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "Server is running", timestamp: new Date().toISOString() })
})

// ✅ FIX: cache the connection PROMISE, not just a boolean.
// With a boolean, parallel requests hitting a warm container can all see
// isConnected === false at the same time (before the first connect() resolves)
// and each fire their own mongoose.connect() → connection storm → SSL errors.
let connectionPromise = null

async function connectDB() {
  if (mongoose.connection.readyState === 1) return // already connected

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGODB_URI, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000,
      })
      .then(() => {
        console.log("Connected to MongoDB")
      })
      .catch((error) => {
        connectionPromise = null // allow retry on next request
        throw error
      })
  }

  return connectionPromise
}

app.use(async (req, res, next) => {
  try {
    await connectDB()
    next()
  } catch (error) {
    console.error("MongoDB connection error:", error)
    res.status(500).json({ message: "Database connection failed", error: error.message })
  }
})

// Routes
app.use("/api/products", require("./routes/productRoutes"))
app.use("/api/sale-discount", require("./routes/sale-discount-Routes"))
app.use("/api/purchases-discount", require("./routes/purchases-discount-Routes"))
app.use("/api/sales", require("./routes/saleRoutes"))
app.use("/api/notifications", require("./routes/notificationRoutes"))
app.use("/api/dashboard", require("./routes/dashboardRoutes"))
app.use("/api/chart-of-accounts/assets", require("./routes/chart-of-accounts/assetRoutes"))
app.use("/api/chart-of-accounts/equity", require("./routes/chart-of-accounts/equityRoutes"))
app.use("/api/chart-of-accounts/liabilities", require("./routes/chart-of-accounts/liabilityRoutes"))
app.use("/api/chart-of-accounts/revenue", require("./routes/chart-of-accounts/revenueRoutes"))
app.use("/api/chart-of-accounts/expenses", require("./routes/chart-of-accounts/expenseRoutes"))
app.use("/api/vouchers", require("./routes/vouchersRoute"))
app.use("/api/accounts", require("./routes/accountsRoute"))
app.use("/api/trial-balance", require("./routes/trial-balance-route"))
app.use("/api/ledgers", require("./routes/ledgerRoutes"))
app.use("/api/supplier-payment", require("./routes/supplierPaymentRoutes"))
app.use("/api/customer-receipt", require("./routes/customerReceiptRoutes"))
app.use("/api/profit-loss", require("./routes/Profitlossroutes"))
app.use("/api/auth", require("./routes/authRoutes"))
app.use("/api/overhead-voucher", require("./routes/Overheadvoucherroutes"))

// 404 handler (after all routes, before error handler)
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" })
})

// Error handler (must be LAST)
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ message: "Something went wrong!", error: err.message })
})

// Local development: actually start listening
// (Vercel doesn't run this branch — it just calls the exported app)
if (require.main === module) {
  const PORT = process.env.PORT || 5000
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`)
      })
    })
    .catch((error) => {
      console.error("MongoDB connection error:", error)
    })
}

// Vercel serverless export — REQUIRED for deployment to work
module.exports = app
