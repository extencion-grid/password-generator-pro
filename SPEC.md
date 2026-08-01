# SPEC — Password Generator Pro

> Categoría: Seguridad | Complejidad: Baja | Versión: 1.0.0

## 1. Resumen ejecutivo

Extensión MV3 especializada en generación de contraseñas criptográficamente seguras: modos clásico, passphrase, pronunciable y PIN; personalización de conjuntos de caracteres; evaluación de fortaleza por entropía y patrones; historial local de las últimas 50 contraseñas y copiado con auto-clear de 30 segundos. Toda la lógica corre en el popup (offline, sin backend, jamás `Math.random`).

## 2. Objetivos y no-objetivos

**Objetivos**
- Generar contraseñas con `crypto.getRandomValues()` (criptográficamente seguras) en varios modos.
- Evaluar la fortaleza tanto de contraseñas generadas como de contraseñas existentes pegadas por el usuario.
- Mantener un historial local (máx 50) con cifrado opcional y copiado con auto-clear.
- Funcionar 100% offline y sin envío de datos.

**No-objetivos**
- No es un gestor de contraseñas (no guarda credenciales asociadas a cuentas).
- No sincroniza el historial entre dispositivos (v1) ni lo exporta a la nube.
- No comprueba brechas de datos (no contacta HIBP ni servidores externos).
- La monetización Free/Pro queda fuera del alcance de v1.

## 3. Requisitos funcionales

### RF-01 — RNG criptográficamente seguro — Prioridad: Must
Descripción: toda generación usa `crypto.getRandomValues()` con rejection sampling para evitar sesgo de módulo. `Math.random` queda prohibido por código y por linter.
Criterios de aceptación:
- [ ] Ningún módulo de generación llama a `Math.random`.
- [ ] El linter falla si aparece `Math.random` en `src/`.
- [ ] La distribución de caracteres es uniforme (test estadístico básico sobre 10 000 muestras).

### RF-02 — Longitud y conjuntos personalizables — Prioridad: Must
Descripción: longitud configurable (4–64) y conjuntos activables: mayúsculas, minúsculas, números y símbolos, más la opción de excluir ambiguos (`i, l, 1, O, 0`).
Criterios de aceptación:
- [ ] Se respeta la longitud y solo se usan los conjuntos activos.
- [ ] Excluir ambiguos elimina esos caracteres del pool.
- [ ] Con todos los conjuntos desactivados se muestra un error y no se genera.

### RF-03 — Modo clásico aleatorio — Prioridad: Must
Descripción: genera contraseñas aleatorias garantizando al menos un carácter de cada conjunto activo (para cumplir políticas típicas).
Criterios de aceptación:
- [ ] Si hay 3 conjuntos activos y longitud 8, la contraseña contiene al menos un carácter de cada uno.
- [ ] Cada generación produce una contraseña distinta (colisión práctica despreciable).

### RF-04 — Modo passphrase — Prioridad: Should
Descripción: genera frases de N palabras del diccionario embebido (≥ 1000 palabras ES/EN), con separador configurable y capitalización opcional.
Criterios de aceptación:
- [ ] La passphrase contiene exactamente N palabras distintas del diccionario.
- [ ] Separador y capitalización se aplican como se configuran.
- [ ] El diccionario está embebido en el paquete (funciona offline).

### RF-05 — Modos pronunciable y PIN — Prioridad: Could
Descripción: pronunciable (pares consonante-vocal) y PIN numérico (solo dígitos).
Criterios de aceptación:
- [ ] El modo pronunciable produce cadenas fáciles de leer en voz alta.
- [ ] El PIN genera solo dígitos con la longitud indicada.

### RF-06 — Generación múltiple y selección de la mejor — Prioridad: Should
Descripción: genera 5–10 contraseñas a la vez y resalta la de mayor entropía como recomendada.
Criterios de aceptación:
- [ ] Se generan tantas contraseñas como indica el contador (1–10).
- [ ] La recomendada se marca visualmente y se copia al hacer clic en "Copiar mejor".

### RF-07 — Evaluación de fortaleza — Prioridad: Must
Descripción: barra de fortaleza (débil/aceptable/fuerte/muy fuerte) con bits de entropía estimada y penalizaciones por patrones (repetidos, secuencias).
Criterios de aceptación:
- [ ] `password123` se etiqueta débil (< 50 bits).
- [ ] La barra cambia de color según la etiqueta y muestra el número de bits.
- [ ] Los bits se calculan con `entropía = longitud * log2(tamaño del pool efectivo)` ajustada por penalizaciones.

### RF-08 — Evaluar contraseña existente — Prioridad: Must
Descripción: campo para pegar una contraseña propia y obtener su fortaleza y sugerencias.
Criterios de aceptación:
- [ ] Pegar una contraseña muestra bits y etiqueta al instante.
- [ ] Con < 40 bits se sugiere generar una nueva.

