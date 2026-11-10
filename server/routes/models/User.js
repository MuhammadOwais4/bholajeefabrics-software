// ⚠️ Ye model authController ke istemaal se dobara banaya gaya hai (username, email, password, role).
// Agar aapke original User model mein aur fields hain, to unhe wapas daalein.
const mongoose = require("mongoose")

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true }, // bcrypt hash
    role: { type: String, enum: ["user", "admin", "developer"], default: "user" },
  },
  { timestamps: true }
)

module.exports = mongoose.models.User || mongoose.model("User", userSchema)
