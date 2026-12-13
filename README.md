# AgriMarket · MVP (Actividad 3)

Prototipo funcional y académico de AgriMarket: compra directa de productos agrícolas entre pequeños productores y compradores. Una **solicitud de compra solo inicia el contacto**; no hay pagos, entregas confirmadas, notificaciones reales ni gestión de inventario.

> Nota: al no recibirse el repositorio previo del equipo, este MVP se construyó desde cero (HTML, CSS y JavaScript sin dependencias ni compilación) tomando como fuente la Actividad 2. Si el equipo ya tiene código, conviene portar `js/store.js` (reglas de negocio) y los estilos a ese stack.

## Cómo ejecutarlo

No requiere instalar nada. Desde esta carpeta:

```bash
python3 -m http.server 8765
# abrir http://localhost:8765/index.html
```

(También sirve `npx serve .`. Abrir `index.html` directamente suele funcionar, pero un servidor local es más fiable.)

Pruebas (requieren Node 18+; el E2E además Playwright):

```bash
node --test tests/store.test.js        # 16 pruebas de lógica
node tests/e2e.js http://localhost:8765/index.html   # recorrido completo en Chromium
```

## Cómo demostrarlo (5 minutos)

1. **Ingresar** → «Entrar como José Martínez (productor)» (perfil de ejemplo) o **Registrarme** como productor.
2. **Publicar producto**: nombre, categoría, precio, unidad, foto opcional. Probar enviar vacío para ver validaciones.
3. **Catálogo**: el producto aparece; probar búsqueda y filtros por categoría. Recargar la página: los datos se conservan.
4. Salir → entrar como «Mariana Franca (comprador)» → abrir el producto (ve productor, finca y ubicación) → **Solicitar compra** con cantidad y nota.
5. **Mis pedidos**: la solicitud aparece como *Nueva*.
6. Entrar como el productor → **Solicitudes** → *Aceptar* o *Rechazar* (y luego *Marcar como completada*).
7. Volver como comprador: el estado quedó actualizado.

## Fidelidad con el diseño de Figma

La interfaz sigue las 10 pantallas de Figma (web y celular): 01 Inicio, 02 Crear cuenta, 03 Ingresar, 04 Resultados, 05 Detalle del producto, 06 Solicitud de compra, 07 Mis pedidos, 08 Panel del productor, 09 Publicar producto y 10 Solicitudes recibidas. En celular aparecen la barra superior con «volver» y la barra inferior (Inicio, Buscar, Pedidos, Perfil).

Imágenes en `assets/img/`: `zanahoria.jpg`, `fresa.jpg` y `papa.jpg` son **recortes provisionales de las capturas de Figma** (baja resolución): reemplázalos por los originales exportados de Figma con el mismo nombre. `logo.svg` y `granos.svg` son ilustraciones provisionales. Si un producto no tiene foto propia se muestra la imagen ilustrativa de su producto o categoría.

## Qué incluye

| Pantalla | Ruta | Quién |
|---|---|---|
| Inicio | `#/` | todos |
| Cómo funciona | `#/como-funciona` | todos |
| Registro / Ingreso | `#/registro`, `#/ingresar` | todos |
| Catálogo (búsqueda y categorías) | `#/catalogo` | todos, sin cuenta (RN 03) |
| Detalle de producto + productor | `#/producto/:id` | todos |
| Solicitud de compra | `#/solicitar/:id` | comprador |
| Mis pedidos (Todos / En curso / Finalizados) | `#/mis-pedidos` | comprador |
| Panel del productor | `#/panel` | productor |
| Solicitudes recibidas por estado | `#/solicitudes` | productor |
| Publicar producto | `#/publicar` | productor |

Estados de solicitud (RN 12–14): `nueva → aceptada → completada`, y `nueva → rechazada`.
Cada solicitud guarda: identificador (`SOL-0001`), producto (con nombre, unidad y precio al momento), cantidad, comprador, productor, nota opcional, fecha y estado.

## Cómo se guardan los datos y sus límites

- En `localStorage` del navegador, clave `agrimarket.mvp.v1`. Código en `js/store.js`.
- **No es una base de datos compartida**: lo publicado en un navegador o dispositivo no lo ve nadie más. El flujo comprador–productor se demuestra cambiando de perfil en el mismo navegador.
- Se pierde si se borran los datos del sitio, en modo privado o con almacenamiento bloqueado (la app avisa). El botón del pie «Restablecer datos de demostración» lo reinicia.
- Las fotos se reducen a 640 px (JPEG) y se guardan en el mismo almacenamiento (cuota típica ~5 MB); con muchas fotos puede llenarse y la app lo informa.
- **Sin seguridad real**: el «ingreso» es un modo de demostración por número de celular, **sin contraseña** (el prototipo la contempla, pero no se guardan contraseñas en el navegador). Cualquiera que conozca un celular registrado entra como esa persona. No usar con datos reales.
- Los datos de ejemplo (José, Rosa, Mariana, 8 productos, 3 solicitudes) llevan la etiqueta **Demo**.
- Los números de contacto de ejemplo son ficticios; los botones «Llamar» y «WhatsApp» solo construyen el enlace.

## Decisiones tomadas donde los documentos no coinciden o no definen

- **Tipografía**: el documento dice «Inra Serif», que no existe. Se usó **Inria Serif** (OFL, alojada en `fonts/`), por ser la más probable. No pude abrir Figma para confirmarlo. **Equipo: verificar.**
- **Naranja**: el documento dice `#E874219` (inválido); se usó `#E87421` de forma provisional. Verificar en Figma.
- **Texto del botón naranja**: oscuro (`#1F2A24`) en lugar de blanco, porque blanco sobre `#E87421` tiene un contraste cercano a 3:1, por debajo de WCAG AA. Cambiable en `css/styles.css` (`.btn-primary`).
- **Categorías**: RN 04 lista hortalizas, frutas y granos; la pantalla de catálogo añade tubérculos. Se incluyeron las cuatro. **Equipo: decidir y alinear la ERS.**
- **Tamaños de botón**: el documento indica 32, 20 y 48 px; se usaron 36, 44 y 52 px de alto para cumplir un área táctil cómoda en celular.
- **Rojo** `#E20505` (peligro/rechazar) viene del UI Kit del documento.
- **Se incluyó «Marcar como completada»** (RN 14, RF 32) por ser parte del flujo de estados del documento, aunque tu enunciado pedía aceptar/rechazar.
- **«Pedido mínimo»** (aparece en el detalle del prototipo) es un campo opcional informativo; **no hay stock** (excluido del MVP).
- **Total estimado** = precio × cantidad, rotulado como estimado.

## Fuera de alcance (no implementado)

Contraseñas y recuperación de clave (RF 03), verificación SMS, notificaciones reales al comprador y al productor (RF 15–16; solo hay avisos dentro de la página y un contador), registro de confirmación de pago (RF 31), fecha de entrega propuesta, edición de productos, reseñas, ordenar por precio/distancia (HU 04), chat, geolocalización, funcionamiento sin conexión.

## Estructura

```
index.html        carcasa de la página
css/styles.css    paleta, botones, tarjetas, formularios, badges
js/store.js       datos, validaciones y reglas de negocio (probado con Node)
js/app.js         vistas, rutas y eventos
fonts/            Inria Serif (OFL)
tests/            pruebas de lógica y recorrido E2E
docs/             backlog, guion de usabilidad, retrospectiva y pendientes
```
