# Servicio de sincronización de Lista Súper

Guarda en Netlify (proyecto `lista-super-sync`) las listas de `/lista-super/` para que coincidan entre equipos. Jekyll no publica esta carpeta porque empieza con `_`.

- Los equipos se vinculan con un código. La app cifra las listas con ese código antes de enviarlas: el servicio solo guarda texto cifrado y nunca recibe el código.
- `GET /api/listas/:id` devuelve `{ etag, data }`, o 404.
- `POST /api/listas/:id` recibe `{ base, data }`. `base` es el `etag` leído, o `null` si es nuevo. Responde 409 si otro equipo guardó antes; la app combina los cambios y reintenta.

Este servicio se publica aparte del sitio: fusionar un PR no lo actualiza.
