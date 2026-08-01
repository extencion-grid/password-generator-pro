import { randomInt, shuffle } from "./rng.js"

export const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
export const LOWER = "abcdefghijklmnopqrstuvwxyz"
export const NUMBERS = "0123456789"
export const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?/"

const AMBIGUOUS = new Set(["i", "l", "1", "O", "0"])
const CONSONANTS = "bcdfghjklmnprstvwz"
const VOWELS = "aeiou"

export function buildPool(cfg) {
  let pool = ""
  if (cfg.useUpper) pool += UPPER
  if (cfg.useLower) pool += LOWER
  if (cfg.useNumbers) pool += NUMBERS
  if (cfg.useSymbols) pool += SYMBOLS
  if (cfg.excludeAmbiguous) pool = [...pool].filter((ch) => !AMBIGUOUS.has(ch)).join("")
  return pool
}

function cleanSets(cfg) {
  const filter = (set) => (cfg.excludeAmbiguous ? [...set].filter((ch) => !AMBIGUOUS.has(ch)) : [...set])
  const sets = []
  if (cfg.useUpper) sets.push(filter(UPPER))
  if (cfg.useLower) sets.push(filter(LOWER))
  if (cfg.useNumbers) sets.push(filter(NUMBERS))
  if (cfg.useSymbols) sets.push(filter(SYMBOLS))
  return sets.filter((set) => set.length > 0)
}

export function generateClassic(cfg) {
  const pool = buildPool(cfg)
  if (!pool) throw new Error("Activa al menos un conjunto de caracteres.")
  if (cfg.length > pool.length) throw new Error("La longitud supera el conjunto de caracteres disponible.")
  const sets = cleanSets(cfg)
  const chars = sets.map((set) => set[randomInt(set.length)])
  while (chars.length < cfg.length) {
    chars.push(pool[randomInt(pool.length)])
  }
  return shuffle(chars).join("")
}

export function generatePin(length) {
  const chars = []
  for (let i = 0; i < length; i++) {
    chars.push(NUMBERS[randomInt(NUMBERS.length)])
  }
  return chars.join("")
}

export function generatePassphrase(cfg, dictionary) {
  if (!dictionary.length) throw new Error("Diccionario vacío.")
  const count = Math.min(Math.max(cfg.words || 4, 3), 8)
  const separator = cfg.separator || "-"
  const words = pickDistinct(dictionary, count)
  return words
    .map((word) => (cfg.capitalize ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(separator)
}

function pickDistinct(dictionary, count) {
  const out = []
  const used = new Set()
  let guard = 0
  while (out.length < count && guard < 10000) {
    guard++
    const word = dictionary[randomInt(dictionary.length)]
    if (used.has(word)) continue
    used.add(word)
    out.push(word)
  }
  return out
}

export function generatePronounceable(length) {
  const chars = []
  for (let i = 0; i < length; i++) {
    const source = i % 2 === 0 ? CONSONANTS : VOWELS
    chars.push(source[randomInt(source.length)])
  }
  return chars.join("")
}

export function generateOne(settings, dictionary) {
  switch (settings.mode) {
    case "passphrase":
      return generatePassphrase(settings.passphrase, dictionary)
    case "pronounceable":
      return generatePronounceable(settings.length)
    case "pin":
      return generatePin(settings.length)
    default:
      return generateClassic(settings)
  }
}

export function generatePasswords(settings, dictionary) {
  const count = Math.min(Math.max(settings.count || 1, 1), 10)
  const out = []
  for (let i = 0; i < count; i++) {
    out.push(generateOne(settings, dictionary))
  }
  return out
}
