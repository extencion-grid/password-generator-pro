import { MESSAGE } from "../shared/messages.js"

const els = {
  encryptEnabled: document.getElementById("encrypt-enabled"),
  encryptPassphrase: document.getElementById("encrypt-passphrase"),
  btnApplyEncrypt: document.getElementById("btn-apply-encrypt"),
  cryptoStatus: document.getElementById("crypto-status"),
  historyPassphrase: document.getElementById("history-passphrase"),
  btnLoadHistory: document.getElementById("btn-load-history"),
  btnClearHistory: document.getElementById("btn-clear-history"),
  historyBody: document.getElementById("history-body"),
  status: document.getElementById("status"),
}

let passphrase = ""

async function send(type, payload = {}) {
  return chrome.runtime.sendMessage({ type, ...payload })
}

function showStatus(message) {
  els.status.textContent = message
  setTimeout(() => {
    els.status.textContent = ""
  }, 3000)
}

async function loadHistory() {
  const res = await send(MESSAGE.GET_HISTORY, { passphrase })
  if (!res.ok) {
    renderHistory([])
    showStatus(res.error || "No se pudo leer el historial")
    return
  }
  renderHistory(res.entries)
}

function renderHistory(entries) {
  els.historyBody.innerHTML = ""
  if (!entries.length) {
    const empty = document.createElement("p")
    empty.className = "empty"
    empty.textContent = "Sin contraseñas guardadas"
    els.historyBody.appendChild(empty)
    return
  }
  for (const entry of entries) {
    const row = document.createElement("div")
    row.className = "hist-row"

    const password = document.createElement("code")
    password.className = "hist-pw"
    password.textContent = entry.password
    row.appendChild(password)

    const meta = document.createElement("span")
    meta.className = "hist-meta"
    meta.textContent = `${entry.mode} · ${Math.round(entry.bits)} bits · ${new Date(entry.createdAt).toLocaleString()}`
    row.appendChild(meta)

    const del = document.createElement("button")
    del.className = "btn small danger"
    del.textContent = "Borrar"
    del.addEventListener("click", async () => {
      await send(MESSAGE.CLEAR_HISTORY, { all: false, id: entry.id })
      loadHistory()
    })
    row.appendChild(del)

    els.historyBody.appendChild(row)
  }
}

async function init() {
  const res = await send(MESSAGE.GET_SETTINGS)
  if (!res.ok) return
  els.encryptEnabled.checked = res.settings.encryptHistory

  els.btnApplyEncrypt.addEventListener("click", async () => {
    const typed = els.encryptPassphrase.value
    const active = els.encryptEnabled.checked
    if (active && !typed) {
      showStatus("Introduce una passphrase para cifrar")
      return
    }
    const result = await send(MESSAGE.UPDATE_SETTINGS, {
      settings: { encryptHistory: active },
      passphrase: typed || passphrase,
    })
    if (result.ok) {
      passphrase = typed || passphrase
      els.encryptPassphrase.value = ""
      showStatus(active ? "Cifrado activado" : "Cifrado desactivado")
    } else {
      showStatus(result.error || "Error al aplicar el cifrado")
    }
  })

  els.btnLoadHistory.addEventListener("click", () => {
    passphrase = els.historyPassphrase.value
    loadHistory()
  })
  els.historyPassphrase.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      passphrase = els.historyPassphrase.value
      loadHistory()
    }
  })

  els.btnClearHistory.addEventListener("click", async () => {
    if (!window.confirm("¿Borrar todo el historial? Esta acción no se puede deshacer.")) return
    await send(MESSAGE.CLEAR_HISTORY, { all: true })
    loadHistory()
  })

  loadHistory()
}

init()
