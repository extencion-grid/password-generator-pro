import { MESSAGE } from "../shared/messages.js"
import { getSettings, setSettings } from "../shared/storage.js"
import { generatePasswords } from "../shared/generators.js"
import { strengthScore } from "../shared/strength.js"
import { DICTIONARY } from "../shared/dictionary.js"

const LEVEL_CLASSES = ["weak", "acceptable", "strong", "very-strong"]

const els = {
  modo: document.getElementById("modo"),
  length: document.getElementById("length"),
  lengthValue: document.getElementById("length-value"),
  useUpper: document.getElementById("use-upper"),
  useLower: document.getElementById("use-lower"),
  useNumbers: document.getElementById("use-numbers"),
  useSymbols: document.getElementById("use-symbols"),
  excludeAmbiguous: document.getElementById("exclude-ambiguous"),
  classicOpts: document.getElementById("classic-opts"),
  passphraseOpts: document.getElementById("passphrase-opts"),
  passphraseWords: document.getElementById("passphrase-words"),
  passphraseSeparator: document.getElementById("passphrase-separator"),
  passphraseCapitalize: document.getElementById("passphrase-capitalize"),
  count: document.getElementById("count"),
  passwordItems: document.getElementById("password-items"),
  btnRegenerar: document.getElementById("btn-regenerar"),
  btnCopiarMejor: document.getElementById("btn-copiar-mejor"),
  copiedMsg: document.getElementById("copied-msg"),
  evaluateInput: document.getElementById("evaluate-input"),
  evaluateResult: document.getElementById("evaluate-result"),
  btnOptions: document.getElementById("btn-options"),
  error: document.getElementById("error"),
}

let settings = null
let bestPassword = ""
let clearTimer = null

async function send(type, payload = {}) {
  return chrome.runtime.sendMessage({ type, ...payload })
}

function collectSettings() {
  return {
    ...settings,
    mode: els.modo.value,
    length: parseInt(els.length.value, 10),
    useUpper: els.useUpper.checked,
    useLower: els.useLower.checked,
    useNumbers: els.useNumbers.checked,
    useSymbols: els.useSymbols.checked,
    excludeAmbiguous: els.excludeAmbiguous.checked,
    count: Math.min(Math.max(parseInt(els.count.value, 10) || 1, 1), 10),
    passphrase: {
      ...settings.passphrase,
      words: Math.min(Math.max(parseInt(els.passphraseWords.value, 10) || 4, 3), 8),
      separator: els.passphraseSeparator.value || "-",
      capitalize: els.passphraseCapitalize.checked,
    },
  }
}

function fillForm() {
  els.modo.value = settings.mode
  els.length.value = String(settings.length)
  els.lengthValue.textContent = String(settings.length)
  els.useUpper.checked = settings.useUpper
  els.useLower.checked = settings.useLower
  els.useNumbers.checked = settings.useNumbers
  els.useSymbols.checked = settings.useSymbols
  els.excludeAmbiguous.checked = settings.excludeAmbiguous
  els.count.value = String(settings.count)
  els.passphraseWords.value = String(settings.passphrase.words)
  els.passphraseSeparator.value = settings.passphrase.separator
  els.passphraseCapitalize.checked = settings.passphrase.capitalize
  syncModeUI()
}

function syncModeUI() {
  const mode = els.modo.value
  els.classicOpts.hidden = mode !== "classic"
  els.passphraseOpts.hidden = mode !== "passphrase"
}

function evaluate(password) {
  const options = settings.mode === "passphrase" ? { mode: "passphrase", dictSize: DICTIONARY.length } : {}
  return strengthScore(password, options)
}

