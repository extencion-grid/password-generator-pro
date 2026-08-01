const SEQUENCES = ["abcdefghijklmnopqrstuvwxyz", "0123456789", "qwertyuiop", "asdfghjkl", "zxcvbnm"]
const COMMON = [
  "password",
  "123456",
  "12345678",
  "123456789",
  "12345",
  "qwerty",
  "abc123",
  "admin",
  "letmein",
  "iloveyou",
  "111111",
  "000000",
  "welcome",
  "monkey",
  "dragon",
]

function effectivePoolSize(password) {
  const upper = /[A-Z]/.test(password) ? 26 : 0
  const lower = /[a-z]/.test(password) ? 26 : 0
  const digits = /[0-9]/.test(password) ? 10 : 0
  const symbols = /[^A-Za-z0-9]/.test(password) ? 33 : 0
  return upper + lower + digits + symbols
}

export function entropyBits(password) {
  const size = effectivePoolSize(password)
  if (!size) return 0
  return password.length * Math.log2(size)
}

export function passphraseBits(words, dictSize) {
  const size = Math.max(dictSize, 2)
  return Math.max(words, 1) * Math.log2(size)
}

function repeatedConsecutive(password) {
  let repeats = 0
  for (let i = 0; i < password.length - 1; i++) {
    if (password[i] === password[i + 1]) repeats++
  }
  return repeats > 1 ? repeats * 2 : 0
}

function sequentialPatterns(password) {
  const lower = password.toLowerCase()
  let penalty = 0
  for (const sequence of SEQUENCES) {
    for (let i = 0; i < sequence.length - 2; i++) {
      const chunk = sequence.slice(i, i + 3)
      if (lower.includes(chunk)) penalty += 5
      const reversed = chunk.split("").reverse().join("")
      if (lower.includes(reversed)) penalty += 5
    }
  }
  return penalty
}

function commonPatterns(password) {
  const lower = password.toLowerCase()
  let penalty = 0
  for (const common of COMMON) {
    if (lower.includes(common)) penalty += 10
  }
  return penalty
}

function labelAndLevel(bits) {
  if (bits < 50) return { label: "débil", level: 0 }
  if (bits < 70) return { label: "aceptable", level: 1 }
  if (bits < 100) return { label: "fuerte", level: 2 }
  return { label: "muy fuerte", level: 3 }
}

function suggestionFor(bits) {
  if (bits < 40) return "Demasiado débil. Genera una contraseña nueva."
  if (bits < 50) return "Riesgo alto: usa una contraseña más larga o más conjuntos de caracteres."
  if (bits < 70) return "Fortaleza aceptable para uso general."
  return "Fortaleza sólida."
}

export function strengthScore(password, options = {}) {
  let bits = entropyBits(password)
  if (options.mode === "passphrase") {
    const words = password.split(/[^A-Za-z0-9]/).filter(Boolean).length || 1
    bits = passphraseBits(words, options.dictSize)
  }
  const adjusted = bits - repeatedConsecutive(password) - sequentialPatterns(password) - commonPatterns(password)
  const safe = Math.max(0, adjusted)
  const { label, level } = labelAndLevel(safe)
  return { bits: Math.round(safe * 10) / 10, label, level, suggestion: suggestionFor(safe) }
}
