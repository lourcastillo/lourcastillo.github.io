# Servicios de Lista Súper

Guarda en Netlify (equipo personal `lourcastillo`, proyecto `lista-super-lourcastillo`) las listas de `/lista-super/` para que coincidan entre equipos. Jekyll no publica esta carpeta porque empieza con `_`.

- Los equipos se vinculan con un código. La app cifra las listas con ese código antes de enviarlas: el servicio solo guarda texto cifrado y nunca recibe el código.
- `GET /api/listas/:id` devuelve `{ etag, data }`, o 404.
- `POST /api/listas/:id` recibe `{ base, data }`. `base` es el `etag` leído, o `null` si es nuevo. Responde 409 si otro equipo guardó antes; la app combina los cambios y reintenta.

## Precios para la guía

- `GET /api/mercado` resume los precios semanales de ODEPA (CC BY) en la Región Metropolitana, por feria libre, supermercado, carnicería y panadería. Lee solo el final del archivo del año.
- `GET /api/precios?q=` busca un artículo en el catálogo público de Jumbo. Su `ai.txt` pide atribución: la app la muestra.

No usan IA ni guardan lo que se busca. Netlify guarda copias de las respuestas: 12 horas y 1 hora.

Este servicio se publica aparte del sitio: fusionar un PR no lo actualiza.

Su dirección está en `service` (`lista-super/sync.js`) y en `connect-src` (`lista-super/index.html`). Con `service = null` la app funciona sin el servicio.