function renderList(passwords) {
  els.passwordItems.innerHTML = ""
  let best = null
  let bestBits = -1
  const rows = passwords.map((password) => {
    const result = evaluate(password)
    if (result.bits > bestBits) {
      bestBits = result.bits
      best = password
    }
    return { password, result }
  })
  bestPassword = best || ""

  for (const { password, result } of rows) {
    const row = document.createElement("div")
    row.className = "pw-row" + (password === bestPassword ? " recommended" : "")

    const text = document.createElement("code")
    text.className = "pw-text"
    text.title = password
    text.textContent = password
    row.appendChild(text)

    const meta = document.createElement("span")
    meta.className = `strength ${LEVEL_CLASSES[result.level]}`
    meta.textContent = `${Math.round(result.bits)} bits · ${result.label}`
    row.appendChild(meta)

    const btn = document.createElement("button")
    btn.className = "copy"
    btn.textContent = "Copiar"
    btn.addEventListener("click", () => copyPassword(password))
    row.appendChild(btn)

    els.passwordItems.appendChild(row)
  }
}

function regenerate() {
  settings = collectSettings()
  els.error.hidden = true
  try {
    const passwords = generatePasswords(settings, DICTIONARY)
    renderList(passwords)
  } catch (err) {
    showError(err.message)
    els.passwordItems.innerHTML = ""
  }
}

function showError(message) {
  els.error.textContent = message
  els.error.hidden = false
}

function showCopied() {
  els.copiedMsg.hidden = false
  setTimeout(() => {
    els.copiedMsg.hidden = true
  }, 1500)
}

function scheduleAutoClear() {
  if (clearTimer) clearTimeout(clearTimer)
  const seconds = Math.min(Math.max(settings.autoClearSeconds || 30, 10), 120)
  clearTimer = setTimeout(async () => {
    try {
      await navigator.clipboard.writeText("")
    } catch {
      // el borrado puede fallar si el popup perdió el foco
    }
  }, seconds * 1000)
}

async function copyPassword(password) {
  try {
    await navigator.clipboard.writeText(password)
    showCopied()
    scheduleAutoClear()
    const result = evaluate(password)
    const res = await send(MESSAGE.SAVE_PASSWORD, {
      entry: { password, mode: settings.mode, bits: result.bits },
    })
    if (!res.ok) showError(res.error || "No se pudo guardar en el historial")
  } catch (err) {
    showError(err.message || "Error al copiar")
  }
}

function renderEvaluate(result) {
  els.evaluateResult.innerHTML = ""
  const span = document.createElement("span")
  span.className = `strength ${LEVEL_CLASSES[result.level]}`
  span.textContent = `${Math.round(result.bits)} bits · ${result.label}`
  els.evaluateResult.appendChild(span)
  if (result.suggestion) {
    const suggestion = document.createElement("p")
    suggestion.className = "suggestion"
    suggestion.textContent = result.suggestion
    els.evaluateResult.appendChild(suggestion)
  }
}

function onChanged() {
  syncModeUI()
  els.lengthValue.textContent = els.length.value
  settings = collectSettings()
  setSettings(settings).catch(() => {})
  regenerate()
}

async function init() {
  settings = await getSettings()
  fillForm()

  const changeEls = [
    els.modo,
    els.length,
    els.useUpper,
    els.useLower,
    els.useNumbers,
    els.useSymbols,
    els.excludeAmbiguous,
    els.count,
    els.passphraseWords,
    els.passphraseSeparator,
    els.passphraseCapitalize,
  ]
  for (const el of changeEls) {
    el.addEventListener("input", onChanged)
    el.addEventListener("change", onChanged)
  }

  els.btnRegenerar.addEventListener("click", regenerate)
  els.btnCopiarMejor.addEventListener("click", () => {
    if (bestPassword) copyPassword(bestPassword)
  })
  els.evaluateInput.addEventListener("input", () => {
    const value = els.evaluateInput.value
    if (!value) {
      els.evaluateResult.innerHTML = ""
      return
    }
    renderEvaluate(strengthScore(value))
  })
  els.btnOptions.addEventListener("click", (e) => {
    e.preventDefault()
    chrome.runtime.openOptionsPage()
  })

  regenerate()
}

init()
