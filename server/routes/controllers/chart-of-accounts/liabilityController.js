const Liability = require("../../models/chart-of-accounts/Liabilitys")
const { checkDuplicateName, findSimilarNames } = require("../../helpers/duplicateNameCheck")

// Get all liabilities
const getAllLiabilities = async (req, res) => {
  try {
    const liabilities = await Liability.find({ isActive: true }).sort({ code: 1 })
    res.json({
      success: true,
      count: liabilities.length,
      data: liabilities,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching liabilities",
      error: error.message,
    })
  }
}

// Get single liability by ID
const getLiabilityById = async (req, res) => {
  try {
    const liability = await Liability.findById(req.params.id)
    if (!liability) {
      return res.status(404).json({
        success: false,
        message: "Liability not found",
      })
    }
    res.json({
      success: true,
      data: liability,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching liability",
      error: error.message,
    })
  }
}
const createLiability = async (req, res) => {
  try {
    const { code, name, type, description } = req.body

    const existingCode = await Liability.findOne({ code })
    if (existingCode) return res.status(400).json({ success: false, message: "Liability code already exists" })

    // Step 1 — Exact duplicate
    const duplicate = await checkDuplicateName(Liability, name)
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
      const allLiabilities = await Liability.find({ isActive: true })
      const similarItems = findSimilarNames(name, allLiabilities)
      if (similarItems.length > 0) {
        return res.status(400).json({
          success: false,
          message: "Similar accounts already exist. Please verify before creating.",
          isSimilarWarning: true,
          similarItems: similarItems.map((a) => ({ code: a.code, name: a.name, type: a.type })),
        })
      }
    }

    const saved = await new Liability({ code, name: name.trim(), type, description }).save()
    res.status(201).json({ success: true, message: "Liability created successfully", data: saved })
  } catch (error) {
    res.status(400).json({ success: false, message: "Error creating liability", error: error.message })
  }
}

// Update liability
const updateLiability = async (req, res) => {
  try {
    const { code, name, type, description } = req.body

    // Check if new code conflicts with existing liability (excluding current liability)
    if (code) {
      const existingLiability = await Liability.findOne({
        code,
        _id: { $ne: req.params.id },
      })
      if (existingLiability) {
        return res.status(400).json({
          success: false,
          message: "Liability code already exists",
        })
      }
    }

    const liability = await Liability.findByIdAndUpdate(
      req.params.id,
      { code, name, type, description },
      { new: true, runValidators: true },
    )

    if (!liability) {
      return res.status(404).json({
        success: false,
        message: "Liability not found",
      })
    }

    res.json({
      success: true,
      message: "Liability updated successfully",
      data: liability,
    })
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Error updating liability",
      error: error.message,
    })
  }
}

// Delete liability (soft delete)
const deleteLiability = async (req, res) => {
  try {
    const liability = await Liability.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true })

    if (!liability) {
      return res.status(404).json({
        success: false,
        message: "Liability not found",
      })
    }

    res.json({
      success: true,
      message: "Liability deleted successfully",
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error deleting liability",
      error: error.message,
    })
  }
}

// Get next available liability code
const getNextLiabilityCode = async (req, res) => {
  try {
    const lastLiability = await Liability.findOne({
      code: { $gte: "2000", $lt: "3000" },
    }).sort({ code: -1 })
    let nextCode = "2001"

    if (lastLiability) {
      const lastCodeNum = Number.parseInt(lastLiability.code)
      if (lastCodeNum < 2999) {
        nextCode = (lastCodeNum + 1).toString()
      } else {
        return res.status(400).json({
          success: false,
          message: "Maximum liability accounts reached (2999)",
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
  getAllLiabilities,
  getLiabilityById,
  createLiability,
  updateLiability,
  deleteLiability,
  getNextLiabilityCode,
}
