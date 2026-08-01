import { MESSAGE } from "../shared/messages.js"
import {
  getSettings,
  setSettings,
  getHistory,
  setHistory,
  getHistoryMeta,
  setHistoryMeta,
} from "../shared/storage.js"
import { generateSalt, deriveKey, encryptEntries, decryptEntriesList, b64ToBuf } from "./history-crypto.js"

const MAX_HISTORY = 50
const keyCache = { salt: "", key: null }

async function handleMessage(message, sender, sendResponse) {
  try {
    switch (message.type) {
      case MESSAGE.SAVE_PASSWORD: {
        const settings = await getSettings()
        const history = await getHistory()
        const entry = message.entry
        const base = {
          id: `p-${Date.now().toString(36)}-${history.length}`,
          mode: entry.mode,
          bits: entry.bits,
          createdAt: Date.now(),
          password: entry.password,
        }
        let stored
        if (settings.encryptHistory) {
          if (!keyCache.key) {
            sendResponse({ ok: false, error: "Cifrado activo: abre Opciones para descifrar." })
            break
          }
          stored = (await encryptEntries([base], keyCache.key))[0]
        } else {
          stored = base
        }
        history.unshift(stored)
        const trimmed = history.slice(0, MAX_HISTORY)
        await setHistory(trimmed)
        sendResponse({ ok: true, history: trimmed })
        break
      }
      case MESSAGE.GET_HISTORY: {
        const meta = await getHistoryMeta()
        const history = await getHistory()
        if (meta.encrypted) {
          if (!message.passphrase) {
            sendResponse({ ok: false, error: "Cifrado activo: introduce la passphrase." })
            break
          }
          try {
            const key = await deriveKey(message.passphrase, b64ToBuf(meta.kdfSalt))
            keyCache.key = key
            keyCache.salt = meta.kdfSalt
            const entries = await decryptEntriesList(history, key)
            sendResponse({ ok: true, entries })
          } catch {
            sendResponse({ ok: false, error: "Passphrase incorrecta." })
          }
          break
        }
        sendResponse({ ok: true, entries: history })
        break
      }
      case MESSAGE.CLEAR_HISTORY: {
        let history = await getHistory()
        if (message.all) {
          history = []
        } else if (message.id) {
          history = history.filter((entry) => entry.id !== message.id)
        }
        await setHistory(history)
        sendResponse({ ok: true })
        break
      }
      case MESSAGE.GET_SETTINGS: {
        const settings = await getSettings()
        const meta = await getHistoryMeta()
        sendResponse({ ok: true, settings, historyMeta: meta })
        break
      }
      case MESSAGE.UPDATE_SETTINGS: {
        const current = await getSettings()
        const next = { ...current, ...message.settings }
        const meta = await getHistoryMeta()
        const history = await getHistory()
        if (next.encryptHistory && !current.encryptHistory) {
          if (!message.passphrase) {
            sendResponse({ ok: false, error: "Introduce una passphrase para cifrar." })
            break
          }
          const salt = generateSalt()
          const key = await deriveKey(message.passphrase, b64ToBuf(salt))
          keyCache.key = key
          keyCache.salt = salt
          await setHistory(await encryptEntries(history, key))
          await setHistoryMeta({ encrypted: true, kdfSalt: salt })
          await setSettings(next)
          sendResponse({ ok: true })
          break
        }
        if (!next.encryptHistory && current.encryptHistory) {
          if (!message.passphrase) {
            sendResponse({ ok: false, error: "Introduce la passphrase para descifrar." })
            break
          }
          try {
            const key = await deriveKey(message.passphrase, b64ToBuf(meta.kdfSalt))
            const entries = await decryptEntriesList(history, key)
            await setHistory(entries)
            await setHistoryMeta({ encrypted: false, kdfSalt: "" })
            keyCache.key = null
            keyCache.salt = ""
            await setSettings(next)
            sendResponse({ ok: true })
          } catch {
            sendResponse({ ok: false, error: "Passphrase incorrecta." })
          }
          break
        }
        await setSettings(next)
        sendResponse({ ok: true })
        break
      }
      default:
        sendResponse({ ok: false, error: `mensaje desconocido: ${message.type}` })
    }
  } catch (err) {
    sendResponse({ ok: false, error: err.message })
  }
  return true
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message, sender, sendResponse)
  return true
})

chrome.runtime.onInstalled.addListener(async () => {
  const settings = await getSettings()
  await setSettings(settings)
})

chrome.commands.onCommand.addListener(async (command) => {
  if (command === "abrir-generador") {
    await chrome.action.openPopup()
  }
})
