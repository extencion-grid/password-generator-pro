# ARCHITECTURE — Password Generator Pro

> Categoría: Seguridad | Complejidad: Baja | Versión: 1.0.0

## 1. Visión general

Arquitectura MV3 centrada en el **Popup**: la generación y la evaluación de fortaleza son funciones puras y síncronas de `shared/` que se ejecutan localmente (offline, sin mensajes). El **Service Worker es mínimo**: gestiona el atajo `Ctrl+Shift+G` (abre el popup) y es el único dueño del historial (escrituras centralizadas y cifrado opcional). La página de **Options** muestra el historial y los ajustes de cifrado. No hay content script ni peticiones de red.

## 2. Diagrama de componentes (code graph)

```
┌─────────────────────────────┐        ┌─────────────────────────────┐
│           POPUP               │        │          OPTIONS            │
│  modos + opciones + lista     │        │  historial (últimas 50),    │
│  + fortaleza + copiar         │        │  borrar/limpiar,            │
│  (generación y evaluación     │        │  cifrado opcional           │
│   locales, síncronas)         │        │                             │
└───────▲─────────────┬─────────┘        └─────────────▲───────────────┘
        │ (lógica local,            sendMessage         │
        │  sin mensaje)              SAVE_PASSWORD /    │
        │ GENERATE / EVALUATE_       GET_HISTORY /      │
        │ STRENGTH: locales          CLEAR_HISTORY      │
┌───────┴─────────────┴─────────────────────────────────┴──────────────┐
│                 SERVICE WORKER (background.js)  [mínimo]              │
│   ┌───────────────────┐   ┌───────────────────────────────────────┐  │
│   │ commandsHandler   │   │ historyStore (máx 50 FIFO, cifrado    │  │
│   │ Ctrl+Shift+G →    │   │ opcional AES-GCM con SubtleCrypto)    │  │
│   │ action.openPopup  │   └───────────────────────────────────────┘  │
│   └───────────────────┘                                             │
└─────────────────────────────────┬───────────────────────────────────┘
                                  │ chrome.storage.local
                          (settings + history)
```

**Comunicación:**
- Popup ↔ SW: `chrome.runtime.sendMessage` solo para historial (`SAVE_PASSWORD`, `GET_HISTORY`, `CLEAR_HISTORY`).
- Popup interno: `GENERATE` y `EVALUATE_STRENGTH` se ejecutan localmente (funciones puras); las filas del contrato quedan reservadas para un futuro offload.
- SW interno: `chrome.commands.onCommand` para abrir el popup.

## 3. Estructura de archivos planeada

```text
password-generator-pro/
├── manifest.json              # MV3, storage, clipboardWrite, commands
├── src/
│   ├── background/
│   │   ├── background.js      # commandsHandler + historyStore
│   │   └── history-crypto.js  # cifrado opcional AES-GCM (SubtleCrypto)
│   ├── popup/
│   │   ├── popup.html
│   │   ├── popup.css
│   │   └── popup.js           # generación local + copiar + auto-clear
│   ├── options/
│   │   ├── options.html       # historial + cifrado opcional
│   │   ├── options.css
│   │   └── options.js
│   └── shared/
│       ├── messages.js        # constantes de tipos de mensaje
│       ├── storage.js         # acceso tipado a chrome.storage
│       ├── rng.js             # getRandomValues (rejection sampling) + shuffle
│       ├── generators.js      # clásico, passphrase, pronunciable, pin
│       ├── strength.js        # entropía + penalizaciones + etiqueta
│       └── dictionary.js      # ≥ 1000 palabras ES/EN embebidas
├── docs/
│   ├── IDEA.md
│   ├── SPEC.md
│   ├── ARCHITECTURE.md
│   └── TASKS.md
└── icons/
    ├── icon16.png / icon32.png / icon48.png / icon128.png
```

## 4. Flujo de datos

1. **Abrir el popup:** popup lee `settings` (storage) → genera la lista inicial con `generators` → evalúa cada contraseña con `strength` → pinta lista + barra de fortaleza de la recomendada.
2. **Cambiar opciones/regenerar:** el popup regenera localmente y re-evalúa; no hay mensajes de red ni al SW.
3. **Copiar:** `navigator.clipboard.writeText` en el popup (gesto de usuario) → envía `SAVE_PASSWORD` al SW → SW persiste en historial (FIFO 50, cifrado si está activo) → popup programa el auto-clear con `setTimeout(autoClearSeconds)`.
4. **Auto-clear:** al vencer el temporizador el popup sobrescribe el portapapeles con `''` (mientras siga abierto; si se cierra antes, el borrado puede no ejecutarse — limitación documentada).
5. **Evaluar existente:** el usuario pega una contraseña → `strength.js` devuelve bits + etiqueta + sugerencias al instante (local).
6. **Atajo:** `Ctrl+Shift+G` → `commands.onCommand` en el SW → `chrome.action.openPopup()`.
7. **Opciones:** `GET_HISTORY` → SW descifra (si aplica) y devuelve → tabla con borrar entrada / limpiar todo (`CLEAR_HISTORY`); activar cifrado re-cifra el historial almacenado.

## 5. Esquema de almacenamiento

