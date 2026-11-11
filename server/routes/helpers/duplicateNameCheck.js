// ⚠️ findSimilarNames pehle kisi bhi file mein define/export nahi tha, is liye Add par "Error creating ..." aata tha.
// Ab ye helper yahin hai aur sab chart-of-accounts controllers isko import karte hain.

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

// Normalize: lowercase, sirf letters/numbers, extra spaces hatao
const normalize = (str = "") => str.toLowerCase().replace(/[^a-z0-9]/g, "")

// Levenshtein distance (chhote strings ke liye kaafi)
const levenshtein = (a, b) => {
  const m = a.length
  const n = b.length
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)])
  for (let j = 1; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
    }
  }
  return dp[m][n]
}

// Ye items return karta hai jo naam mein kaafi milte jultay hon (bahut chhote naam par false alarm na ho)
// items: Mongoose documents ya plain objects, jinke "name" field ho
const findSimilarNames = (name, items = []) => {
  const target = normalize(name)
  if (target.length < 3) return items.filter((i) => normalize(i.name) === target) // 1-2 letter naam: sirf exact

  return items.filter((item) => {
    const other = normalize(item.name)
    if (!other) return false
    if (other === target) return true
    if (other.length >= 3 && (other.includes(target) || target.includes(other))) return true
    const maxDiff = Math.max(1, Math.floor(Math.max(target.length, other.length) / 5))
    return levenshtein(target, other) <= maxDiff
  })
}

module.exports = { checkDuplicateName, findSimilarNames }
