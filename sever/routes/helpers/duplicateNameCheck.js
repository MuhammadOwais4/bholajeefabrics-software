const checkDuplicateName = async (Model, name, excludeId = null, activeOnly = true) => {
  const escapedName = name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  
  const query = {
    name: { $regex: `^${escapedName}$`, $options: "i" }, // exact match, any case
  }
  if (activeOnly) query.isActive = true
  if (excludeId) query._id = { $ne: excludeId }

  const existingName = await Model.findOne(query)

  if (!existingName) return null // no duplicate

  // Find all similar names: "Owais", "Owais 1", "Owais 2", etc.
  const similarQuery = {
    name: { $regex: `^${escapedName}(\\s+\\d+)?$`, $options: "i" },
  }
  if (activeOnly) similarQuery.isActive = true

  const similarItems = await Model.find(similarQuery)

  const usedNumbers = similarItems.map((a) => {
    const match = a.name.match(/\s+(\d+)$/)
    return match ? parseInt(match[1]) : 0
  })

  let nextNum = 1
  while (usedNumbers.includes(nextNum)) nextNum++

  return {
    existingItem: existingName,
    suggestedName: `${name.trim()} ${nextNum}`,
  }
}

module.exports = { checkDuplicateName }