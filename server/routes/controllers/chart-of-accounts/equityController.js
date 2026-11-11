const Equity = require("../../models/chart-of-accounts/Equity")
const { checkDuplicateName, findSimilarNames } = require("../../helpers/duplicateNameCheck")

// Get all equity accounts
const getAllEquity = async (req, res) => {
  try {
    const equity = await Equity.find({ isActive: true }).sort({ code: 1 })
    res.json({
      success: true,
      count: equity.length,
      data: equity,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching equity accounts",
      error: error.message,
    })
  }
}

// Get single equity account by ID
const getEquityById = async (req, res) => {
  try {
    const equity = await Equity.findById(req.params.id)
    if (!equity) {
      return res.status(404).json({
        success: false,
        message: "Equity account not found",
      })
    }
    res.json({
      success: true,
      data: equity,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching equity account",
      error: error.message,
    })
  }
}


const createEquity = async (req, res) => {
  try {
    const { name, type, description } = req.body

    if (!name || !type) return res.status(400).json({ success: false, message: "Name and type are required" })

    const validTypes = ["Capital", "Drawings", "Retained Earnings", "EQUITY ACCOUNT"]
    if (!validTypes.includes(type)) return res.status(400).json({ success: false, message: `Invalid type` })

    // Step 1 — Exact duplicate
    const duplicate = await checkDuplicateName(Equity, name)
    if (duplicate) {
      return res.status(400).json({
        success: false,
        message: `"${name.trim()}" already exists. Try "${duplicate.suggestedName}" instead.`,
        suggestedName: duplicate.suggestedName,
        existingAsset: { code: duplicate.existingItem.code, name: duplicate.existingItem.name, type: duplicate.existingItem.type },
      })
    }

    // Step 2 — Similar check
    if (!req.body.forceCreate) {
      const allEquity = await Equity.find({ isActive: true })
      const similarItems = findSimilarNames(name, allEquity)
      if (similarItems.length > 0) {
        return res.status(400).json({
          success: false,
          message: "Similar accounts already exist. Please verify before creating.",
          isSimilarWarning: true,
          similarItems: similarItems.map((a) => ({ code: a.code, name: a.name, type: a.type })),
        })
      }
    }

    let attempts = 0, savedEquity = null
    while (attempts < 10 && !savedEquity) {
      try {
        const lastEquity = await Equity.findOne({ code: { $gte: "3000", $lt: "4000" } }).sort({ code: -1 })
        let nextCode = "3001"
        if (lastEquity) {
          const num = Number.parseInt(lastEquity.code)
          if (num < 3999) nextCode = (num + 1).toString()
          else return res.status(400).json({ success: false, message: "Maximum equity accounts reached" })
        }
        savedEquity = await new Equity({ code: nextCode, name: name.trim(), type, description }).save()
      } catch (err) {
        if (err.code === 11000) { attempts++; await new Promise(r => setTimeout(r, 100)) }
        else throw err
      }
    }
    res.status(201).json({ success: true, message: "Equity account created successfully", data: savedEquity })
  } catch (error) {
    res.status(400).json({ success: false, message: "Error creating equity account", error: error.message })
  }
}


// Update equity account
const updateEquity = async (req, res) => {
  try {
    const { code, name, type, description } = req.body

    if (type) {
      const validTypes = ["Capital", "Drawings", "Retained Earnings", "EQUITY ACCOUNT"]
      if (!validTypes.includes(type)) {
        return res.status(400).json({
          success: false,
          message: `Invalid type. Must be one of: ${validTypes.join(", ")}`,
        })
      }
    }

    // Check if new code conflicts with existing equity (excluding current equity)
    if (code) {
      const existingEquity = await Equity.findOne({
        code,
        _id: { $ne: req.params.id },
      })
      if (existingEquity) {
        return res.status(400).json({
          success: false,
          message: "Equity code already exists",
        })
      }
    }

    const equity = await Equity.findByIdAndUpdate(
      req.params.id,
      { code, name, type, description },
      { new: true, runValidators: true },
    )

    if (!equity) {
      return res.status(404).json({
        success: false,
        message: "Equity account not found",
      })
    }

    res.json({
      success: true,
      message: "Equity account updated successfully",
      data: equity,
    })
  } catch (error) {
    console.error("Error updating equity:", error)
    res.status(400).json({
      success: false,
      message: "Error updating equity account",
      error: error.message,
    })
  }
}

// Delete equity account (soft delete)
const deleteEquity = async (req, res) => {
  try {
    const equity = await Equity.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true })

    if (!equity) {
      return res.status(404).json({
        success: false,
        message: "Equity account not found",
      })
    }

    res.json({
      success: true,
      message: "Equity account deleted successfully",
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting equity account",
      error: error.message,
    })
  }
}

// Get next available equity code
const getNextEquityCode = async (req, res) => {
  try {
    const lastEquity = await Equity.findOne({
      code: { $gte: "3000", $lt: "4000" },
    }).sort({ code: -1 })
    let nextCode = "3001"

    if (lastEquity) {
      const lastCodeNum = Number.parseInt(lastEquity.code)
      if (lastCodeNum < 3999) {
        nextCode = (lastCodeNum + 1).toString()
      } else {
        return res.status(400).json({
          success: false,
          message: "Maximum equity accounts reached (3999)",
        })
      }
    }

    res.json({
      success: true,
      nextCode,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error generating next code",
      error: error.message,
    })
  }
}

module.exports = {
  getAllEquity,
  getEquityById,
  createEquity,
  updateEquity,
  deleteEquity,
  getNextEquityCode,
}