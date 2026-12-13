# Retrospectiva breve y artefactos por actualizar

> Las observaciones de desarrollo vienen del trabajo real de esta iteración. Lo que dependa de la opinión del equipo está marcado **(PROPUESTA – por validar en la retrospectiva)**.

## Retrospectiva de la iteración

**Qué funcionó**
- La Actividad 2 (RF, RN, tablas de campos por pantalla) permitió convertir reglas de negocio directamente en validaciones y pruebas (RN 12–14 → transiciones de estado).
- Separar la lógica (`js/store.js`) de la interfaz permitió probarla con Node sin navegador (16 pruebas) y dejaría reemplazarla por un backend sin reescribir las pantallas.

**Qué se encontró en el camino (hechos)**
- Inconsistencias en los documentos: tipografía «Inra Serif» (no existe), naranja `#E874219` (inválido), categorías (3 en RN 04 vs 4 en el catálogo), tamaños de botón (32/20/48 px, el de 20 px es poco táctil).
- El blanco sobre el naranja `#E87421` queda cerca de 3:1 de contraste; se usó texto oscuro.
- El repositorio previo no estaba disponible, por lo que el MVP se construyó desde cero y habrá que decidir si se porta al stack del equipo.
- `localStorage` no permite probar el flujo entre dos personas reales ni dispositivos distintos: la demo exige cambiar de perfil en el mismo navegador.
- No pude abrir el archivo de Figma, así que la correspondencia visual con el prototipo se hizo a partir de las descripciones del documento, no de las pantallas.

**Qué mejorar (PROPUESTA)**
- Validar con el equipo la fuente y el naranja contra Figma antes de la siguiente entrega.
- Decidir el stack de backend y autenticación en el Sprint Planning.
- Ejecutar las pruebas de usabilidad antes de agregar funciones nuevas.

## Pruebas realizadas (verificadas en esta iteración)
- `node --test tests/store.test.js`: 16/16 correctas (validaciones, permisos, transiciones, persistencia, almacenamiento lleno/corrupto, ausencia de contraseñas).
- `node tests/e2e.js`: recorrido completo en Chromium (registro, publicar, catálogo, búsqueda, filtro, recarga, solicitud, aceptar, estado del comprador, teclado/nombres accesibles, sin scroll horizontal a 390 px, sin errores de consola).
- Revisión visual de capturas en 390 px y 1280 px.

**No verificado:** navegadores distintos de Chromium (Safari, Firefox), dispositivos reales, lector de pantalla, rendimiento en 3G, contraste medido con herramienta (solo estimado), fidelidad frente al Figma.

## Artefactos por revisar después del comportamiento implementado

| Artefacto | Qué revisar |
|---|---|
| ERS – RN 04 y RF 10 | Alinear categorías (¿se incluye «tubérculos»?) |
| ERS – RF 14 | Redacción duplicada: «con la cantidad seleccionada y la cantidad» |
| ERS – RN 12 / RF 27 | Agregar el estado «rechazada», que la interfaz sí muestra |
| ERS – RF 15–16, RN 15–16 | Aclarar que en el MVP son avisos dentro de la página; la notificación real requiere backend |
| ERS – RF 07/08, RF 03 | Marcar como pendientes: la demo ingresa por celular sin contraseña |
| ERS – RF 12 vs HU 05 | HU 05 habla de «carrito»; el MVP envía solicitud por producto, no hay carrito |
| Guía de estilos | Corregir nombre de fuente y naranja; documentar color del texto del botón principal; revisar tamaño de botón de 20 px; agregar etiquetas de estado (Nueva, Aceptada, Completada, Rechazada) |
| Prototipo Figma | Añadir pestaña «Rechazadas» y estados vacíos; reflejar pedido mínimo |
| User Flow / Customer Journey | No cambian los pasos principales. Único ajuste: el paso «cierra la venta» del productor (registrar pago) queda fuera de esta iteración |
| Pruebas de usabilidad (sección 8.7 de la Act. 2) | Están sin resultados; completar con la plantilla de `guion-usabilidad.md` |
