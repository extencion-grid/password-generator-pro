# Password Generator Pro

> **Categoría:** Seguridad  
> **Complejidad:** Baja  
> **Inspiración:** Bitwarden Generator, Dashlane Password Generator

---

## Problema

El generador de contraseñas de Chrome es básico: solo longitud y si incluye números/símbolos. No permite generar múltiples contraseñas a la vez, evaluar fortaleza, ni personalizar el tipo de caracteres.

## Solución

Extensión especializada en generación de contraseñas con múltiples algoritmos, evaluación de fortaleza, historial local y modos avanzados (passphrases, contraseñas pronunciables).

## Usuarios objetivo

- Usuarios conscientes de seguridad
- Administradores de sistemas que generan contraseñas para equipos
- Cualquiera que necesite contraseñas seguras frecuentemente

## Funcionalidades clave

- **Generación múltiple**: genera 5-10 contraseñas a la vez, selecciona la mejor
- **Modos**: clásico (aleatorio), passphrase (palabras), pronunciable, PIN numérico
- **Evaluación de fortaleza**: visual (débil/aceptable/fuerte/muy fuerte) + bits de entropía
- **Personalización**: longitud, mayúsculas, minúsculas, números, símbolos, excluir ambiguos (i, l, 1, O, 0)
- **Historial local**: últimas 50 contraseñas generadas (nunca se envian a ningún servidor)
- **Copiar al portapapeles** con un clic + auto-clear (se borra del clipboard tras 30s)
- **Evaluar contraseña existente**: pega una contraseña y muestra su fortaleza
- **Modo offline**: funciona sin conexión a internet

## Stack técnico

- `crypto.getRandomValues()` para generación criptográficamente segura
- `navigator.clipboard.writeText()` para copiar
- `chrome.storage.local` cifrado para historial
- No requiere conexión a servidor externo

## UX

- Popup: modo selector + opciones + lista de contraseñas generadas
- Barra de fortaleza con color animado
- Botón "Regenerar" y "Copiar"
- Atajo `Ctrl+Shift+G` para abrir el generador
- Auto-cerrar popup tras copiar (opcional)

## Monetización

- **Gratis**: funcionalidad completa para uso personal
- **Pro ($2/mes)**: historial ilimitado, generación por lotes, evaluación avanzada, exportación cifrada

## Casos de uso

1. **Usuario**: "Necesito una contraseña segura para mi nuevo gestor de contraseñas"
2. **Admin**: "Generar 10 contraseñas de 20 caracteres para cuentas de servicio"
3. **Soporte**: "Evalúa si esta contraseña es segura" → 45 bits = débil, generar nueva
