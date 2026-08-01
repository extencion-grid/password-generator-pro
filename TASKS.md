# TASKS — Password Generator Pro

> Versión: 1.0.0 | Esfuerzo estimado total: M

## Fases de implementación

### Fase 0 — Setup
Scaffold del proyecto: `manifest.json` (MV3), estructura `src/`, iconos, linter base con regla anti `Math.random`, script de empaquetado.

### Fase 1 — Core (MVP)
RNG criptográfico, generación clásica y PIN, evaluación de fortaleza, popup con opciones y copiado con auto-clear. Define el valor principal.

### Fase 2 — Feature set completo
Passphrase (diccionario), pronunciable, generación múltiple, evaluar existente, página de Opciones con historial y cifrado opcional.

### Fase 3 — Pulido
Edge cases (pools vacíos, longitudes límite), accesibilidad, pruebas manuales de los modos.

### Fase 4 — Publicación
Build final, empaquetado `.zip`, revisión de permisos y texto de la tienda.

## Detalle de tareas

### Fase 0 — Setup

**F0-T1 — Scaffold del proyecto** — Esfuerzo: S
- Descripción: crear `manifest.json` (MV3 con `storage`, `clipboardWrite`, `commands`), estructura de carpetas, iconos placeholder, `.gitignore`.
- Dependencias: —
- Criterios de aceptación:
  - [ ] `chrome://extensions` carga la extensión sin errores; el popup se abre.
  - [ ] El atajo `Ctrl+Shift+G` está declarado en `commands`.

**F0-T2 — Linter + scripts** — Esfuerzo: S
- Descripción: ESLint base con regla que **prohíbe `Math.random`** en `src/`, `npm run lint` y `npm run build`.
- Dependencias: F0-T1
- Criterios de aceptación:
  - [ ] `npm run lint` pasa sin errores.
  - [ ] Introducir `Math.random` hace fallar el lint.

### Fase 1 — Core

**F1-T1 — `shared/messages.js` + `shared/storage.js`** — Esfuerzo: S
- Descripción: constantes de mensajes y acceso tipado a `settings`, `history`, `historyMeta` con defaults.
- Dependencias: F0-T1
- Criterios de aceptación:
  - [ ] Lectura/escritura correcta con valores por defecto.

**F1-T2 — `shared/rng.js`** — Esfuerzo: S
- Descripción: `randomInt(maxExclusive)` con `crypto.getRandomValues` + rejection sampling y `shuffle` (Fisher–Yates).
- Dependencias: F0-T2
- Criterios de aceptación:
  - [ ] Test de uniformidad básico (10 000 muestras, desviación < 3%).
  - [ ] No usa `Math.random`.

**F1-T3 — `shared/generators.js` (clásico + PIN)** — Esfuerzo: M
- Descripción: `generateClassic` (pool por conjuntos, garantía ≥ 1 por conjunto, Fisher–Yates) y `generatePin` (solo dígitos).
- Dependencias: F1-T2
- Criterios de aceptación:
  - [ ] Longitud y conjuntos respetados; con todos desactivados devuelve error.
  - [ ] Contraseñas generadas incluyen al menos un carácter de cada conjunto activo.
  - [ ] Excluir ambiguos elimina `i, l, 1, O, 0`.

**F1-T4 — `shared/strength.js`** — Esfuerzo: M
- Descripción: `entropyBits` (pool efectivo) y `strengthScore` con penalizaciones (repetidos, secuencias) y umbrales (< 50 débil, 50–70 aceptable, 70–100 fuerte, ≥ 100 muy fuerte).
- Dependencias: F1-T2
- Criterios de aceptación:
  - [ ] `password123` se etiqueta débil; una aleatoria de 20 caracteres con símbolos da > 100 bits.
  - [ ] Resultados deterministas para una misma entrada.

**F1-T5 — Popup: opciones + generación + lista** — Esfuerzo: M
- Descripción: UI con selector de modo, longitud, conjuntos, excluir ambiguos, contador, lista de contraseñas con bits y barra de fortaleza de la recomendada.
- Dependencias: F1-T3, F1-T4
- Criterios de aceptación:
  - [ ] Cambiar opciones regenera al instante; 10 contraseñas se generan en < 50 ms.
  - [ ] La barra de fortaleza muestra bits y color correctos.

**F1-T6 — Copiar + auto-clear + guardar historial** — Esfuerzo: M
- Descripción: `navigator.clipboard.writeText` con confirmación, `setTimeout` de auto-clear configurable, y `SAVE_PASSWORD` al SW para persistir en historial (FIFO 50).
- Dependencias: F1-T1, F1-T5
- Criterios de aceptación:
  - [ ] Copiar muestra confirmación y el portapapeles se limpia a los 30 s (mientras el popup siga abierto).
  - [ ] El historial conserva como máximo 50 entradas.

### Fase 2 — Feature set completo

**F2-T1 — Modo passphrase (diccionario embebido)** — Esfuerzo: M
- Descripción: `shared/dictionary.js` (≥ 1000 palabras ES/EN) + `generatePassphrase` con separador y capitalización configurables.
- Dependencias: F1-T3
- Criterios de aceptación:
  - [ ] La passphrase tiene exactamente N palabras distintas; el diccionario funciona offline.

