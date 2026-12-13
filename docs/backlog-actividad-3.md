# Product Backlog actualizado · Iteración Actividad 3 (PROPUESTA)

> Propuesta para que el Product Owner (Carmen Sofía Ortiz Patiño) la revise. Las prioridades salen de la tabla MoSCoW y de las HU/RF de la Actividad 2. Los puntos de historia **no los estimó el equipo**: se dejan vacíos para el Sprint Planning.

## Necesidades que orientan las decisiones (tomadas de las entrevistas y personas de la Actividad 2)

| Necesidad documentada | Decisión en el MVP |
|---|---|
| José: «que no me toque escribir mucho», publicar en pocos pasos | Formulario de publicación de 4 campos obligatorios (nombre, categoría, precio, unidad); foto y descripción opcionales |
| José: no quiere actualizar stock | Sin inventario; el productor acepta o rechaza cada solicitud |
| José: internet inestable | Sin librerías externas, fuente local, fotos reducidas a 640 px |
| Mariana y consumidores: saber quién cultiva y de dónde viene | Detalle de producto con productor, finca y ubicación; tarjetas con finca y municipio |
| Consumidor 3: pedido rápido desde el celular, sin muchos datos | Diseño mobile-first; solicitud con solo cantidad y nota opcional |
| Desconfianza por pagos | La interfaz aclara que la solicitud no es un pago ni una entrega confirmada |

## Historias de esta iteración

Prioridad según MoSCoW. Estado: ✅ implementada y verificada con las pruebas del repositorio · 🟡 parcial · ⬜ pendiente.

| ID | Historia | Prioridad | Estado | Criterios de aceptación (propuestos) |
|---|---|---|---|---|
| HU-A | Como productor, quiero registrarme eligiendo mi rol para usar la plataforma (RF 01, 06; RN 01) | Must | 🟡 sin contraseña (demo) | Debo elegir un único rol; celular de 10 dígitos y único; municipio obligatorio; errores visibles junto a cada campo |
| HU-B | Como comprador, quiero registrarme de forma rápida (RF 02) | Must | 🟡 sin contraseña (demo) | Mismos que HU-A, sin pedir más de 4 datos |
| HU-02 | Como productor, quiero publicar un producto con foto, precio y descripción (RF 19–24) | Must | ✅ | Obligatorios: nombre, categoría, precio > 0, unidad. Foto opcional. Al guardar aparece en el catálogo y tras recargar sigue ahí |
| HU-03 | Como comprador, quiero ver los productos con foto, precio y ubicación sin tener cuenta (RF 09, 33; RN 03) | Must | ✅ | Tarjeta con foto, nombre, precio, unidad, finca y municipio; contador de productos; lista vacía con mensaje |
| HU-04 | Como comprador, quiero buscar y filtrar por categoría (RF 10, 38) | Must | 🟡 sin orden por precio/distancia | La búsqueda ignora mayúsculas y tildes; el filtro por categoría se combina con la búsqueda |
| HU-C | Como comprador, quiero ver el detalle y quién cultiva el producto (RF 11, 40) | Must | ✅ | Muestra descripción, pedido mínimo, productor, finca y ubicación |
| HU-05 | Como comprador, quiero enviar una solicitud con cantidad y nota (RF 12–14; RN 08–10) | Must | ✅ | Cantidad > 0 y ≥ pedido mínimo; nota ≤ 300 caracteres; exige sesión de comprador; guarda ID, producto, cantidad, comprador, productor, nota, fecha y estado «Nueva» |
| HU-D | Como productor, quiero ver y aceptar o rechazar solicitudes (RF 26–29; RN 13, 17) | Must | ✅ | Lista por estado; solo el productor dueño responde; una solicitud no nueva no puede aceptarse ni rechazarse |
| HU-E | Como comprador, quiero ver mis pedidos y su estado (RF 17–18, 40; RN 18) | Should | ✅ | Filtros Todos / En curso / Finalizados; el estado refleja la respuesta del productor |
| HU-F | Como productor, quiero marcar una solicitud aceptada como completada (RF 32; RN 14) | Should | ✅ | Solo desde «Aceptada» |
| HU-G | Como productor, quiero ver y eliminar mis productos (RF 25, 39) | Should | ✅ | Eliminación con confirmación; las solicitudes previas conservan el nombre |
| HU-H | Como productor, quiero contactar al comprador (RF 30) | Should | 🟡 enlaces de llamada y WhatsApp | Enlaces al celular registrado |
| HU-I | Registrar confirmación de pago antes de entregar (RF 31) | Should | ⬜ | — |
| HU-J | Editar un producto publicado | Should | ⬜ | — |
| HU-K | Notificaciones reales al comprador y al productor (RF 15–16; RN 15–16) | Could | ⬜ solo avisos dentro de la página | Requiere backend |
| HU-L | Recuperar contraseña, autenticación real, base de datos compartida (RF 03, 07, 08) | Must (siguiente iteración) | ⬜ | Requiere backend; reemplaza `js/store.js` |
| — | Reseñas, pago anticipado, WhatsApp automático, administración | Could | ⬜ | — |
| — | Pasarela de pago, chat, geolocalización, app móvil, logística, stock | Won't | — | Fuera de alcance según MoSCoW |

## Propuesta para el siguiente sprint
1. HU-L: backend y autenticación real (decidir stack).
2. HU-I y HU-J.
3. Pruebas de usabilidad con el guion de `guion-usabilidad.md`.
