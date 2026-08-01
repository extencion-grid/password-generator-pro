const DEFAULTS = {
  settings: {
    mode: "classic",
    length: 16,
    useUpper: true,
    useLower: true,
    useNumbers: true,
    useSymbols: true,
    excludeAmbiguous: true,
    count: 5,
    autoClearSeconds: 30,
    passphrase: { words: 4, separator: "-", capitalize: true },
    encryptHistory: false,
  },
  history: [],
  historyMeta: { encrypted: false, kdfSalt: "" },
}

export async function get(key) {
  const res = await chrome.storage.local.get(key)
  return res[key] ?? DEFAULTS[key]
}

export async function set(key, value) {
  await chrome.storage.local.set({ [key]: value })
}

export async function getSettings() {
  return get("settings")
}

export async function setSettings(settings) {
  await set("settings", settings)
}

export async function getHistory() {
  return get("history")
}

export async function setHistory(history) {
  await set("history", history)
}

export async function getHistoryMeta() {
  return get("historyMeta")
}

export async function setHistoryMeta(meta) {
  await set("historyMeta", meta)
}