| Clave | Tipo | Ejemplo |
|-------|------|---------|
| `settings` | `{mode:'classic'\|'passphrase'\|'pronounceable'\|'pin', length:number, useUpper:boolean, useLower:boolean, useNumbers:boolean, useSymbols:boolean, excludeAmbiguous:boolean, count:number, autoClearSeconds:number, passphrase:{words:number, separator:string, capitalize:boolean}, encryptHistory:boolean}` | `{mode:'classic', length:16, useUpper:true, useLower:true, useNumbers:true, useSymbols:true, excludeAmbiguous:true, count:5, autoClearSeconds:30, passphrase:{words:4, separator:'-', capitalize:true}, encryptHistory:false}` |
| `history` | `Array<{id:string, password:string, mode:string, bits:number, createdAt:number}>` | `[{id:'p1', password:'Kx9#dE2@Qm', mode:'classic', bits:92, createdAt:1690000000}]` |
| `historyMeta` | `{encrypted:boolean, kdfSalt?:string, iv?:string}` | `{encrypted:true, kdfSalt:'a1b2…', iv:'c3d4…'}` |

Sin cifrado, `history` se guarda en claro (aviso en la UI). Con cifrado, `password` se almacena como `{ciphertext, iv}` y la passphrase de cifrado **no se persiste**.

## 6. Permisos (Manifest V3)

| Permiso | Justificación |
|---------|---------------|
| `storage` | settings + historial local |
| `clipboardWrite` | copiar contraseñas y auto-clear del portapapeles |
| `commands` | atajo `Ctrl+Shift+G` para abrir el generador |

**Nota:** sin `host_permissions` ni peticiones de red; la extensión funciona offline.

## 7. Contrato de mensajes

| Tipo | De → Hacia | Payload | Respuesta |
|------|-----------|---------|-----------|
| `GENERATE` | popup → SW | `{mode, length, options}` | `{passwords: string[]}` — v1: ejecutado localmente en el popup; fila reservada para offload |
| `EVALUATE_STRENGTH` | popup → SW | `{password}` | `{bits, label, suggestion}` — v1: local |
| `SAVE_PASSWORD` | popup → SW | `{entry:{password, mode, bits}}` | `{ok, history}` |
| `GET_HISTORY` | options → SW | — | `{entries}` |
| `CLEAR_HISTORY` | options → SW | `{all:boolean, id?}` | `{ok}` |

Además, el SW gestiona `chrome.commands.onCommand` (sin mensaje) para `Ctrl+Shift+G` → `chrome.action.openPopup()`.

## 8. Algoritmos clave

- **`randomInt(maxExclusive)`:** `Uint32Array` de `crypto.getRandomValues` con rejection sampling para eliminar el sesgo de módulo. `Math.random` prohibido por linter.
- **`shuffle(arr)`:** Fisher–Yates sobre el array usando `randomInt`.
- **`generateClassic(cfg)`:** pool = unión de conjuntos activos menos caracteres ambiguos; garantiza ≥ 1 carácter por conjunto activo (llenado + Fisher–Yates).
- **`generatePassphrase(cfg)`:** muestra N palabras distintas del diccionario con `randomInt`, une con el separador y aplica capitalización opcional.
- **`generatePronounceable(cfg)` / `generatePin(cfg)`:** sílabas consonante-vocal / dígitos únicamente.
- **`entropyBits(password)`:** `tamañoPool` = unión de clases de caracteres presentes; `bits = longitud * log2(tamañoPool)`. Para passphrase: `Σ log2(tamañoDiccionario)` por palabra.
- **`strengthScore(password)`:** entropía base menos penalizaciones (caracteres repetidos consecutivos, secuencias `abc/123`, patrones comunes); umbrales: `< 50` débil, `50–70` aceptable, `70–100` fuerte, `≥ 100` muy fuerte.
- **`autoClear(seconds)`:** `setTimeout` → `navigator.clipboard.writeText('')`.
- **`history-crypto`:** `AES-GCM` con clave derivada de la passphrase del usuario vía PBKDF2 (`SubtleCrypto`); `historyMeta` guarda salt e IV; cifrado/descifrado asíncrono en el SW.

## 9. Componentes UI y estados

| Componente | Estados |
|-----------|---------|
| Selector de modo | `clásico` / `passphrase` / `pronunciable` / `PIN` |
| Slider de longitud | `4–64` |
| Barra de fortaleza | `débil` (rojo) / `aceptable` (naranja) / `fuerte` (verde) / `muy fuerte` (azul) |
| Lista de contraseñas | `vacía` / `generando` / `n items + recomendada marcada` |
| Botón copiar | `listo` / `copiado (check)` / `limpiando…` |
| Historial (Options) | `vacío` / `tabla` / `confirmando borrado` |

## 10. Decisiones de diseño y riesgos

- **Generación local en el popup:** las funciones son puras y síncronas; evita latencia de mensajes y mantiene el SW mínimo (solo historial + commands). **Riesgo:** si en el futuro se hace generación por lotes pesada, se migra al offload con el contrato reservado (`GENERATE`/`EVALUATE_STRENGTH`).
- **`Math.random` prohibido:** regla de linter obligatoria; la seguridad criptográfica depende de `crypto.getRandomValues` en todos los caminos.
- **Auto-clear con popup abierto:** el portapapeles solo puede sobrescribirse desde un documento con foco. Si el popup se cierra antes de los 30 s, el borrado no se garantiza → documentado en SPEC y mitigado con un aviso y la opción de "cerrar popup tras copiar" desactivada por defecto.
- **Cifrado opcional del historial:** proteger el historial en reposo es deseable, pero una passphrase no persistida hace el historial irrecuperable si se olvida. v1 lo ofrece desactivado por defecto, con aviso explícito.
- **Entropía heurística ≠ seguridad real:** los bits estimados no cubren contraseñas ya comprometidas ni futuros ataques; se comunica como estimación.
- **Diccionario embebido:** añade ~50 KB al paquete pero garantiza el modo offline sin dependencias externas.