### RF-09 — Historial local (últimas 50) — Prioridad: Must
Descripción: cada contraseña copiada se guarda en `chrome.storage.local` (máx 50, FIFO), con cifrado opcional AES-GCM.
Criterios de aceptación:
- [ ] El historial conserva como máximo las 50 últimas entradas.
- [ ] La página de Opciones permite ver, borrar una entrada y limpiar todo.
- [ ] Con cifrado activo, los valores almacenados no son texto plano legible.

### RF-10 — Copiar con auto-clear — Prioridad: Must
Descripción: copiar al portapapeles con `navigator.clipboard` y borrado automático del portapapeles a los 30 s (`setTimeout`).
Criterios de aceptación:
- [ ] Un clic en "Copiar" escribe la contraseña y muestra confirmación.
- [ ] A los 30 s el portapapeles se sobrescribe con una cadena vacía.
- [ ] El intervalo de auto-clear es configurable (10–120 s).

### RF-11 — Atajo de teclado — Prioridad: Should
Descripción: `Ctrl+Shift+G` abre el generador (popup) desde cualquier pestaña.
Criterios de aceptación:
- [ ] El atajo está declarado en `commands` y abre el popup.
- [ ] Es configurable desde `chrome://extensions/shortcuts`.

## 4. Requisitos no funcionales

- **RNF-01 Seguridad:** `crypto.getRandomValues` en toda la generación; prohibición de `Math.random` por linter; historial cifrado opcional con `SubtleCrypto` (AES-GCM).
- **RNF-02 Privacidad:** 100% local y offline; ninguna contraseña ni dato sale del dispositivo; sin peticiones de red.
- **RNF-03 Usabilidad:** generación de 10 contraseñas en < 50 ms; la UI responde sin bloqueo.
- **RNF-04 Precisión:** los bits de entropía se calculan de forma determinista y documentada; los umbrales de fortaleza están fijados y verificables.

## 5. Casos de uso

- **CU-01:** Dado que necesito una contraseña para mi gestor de contraseñas, cuando genero 6 opciones y copio la de 82 bits, entonces el portapapeles se limpia a los 30 s.
- **CU-02:** Dado que soy admin y necesito contraseñas de servicio, cuando genero 10 contraseñas de 20 caracteres con símbolos, entonces las copio una a una y quedan en el historial local.
- **CU-03:** Dado que pego una contraseña existente, cuando presiono "Evaluar", entonces veo "45 bits — débil" y la sugerencia de generar una nueva.

## 6. UX / UI

- Popup: selector de modo, opciones (longitud, conjuntos, excluir ambiguos, contador), lista de contraseñas generadas con bits, botones "Regenerar", "Copiar" y "Copiar mejor".
- Barra de fortaleza animada: rojo (débil) / naranja (aceptable) / verde (fuerte) / azul (muy fuerte), con bits mostrados.
- Sección "Evaluar contraseña existente" con input y resultado en vivo.
- Opciones: tabla de historial con fecha, modo, bits y acciones (borrar entrada / limpiar todo), y ajustes de cifrado opcional.

## 7. APIs y permisos

| Permiso | Uso |
|---------|-----|
| `storage` | settings + historial (máx 50, cifrado opcional) |
| `clipboardWrite` | `navigator.clipboard.writeText` para copiar y auto-clear |
| `commands` | atajo `Ctrl+Shift+G` |

## 8. Almacenamiento

| Clave | Tipo | Descripción |
|-------|------|-------------|
| `settings` | `{mode, length, useUpper, useLower, useNumbers, useSymbols, excludeAmbiguous, count, autoClearSeconds, passphrase:{words, separator, capitalize}}` | preferencias de generación |
| `history` | `Array<{id, password, mode, bits, createdAt}>` | últimas 50 contraseñas (cifrado opcional) |

## 9. Límites y restricciones

- Longitud mínima 4 y máxima 64; si el pool resultante (tras excluir ambiguos) es menor que la longitud, se muestra error.
- El auto-clear solo se garantiza mientras el popup permanece abierto: si el popup se cierra antes de los 30 s, el borrado puede no ejecutarse (limitación del portapapeles sin foco; se documenta).
- El cifrado opcional requiere una passphrase de usuario que no se almacena: si se olvida, el historial es irrecuperable (se avisa en la UI).
- La evaluación de fortaleza es una heurística; no detecta contraseñas ya comprometidas.
- El diccionario embebido añade ~50 KB al paquete.

## 10. Criterios de aceptación generales

- [ ] Todos los RF `Must` funcionan en Chrome/Edge actualizados.
- [ ] El linter falla ante cualquier uso de `Math.random`.
- [ ] Generación de 10 contraseñas verificada como instantánea y sin bloqueo.
- [ ] `npm run lint` sin errores; build limpio.
- [ ] Documentación (SPEC/ARCH/TASKS) actualizada con el estado final.