**F2-T2 — Modo pronunciable** — Esfuerzo: S
- Descripción: `generatePronounceable` con pares consonante-vocal y longitud configurable.
- Dependencias: F1-T3
- Criterios de aceptación:
  - [ ] La salida es pronunciable y respeta la longitud.

**F2-T3 — Generación múltiple + "Copiar mejor"** — Esfuerzo: S
- Descripción: resaltar la contraseña con mayor entropía y botón para copiarla directamente.
- Dependencias: F1-T5
- Criterios de aceptación:
  - [ ] La recomendada se marca visualmente y "Copiar mejor" la copia.

**F2-T4 — Evaluar contraseña existente** — Esfuerzo: S
- Descripción: input en el popup que evalúa con `strength.js` al pegar, con sugerencia si < 40 bits.
- Dependencias: F1-T4
- Criterios de aceptación:
  - [ ] Pegar una contraseña muestra bits, etiqueta y sugerencia al instante.

**F2-T5 — Options: historial** — Esfuerzo: M
- Descripción: página de Opciones con `GET_HISTORY`, tabla (fecha, modo, bits), borrar entrada y limpiar todo (`CLEAR_HISTORY`).
- Dependencias: F1-T6
- Criterios de aceptación:
  - [ ] El historial se muestra, se borra por entrada y se limpia por completo con confirmación.

**F2-T6 — Cifrado opcional del historial (AES-GCM)** — Esfuerzo: L
- Descripción: `history-crypto.js` con PBKDF2 + AES-GCM (`SubtleCrypto`); toggle en Opciones que re-cifra el historial; passphrase no persistida.
- Dependencias: F2-T5
- Criterios de aceptación:
  - [ ] Con cifrado activo, `history` en storage no contiene texto plano legible.
  - [ ] Con la passphrase correcta, el historial se descifra en la tabla.
  - [ ] Aviso claro de que la passphrase perdida hace el historial irrecuperable.

### Fase 3 — Pulido

**F3-T1 — Edge cases** — Esfuerzo: M
- Descripción: pools vacíos tras excluir ambiguos, longitud fuera de rango, contador 0, cifrado con passphrase incorrecta, unicidad de contraseñas.
- Dependencias: F2-*
- Criterios de aceptación:
  - [ ] Ningún caso deja el popup roto; los errores se muestran con mensajes claros.

**F3-T2 — Accesibilidad + UX** — Esfuerzo: S
- Descripción: navegación por teclado, `aria-label` en botones, contraste de la barra de fortaleza (color + texto, no solo color).
- Dependencias: F1-T5
- Criterios de aceptación:
  - [ ] El popup es operable con teclado; la fortaleza se comunica con color y etiqueta.

**F3-T3 — Pruebas manuales completas** — Esfuerzo: M
- Descripción: checklist manual cubriendo CU-01, CU-02, CU-03 y los 11 RF en Chrome y Edge.
- Dependencias: F3-T1
- Criterios de aceptación:
  - [ ] Checklist 100% en verde en ambos navegadores.

### Fase 4 — Publicación

**F4-T1 — Build y empaquetado** — Esfuerzo: S
- Descripción: build final, revisión de permisos, `.zip` listo para subir.
- Dependencias: F3-*
- Criterios de aceptación:
  - [ ] `.zip` con `manifest.json` en la raíz, sin archivos de desarrollo.

**F4-T2 — Descripción de tienda** — Esfuerzo: S
- Descripción: título, descripción corta/larga, capturas y política de privacidad ("100% local y offline; nada sale del dispositivo").
- Dependencias: F4-T1
- Criterios de aceptación:
  - [ ] Texto listo para la Chrome Web Store.

## Grafo de dependencias (orden recomendado)

```
F0-T1 ─► F0-T2
F0-T1 ─► F1-T1
F0-T1 ─► F1-T2 ─► F1-T3 ─► F1-T5 ─► F1-T6
F1-T2 ─► F1-T4 ─► F1-T5
F1-T3 ─► F2-T1 ─► F2-T2
F1-T5 ─► F2-T3
F1-T4 ─► F2-T4
F1-T6 ─► F2-T5 ─► F2-T6
F2-* ─► F3-T1 ─► F3-T2 ─► F3-T3
F3-* ─► F4-T1 ─► F4-T2
```

**Camino crítico:** F0-T1 → F1-T2 → F1-T3 → F1-T5 → F1-T6 → F2-T5 → F3-T1 → F4-T1.

## Definición de Done

- [ ] Todos los RF `Must` implementados y verificados (CU-01 a CU-03).
- [ ] `npm run lint` sin errores y con la regla anti `Math.random` activa.
- [ ] Generación múltiple verificada como instantánea; historial FIFO de 50 verificado.
- [ ] Prueba manual de copiar + auto-clear en Chrome y Edge completada.
- [ ] SPEC, ARCHITECTURE y TASKS actualizados al estado final del código.
