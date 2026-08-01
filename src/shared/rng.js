export function randomInt(maxExclusive) {
  const limit = Math.floor(maxExclusive)
  if (limit <= 0) throw new Error("límite inválido")
  if (limit > 0xffffffff) throw new Error("límite demasiado grande")
  const bytes = new Uint32Array(1)
  const maxValid = Math.floor(0x100000000 / limit) * limit
  do {
    crypto.getRandomValues(bytes)
  } while (bytes[0] >= maxValid)
  return bytes[0] % limit
}

export function pick(arr) {
  if (!arr.length) throw new Error("lista vacía")
  return arr[randomInt(arr.length)]
}

export function shuffle(arr) {
  const out = arr.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    const tmp = out[i]
    out[i] = out[j]
    out[j] = tmp
  }
  return out
}
