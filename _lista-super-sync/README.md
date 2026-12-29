# Servicios de Lista Súper

Guarda en Netlify (equipo personal `lourcastillo`, proyecto `lista-super-lourcastillo`) las listas de `/lista-super/` para que coincidan entre equipos. Jekyll no publica esta carpeta porque empieza con `_`.

- Los equipos comparten una clave que la app no muestra. Con ella cifra las listas antes de enviarlas: el servicio solo guarda texto cifrado y nunca recibe la clave.
- `GET /api/listas/:id` devuelve `{ etag, data }`, 404 si no hay nada o 410 si la copia se borró.
- `POST /api/listas/:id` recibe `{ base, data }`. `base` es el `etag` leído, o `null` si es nuevo. Responde 409 si otro equipo guardó antes; la app combina los cambios y reintenta.
- Para crear una copia nueva, `POST` lleva además `from`: el id de una copia que existe o que se borró. Sin eso responde 403. La app recuerda ese id en cada equipo que sincronizó alguna vez; un equipo sin él necesita un código de otro.
- Si se pierden todos los equipos, no queda permiso: hay que quitar esa revisión de `lib/listas.mts`, publicar, sincronizar un equipo y volver a ponerla.
- `POST /api/listas/:id` con `{ close: true }` borra la copia. Queda una marca para que un equipo desactualizado no la vuelva a crear.
- `POST /api/vinculos/:id/crear`, `/usar` y `/anular` manejan los códigos temporales para vincular un equipo: sirven una vez y vencen a los 5 minutos. El servicio guarda la clave cifrada con el código, nunca el código. Solo se crean para una copia que existe.

## Precios para la guía

- `GET /api/mercado`, sin parámetros, resume los precios semanales de ODEPA (CC BY) en la Región Metropolitana, por feria libre, supermercado, carnicería y panadería. Lee solo el final del archivo del año.
- `GET /api/precios?q=` busca un artículo en el catálogo público de Jumbo. Su `ai.txt` pide atribución: la app la muestra.

No usan IA ni guardan lo que se busca. Netlify guarda copias de las respuestas: 12 horas y 1 hora.

El plan gratis de Netlify permite dos límites de consultas por proyecto. Por eso hay solo dos funciones, `equipos` y `guia`; el resto del código está en `lib/`.

Este servicio se publica aparte del sitio: fusionar un PR no lo actualiza.

Su dirección está en `service` (`lista-super/sync.js`) y en `connect-src` (`lista-super/index.html`). Con `service = null` la app funciona sin el servicio.
