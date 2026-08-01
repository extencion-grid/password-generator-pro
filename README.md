# Password Generator Pro

Extensión de Chrome (Manifest V3) — *Generador de contraseñas criptográficamente seguras con evaluación de fortaleza, historial local y cifrado opcional.*

- **Versión:** 1.0.0
- **Permisos:** `storage`, `clipboardWrite`

## Características

- **RNG criptográficamente seguro**: usa `crypto.getRandomValues`, nunca `Math.random`.
- **Longitud y conjuntos personalizables**: mayúsculas, minúsculas, números, símbolos.
- **Modo clásico aleatorio**.
- **Modo passphrase**: frases con palabras del diccionario offline.
- **Modos pronunciable y PIN**.
- **Generación múltiple**: crea varias y marca la recomendada.
- **Evaluación de fortaleza**: bits de entropía y etiqueta (débil/fuerte).
- **Evaluar contraseña existente**: pega una y recibe el análisis al instante.
- **Historial local**: últimas 50 con cifrado opcional.
- **Copiar con auto-clear**: el portapapeles se limpia a los 30 segundos.
- **Atajo de teclado**: `Ctrl+Shift+G` abre el generador.
- **Excluir caracteres ambiguos** (`i, l, 1, O, 0`).

## Instalación

1. Abre `chrome://extensions`
2. Activa el "Modo de desarrollador"
3. Pulsa "Cargar descomprimida" y selecciona esta carpeta

## Stack

Manifest V3, JavaScript ES2022 (módulos), sin frameworks.

## Documentación

[Idea](IDEA.md) · [Especificación](SPEC.md) · [Arquitectura](ARCHITECTURE.md) · [Tareas](TASKS.md)
