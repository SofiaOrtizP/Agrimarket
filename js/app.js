/* AgriMarket MVP - interfaz (vanilla JS, sin dependencias ni paso de compilación).
 * La lógica de negocio vive en js/store.js (AgriStore); aquí solo se dibujan las
 * pantallas del diseño de Figma (01–10, web y celular) y se conectan los eventos. */
(function () {
  "use strict";

  var S = window.AgriStore;
  var main = document.getElementById("contenido");
  var nav = document.getElementById("nav");
  var appbar = document.getElementById("appbar");
  var tabbar = document.getElementById("tabbar");
  var menuEl = document.getElementById("menu");
  var toastEl = document.getElementById("toast");
  var flash = null; // mensaje que se muestra tras redirigir
  var catalogFilter = { q: "", category: "" };
  var pendingPhoto = null; // foto del formulario de publicar (data URL)

  // ---------- utilidades ----------
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function catLabel(id) {
    var c = S.CATEGORIES.filter(function (x) { return x.id === id; })[0];
    return c ? c.label : id;
  }
  function qty(n) { return String(Math.round(n * 100) / 100).replace(".", ","); }
  function cop(n) { return "$ " + Math.round(n).toLocaleString("es-CO"); }
  function timeAgo(iso) {
    var mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 1) return "hace un momento";
    if (mins < 60) return "hace " + mins + " min";
    var hrs = Math.round(mins / 60);
    if (hrs < 24) return "hace " + hrs + (hrs === 1 ? " hora" : " horas");
    var d = Math.round(hrs / 24);
    return "hace " + d + (d === 1 ? " día" : " días");
  }
  function whenLabel(iso) {
    return new Date(iso).toDateString() === new Date().toDateString() ? "hoy" : timeAgo(iso);
  }
  function dateShort(iso) {
    return new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" }).replace(/\./g, "").replace(/ de /g, " ");
  }
  function unitName(u) { return u === "kg" ? "kilogramo" : u; }
  function demoBadge(flag) { return flag ? '<span class="badge badge-demo">Demo</span>' : ""; }

  var ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    dots: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>',
    bag: '<path d="M6 7h12l1 13H5z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 12c0-4-3-6-7-6 0 4 3 6 7 6z"/><path d="M12 14c0-3 2-5 6-5 0 3-2 5-6 5z"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="4"/>'
  };
  function ico(name) {
    return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + "</svg>";
  }

  // Fotografías: la del productor si existe; si no, una imagen ilustrativa por producto o categoría.
  function defaultPhoto(p) {
    var n = String(p.name || "").toLowerCase();
    if (/zanahoria/.test(n)) return "assets/img/zanahoria.jpg";
    if (/fresa|mora/.test(n)) return "assets/img/fresa.jpg";
    if (/papa/.test(n)) return "assets/img/papa.jpg";
    return { hortalizas: "assets/img/zanahoria.jpg", frutas: "assets/img/fresa.jpg", tuberculos: "assets/img/papa.jpg", granos: "assets/img/granos.svg" }[p.category] || "assets/img/zanahoria.jpg";
  }
  function photo(p, cls) {
    var src = p.photo || defaultPhoto(p);
    var alt = p.photo ? "Fotografía de " + p.name : "Imagen ilustrativa de " + p.name;
    return '<img class="' + cls + '" src="' + esc(src) + '" alt="' + esc(alt) + '" loading="lazy" width="400" height="300">';
  }
  function thumbSrc(p) { return p.photo || defaultPhoto(p); }

  var AV = ["#4E7E3A", "#E87421", "#3F5FA8", "#B8452F", "#2E7D6B", "#7A6A22"];
  function avatar(name) {
    var h = 0; for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    var parts = name.split(" ").filter(Boolean);
    var ini = (parts[0] ? parts[0][0] : "") + (parts[1] ? parts[1][0] : "");
    return '<span class="avatar" style="background:' + AV[h % AV.length] + '" aria-hidden="true">' + esc(ini.toUpperCase()) + "</span>";
  }

  function toast(msg) {
    toastEl.innerHTML = '<div class="toast" role="status">' + esc(msg) + "</div>";
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { toastEl.innerHTML = ""; }, 4500);
  }

  function parseHash() {
    var raw = (location.hash || "#/").slice(1);
    var qIndex = raw.indexOf("?");
    var path = qIndex === -1 ? raw : raw.slice(0, qIndex);
    var query = {};
    if (qIndex !== -1) raw.slice(qIndex + 1).split("&").forEach(function (kv) {
      var parts = kv.split("=");
      if (parts[0]) query[decodeURIComponent(parts[0])] = decodeURIComponent(parts[1] || "");
    });
    return { segments: path.split("/").filter(Boolean), query: query, path: path };
  }
  function go(path) { location.hash = "#" + path; }

  // ---------- chrome: cabecera, barra móvil, menú de cuenta ----------
  var TITLES = { registro: "Crear cuenta", ingresar: "Ingresar", catalogo: "Resultados", producto: "Detalle del producto", solicitar: "Solicitud de compra", "mis-pedidos": "Mis pedidos", panel: "Panel del productor", solicitudes: "Solicitudes", publicar: "Publicar producto", "como-funciona": "Cómo funciona" };
  var TAB_ROUTES = ["catalogo", "producto", "solicitar", "mis-pedidos", "panel", "solicitudes", "publicar"];

  function renderNav(route) {
    var u = S.currentUser();
    var cur = route.segments[0] || "";
    function nl(href, text, key, extra) {
      return '<a class="nl" href="#' + href + '"' + (cur === key ? ' aria-current="page"' : "") + ">" + text + (extra || "") + "</a>";
    }
    var html;
    if (!u) {
      html = nl("/catalogo", "Productos", "catalogo") + nl("/como-funciona", "Cómo funciona", "como-funciona") +
        nl("/registro?rol=productor", "Soy productor", "-") +
        '<a class="btn btn-primary btn-sm" href="#/ingresar">Ingresar</a>';
    } else if (u.role === "comprador") {
      html = nl("/catalogo", "Explorar", "catalogo") + nl("/mis-pedidos", "Mis pedidos", "mis-pedidos") +
        '<button type="button" class="btn btn-primary btn-sm" data-action="menu" aria-haspopup="dialog" aria-expanded="false">Mi cuenta</button>';
    } else {
      var n = S.listRequestsForProducer().filter(function (r) { return r.status === "nueva"; }).length;
      html = nl("/catalogo", "Explorar", "catalogo") +
        nl("/solicitudes", "Mis pedidos", "solicitudes", n ? ' <span class="status status-nueva">' + n + '<span class="sr-only"> nuevas</span></span>' : "") +
        nl("/panel", "Mi negocio", "panel") +
        '<button type="button" class="btn btn-primary btn-sm" data-action="menu" aria-haspopup="dialog" aria-expanded="false">Mi cuenta</button>';
    }
    nav.innerHTML = html;

    var seg = cur || "home";
    document.body.setAttribute("data-route", seg);
    document.body.setAttribute("data-tabs", TAB_ROUTES.indexOf(cur) !== -1 ? "1" : "0");

    // barra de aplicación (celular)
    var title = TITLES[cur] || "AgriMarket";
    appbar.innerHTML = '<button type="button" class="back" data-action="back" aria-label="Volver">' + ico("back") + "</button>" +
      '<span class="title">' + esc(title) + "</span>" +
      '<button type="button" class="more" data-action="menu" aria-label="Más opciones" aria-haspopup="dialog" aria-expanded="false">' + ico("dots") + "</button>";

    // barra inferior (celular)
    var pedidos = !u ? "/ingresar?next=" + encodeURIComponent("/mis-pedidos") : u.role === "productor" ? "/solicitudes" : "/mis-pedidos";
    function tab(href, icon, text, active) { return '<a href="#' + href + '"' + (active ? ' aria-current="page"' : "") + ">" + ico(icon) + "<span>" + text + "</span></a>"; }
    tabbar.innerHTML = tab("/", "home", "Inicio", cur === "") +
      tab("/catalogo", "search", "Buscar", cur === "catalogo" || cur === "producto" || cur === "solicitar") +
      tab(pedidos, "bag", "Pedidos", cur === "mis-pedidos" || cur === "solicitudes") +
      (u ? '<button type="button" data-action="menu" data-from="bottom" aria-haspopup="dialog" aria-expanded="false"' + (cur === "panel" || cur === "publicar" ? ' aria-current="page"' : "") + ">" + ico("user") + "<span>Perfil</span></button>"
        : tab("/ingresar", "user", "Perfil", cur === "ingresar" || cur === "registro"));
  }

  function buildMenu() {
    var u = S.currentUser();
    if (!u) {
      return '<a href="#/catalogo">Productos</a><a href="#/como-funciona">Cómo funciona</a><a href="#/registro?rol=productor">Soy productor</a><a href="#/registro">Registrarme</a><a href="#/ingresar">Ingresar</a>';
    }
    var links = u.role === "comprador"
      ? '<a href="#/catalogo">Explorar productos</a><a href="#/mis-pedidos">Mis pedidos</a>'
      : '<a href="#/panel">Mi negocio</a><a href="#/solicitudes">Solicitudes recibidas</a><a href="#/publicar">Publicar producto</a><a href="#/catalogo">Explorar productos</a>';
    return '<div class="who"><strong>' + esc(u.name) + '</strong><span class="muted small">' + esc(u.role === "productor" ? "Productor" : "Comprador") + " · " + esc(u.location) + "</span></div>" +
      links + '<button type="button" class="mi danger" data-action="logout">Salir</button>';
  }
  function openMenu(btn) {
    var wasOpen = !menuEl.hidden;
    closeMenu();
    if (wasOpen && menuEl.getAttribute("data-owner") === (btn.getAttribute("aria-label") || btn.textContent)) return;
    menuEl.innerHTML = buildMenu();
    menuEl.className = "menu" + (btn.getAttribute("data-from") === "bottom" ? " from-bottom" : "");
    menuEl.setAttribute("data-owner", btn.getAttribute("aria-label") || btn.textContent);
    menuEl.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    var first = menuEl.querySelector("a,button");
    if (first) first.focus();
  }
  function closeMenu() {
    menuEl.hidden = true;
    document.querySelectorAll('[data-action="menu"]').forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
  }

  // ---------- helpers de formulario ----------
  function fieldError(id, errors) {
    return errors && errors[id] ? '<p class="error" id="' + id + '-error">' + esc(errors[id]) + "</p>" : "";
  }
  function invalidAttrs(id, errors) {
    return errors && errors[id] ? ' aria-invalid="true" aria-describedby="' + id + '-error ' + id + '-hint"' : ' aria-describedby="' + id + '-hint"';
  }
  function errorSummary(errors) {
    var keys = Object.keys(errors || {});
    if (!keys.length) return "";
    if (errors._global) return '<div class="alert alert-error" role="alert" tabindex="-1" id="form-alert">' + esc(errors._global) + "</div>";
    return '<div class="alert alert-error" role="alert" tabindex="-1" id="form-alert">Revisa los campos marcados: ' + keys.length + (keys.length === 1 ? " campo necesita" : " campos necesitan") + " corrección.</div>";
  }
  function focusFirstError() {
    var el = main.querySelector('[aria-invalid="true"]') || document.getElementById("form-alert");
    if (el) el.focus();
  }
  function formData(form) {
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = typeof v === "string" ? v : ""; });
    return data;
  }

  // ---------- vistas ----------
  function catChips(asLinks, active) {
    return S.CATEGORIES.map(function (c) {
      if (asLinks) return '<a class="chip cat-' + c.id + '" href="#/catalogo" data-homecat="' + c.id + '">' + esc(c.label) + "</a>";
      return '<button type="button" class="chip cat-' + c.id + '" data-cat="' + c.id + '" aria-pressed="' + (active === c.id) + '">' + esc(c.label) + "</button>";
    }).join("");
  }
  function searchBox(id, value, formId) {
    return '<form role="search" id="' + formId + '"><label class="search-label" for="' + id + '">Buscar productos</label>' +
      '<div class="input-icon">' + ico("search") + '<input id="' + id + '" name="q" type="search" placeholder="¿Qué estás buscando?" value="' + esc(value) + '" autocomplete="off"></div></form>';
  }

  function viewHome() {
    var u = S.currentUser();
    var recent = S.listProducts().slice(0, 3);
    return '<section class="hero" aria-labelledby="hero-t"><div><p class="eyebrow">Cultivado cerca de ti</p>' +
      '<h1 id="hero-t">Del campo a tus manos.</h1>' +
      '<p class="lead">Compra productos frescos directamente a los productores de tu región. Sin intermediarios, con confianza.</p>' +
      '<a class="btn btn-buy" href="#/catalogo">Explorar productos</a></div>' +
      '<img src="assets/img/zanahoria.jpg" alt="Cajón de madera con zanahorias frescas recién cosechadas en una finca" width="450" height="286"></section>' +
      searchBox("q-home", "", "home-search") +
      '<h2 class="section-title">Encuentra lo que necesitas</h2><div class="chips">' + catChips(true) + "</div>" +
      '<h2 class="section-title">Productos recientes</h2><div class="grid cols-3">' + recent.map(productCard).join("") + "</div>" +
      (u ? "" : '<section class="cta-band"><div><h2>¿Cultivas o compras? Este es tu lugar.</h2><p>Crea tu cuenta y conecta con el campo.</p></div><a class="btn btn-primary" href="#/registro">Registrarme</a></section>');
  }

  function viewHow() {
    return '<div class="catalog-wrap"><div class="page-head"><h1>Cómo funciona</h1><p>Compra directa, sin intermediarios.</p></div>' +
      '<div class="panel-white"><ol class="steps">' +
      "<li><span><strong>El productor publica</strong> su producto con nombre, precio y foto.</span></li>" +
      "<li><span><strong>Tú eliges</strong> en el catálogo y envías una solicitud con la cantidad.</span></li>" +
      "<li><span><strong>El productor responde</strong> y se ponen de acuerdo para la entrega y el pago.</span></li></ol></div>" +
      '<div class="alert alert-info" style="margin-top:16px"><strong>Importante:</strong> en AgriMarket no se paga dentro de la página. La solicitud solo inicia el contacto entre comprador y productor.</div>' +
      '<div class="row" style="margin-top:8px"><a class="btn btn-buy" href="#/catalogo">Explorar productos</a><a class="btn btn-primary" href="#/registro">Registrarme</a></div></div>';
  }

  function productCard(p) {
    var u = S.currentUser();
    var href, label = "Solicitar compra";
    if (!u) href = "#/ingresar?next=" + encodeURIComponent("/solicitar/" + p.id);
    else if (u.role === "comprador") href = "#/solicitar/" + p.id;
    else { href = "#/producto/" + p.id; label = "Ver producto"; }
    var pr = p.producer;
    return '<article class="card product-card">' + photo(p, "photo") +
      '<div class="body"><span><span class="badge cat-' + esc(p.category) + '">' + esc(catLabel(p.category)) + "</span>" + demoBadge(p.demo) + "</span>" +
      '<h3><a href="#/producto/' + esc(p.id) + '">' + esc(p.name) + "</a></h3>" +
      '<p class="price">' + cop(p.price) + " <small>/ " + esc(p.unit) + "</small></p>" +
      (pr ? '<p class="prod-meta">' + esc(pr.farm) + " · " + esc(pr.name) + '</p><p class="prod-loc">' + ico("pin") + esc(pr.location) + "</p>" : "") +
      '<div class="actions"><a class="btn btn-buy btn-block btn-sm" href="' + href + '">' + label + "</a></div></div></article>";
  }

  function deptOf(list) {
    var set = {};
    list.forEach(function (p) { if (p.producer && p.producer.location) set[p.producer.location.split(",").pop().trim()] = 1; });
    var k = Object.keys(set);
    return k.length === 1 ? k[0] : "";
  }
  function resultsHtml() {
    var list = S.listProducts(catalogFilter);
    var dept = deptOf(list);
    var count = '<p class="cat-count" role="status" aria-live="polite">' + list.length + (list.length === 1 ? " producto disponible" : " productos disponibles") + (dept ? " · " + esc(dept) : "") + "</p>";
    if (!list.length) {
      return count + '<div class="empty"><h3>No encontramos productos</h3><p class="muted">Prueba con otra palabra o quita el filtro de categoría.</p>' +
        '<button type="button" class="btn btn-secondary" data-action="clear-filters">Ver todos los productos</button></div>';
    }
    return count + '<div class="grid cols-2">' + list.map(productCard).join("") + "</div>";
  }

  function viewCatalog() {
    return '<div class="catalog-wrap"><div class="page-head"><h1>Encuentra lo mejor de tu región</h1><p>Productos frescos, publicados por quienes los cultivan.</p></div>' +
      '<div id="search-form-wrap">' + searchBox("q", catalogFilter.q, "search-form") + "</div>" +
      '<div class="chips" role="group" aria-label="Filtrar por categoría" style="margin-top:14px">' + catChips(false, catalogFilter.category) + "</div>" +
      '<div id="results">' + resultsHtml() + "</div></div>";
  }

  function viewProduct(id) {
    var p = S.getProduct(id);
    if (!p) return notFound("Este producto ya no está disponible.");
    var u = S.currentUser();
    var pr = p.producer;
    var buy, contact;
    if (!u) {
      buy = '<a class="btn btn-buy btn-block" href="#/ingresar?next=' + encodeURIComponent("/solicitar/" + p.id) + '">Ingresar para solicitar compra</a>';
      contact = '<a class="btn btn-secondary btn-block" href="#/ingresar?next=' + encodeURIComponent("/producto/" + p.id) + '">Contactar al productor</a>';
    } else if (u.role === "comprador") {
      buy = '<a class="btn btn-buy btn-block" href="#/solicitar/' + esc(p.id) + '">Solicitar compra</a>';
      contact = pr && pr.phone
        ? '<a class="btn btn-secondary btn-block" target="_blank" rel="noopener" href="https://wa.me/57' + esc(pr.phone) + "?text=" + encodeURIComponent("Hola, vi «" + p.name + "» en AgriMarket.") + '">Contactar al productor</a>'
        : "";
    } else {
      buy = '<button class="btn btn-block" disabled>Solicitar compra</button>';
      contact = '<p class="fine" style="margin:0">Ingresaste como productor. Para solicitar productos entra como comprador.</p>';
    }
    return '<nav class="crumbs" aria-label="Ruta"><a href="#/catalogo" data-homecat="">Productos</a> / <a href="#/catalogo" data-homecat="' + esc(p.category) + '">' + esc(catLabel(p.category)) + '</a> / <span aria-current="page">' + esc(p.name) + "</span></nav>" +
      '<div class="detail"><div>' + photo(p, "photo") +
      '<div class="origin"><h3>Fresca que se nota desde el origen</h3><p>Cultivado en ' + esc(pr ? pr.location : "el campo colombiano") + ", directo del productor a tu mesa.</p></div></div>" +
      '<div class="detail-card"><span class="badge cat-' + esc(p.category) + '">' + esc(catLabel(p.category)) + "</span>" + demoBadge(p.demo) +
      "<h1>" + esc(p.name) + "</h1>" +
      '<p class="price">' + cop(p.price) + " / " + esc(p.unit) + "</p>" +
      '<p class="stock">Pedido mínimo: ' + qty(p.minOrder) + " " + esc(p.unit) + " · Publicado " + timeAgo(p.createdAt) + "</p>" +
      "<h2>Descripción</h2><p class=\"small\">" + (p.description ? esc(p.description) : '<span class="muted">El productor no agregó descripción.</span>') + "</p>" +
      (pr ? '<div class="producer-box">' + ico("sprout") + "<div><strong>" + esc(pr.name) + demoBadge(pr.demo) + '</strong><span class="sub">' + esc(pr.farm) + " · " + esc(pr.location) + "</span></div></div>" : "") +
      buy + contact +
      '<p class="fine">Acuerda el pago y la entrega directamente con el productor.</p></div></div>';
  }

  function viewRequestForm(id, errors, values) {
    var u = S.currentUser();
    if (!u) return redirectLogin("/solicitar/" + id);
    if (u.role !== "comprador") return notFound("Solo los compradores pueden enviar solicitudes.");
    var p = S.getProduct(id);
    if (!p) return notFound("Este producto ya no está disponible.");
    values = values || { quantity: String(p.minOrder), note: "" };
    var pr = p.producer;
    var n = Number(values.quantity) || 0;
    return '<div class="page-head"><h1>Tu solicitud de compra</h1><p>Cuéntale al productor cuánto necesitas.</p></div>' +
      '<div class="req-layout"><form class="form card" id="request-form" data-product="' + esc(p.id) + '" novalidate>' + errorSummary(errors) +
      '<div class="req-product"><img src="' + esc(thumbSrc(p)) + '" alt="" width="88" height="70"><div><h3>' + esc(p.name) + demoBadge(p.demo) + '</h3><p class="p">' + cop(p.price) + " / " + esc(p.unit) + '</p><p class="small muted" style="margin:0">' + (pr ? esc(pr.name) + " · " + esc(pr.farm) : "") + "</p></div></div>" +
      '<div class="field"><label for="quantity">Cantidad</label><div class="stepper">' +
      '<button type="button" data-action="step" data-dir="-1" aria-label="Disminuir cantidad">−</button>' +
      '<input id="quantity" name="quantity" type="number" inputmode="decimal" min="' + p.minOrder + '" step="any" required value="' + esc(values.quantity) + '"' + invalidAttrs("quantity", errors) + ">" +
      '<span class="u">' + esc(p.unit) + '</span><button type="button" data-action="step" data-dir="1" aria-label="Aumentar cantidad">+</button></div>' +
      '<p class="hint" id="quantity-hint">Pedido mínimo: ' + qty(p.minOrder) + " " + esc(p.unit) + ".</p>" + fieldError("quantity", errors) + "</div>" +
      '<div class="field"><label for="note">Nota para el productor (opcional)</label>' +
      '<textarea id="note" name="note" maxlength="' + S.LIMITS.note + '" placeholder="Ej.: Hola, necesito 10 kg para mi restaurante. ¿Podemos coordinar la entrega?"' + invalidAttrs("note", errors) + ">" + esc(values.note) + "</textarea>" +
      '<p class="hint" id="note-hint">Agrega detalles para coordinar la entrega.</p>' + fieldError("note", errors) + "</div>" +
      '</form>' +
      '<aside class="card summary" aria-label="Resumen"><h2>Resumen</h2>' +
      '<p>' + esc(p.name) + ' · <span id="res-qty">' + qty(n) + " " + esc(p.unit) + "</span></p>" +
      "<p>Precio por " + esc(unitName(p.unit)) + ": " + cop(p.price) + "</p>" +
      '<p style="margin:0">Total estimado</p><p class="total" id="total">' + cop(p.price * n) + "</p>" +
      (pr ? '<p class="small muted">Entrega en ' + esc(pr.location) + ".</p>" : "") +
      '<p class="small">El productor confirmará tu solicitud. El pago y la entrega se acuerdan directamente.</p>' +
      '<button class="btn btn-buy btn-block" type="submit" form="request-form" style="margin-bottom:12px">Enviar solicitud</button>' +
      '<p class="xs muted" style="margin:0">Al enviar la solicitud compartirás tu celular con el productor.</p></aside></div>';
  }

  // Tarjeta de pedido del comprador
  function orderCard(r) {
    var dateLine = r.status === "completada" ? "Completado el " + dateShort(r.updatedAt) : r.status === "rechazada" ? "Rechazado el " + dateShort(r.updatedAt) : "Solicitado el " + dateShort(r.createdAt);
    var phone = r.producerPhone;
    var contact = phone ? '<div class="row"><a class="btn btn-secondary btn-sm" href="tel:+57' + esc(phone) + '">Llamar ' + esc(phone) + '</a><a class="btn btn-secondary btn-sm" href="https://wa.me/57' + esc(phone) + '" target="_blank" rel="noopener">WhatsApp</a></div>' : "";
    return '<article class="order" aria-label="Pedido ' + esc(r.id) + '"><div class="top"><span>Pedido #' + esc(r.id) + demoBadge(r.demo) + "</span>" + statusPill(r.status) + "</div>" +
      '<div class="prod"><span class="tile">' + ico("sprout") + '</span><div><strong>' + esc(r.productName) + '</strong><span class="sub">' + esc(r.farm) + "</span></div></div>" +
      '<dl class="kv"><div><dt>Cantidad</dt><dd>' + qty(r.quantity) + " " + esc(r.unit) + "</dd></div>" +
      "<div><dt>Precio por " + esc(r.unit) + "</dt><dd>" + cop(r.unitPrice) + "</dd></div>" +
      "<div><dt>Entrega acordada</dt><dd>Por acordar</dd></div>" +
      "<div><dt>Municipio</dt><dd>" + esc(r.producerLocation) + "</dd></div></dl>" +
      '<div class="totalrow"><span>Total del pedido</span><span class="amt">' + cop(r.total) + "</span></div>" +
      '<button type="button" class="btn btn-secondary btn-block btn-sm" data-action="toggle" data-target="more-' + esc(r.id) + '" aria-expanded="false" aria-controls="more-' + esc(r.id) + '">Ver pedido</button>' +
      '<div class="more" id="more-' + esc(r.id) + '" hidden><div><strong>Nota enviada:</strong> ' + (r.note ? esc(r.note) : '<span class="muted">Sin nota</span>') + "</div><div><strong>Enviada:</strong> " + dateShort(r.createdAt) + " (" + timeAgo(r.createdAt) + ")</div>" + contact + "</div>" +
      '<p class="foot">' + dateLine + "</p></article>";
  }
  function statusPill(s) {
    var label = S.STATUS[s] || s;
    return '<span class="status status-' + esc(s) + (s === "nueva" ? " plain" : "") + '">' + (s === "completada" ? ico("check") : "") + esc(label) + "</span>";
  }

  var buyerTab = "todos";
  function viewMyOrders() {
    var u = S.currentUser();
    if (!u) return redirectLogin("/mis-pedidos");
    if (u.role !== "comprador") return notFound("Esta sección es para compradores.");
    var all = S.listRequestsForBuyer();
    var groups = {
      todos: all,
      curso: all.filter(function (r) { return r.status === "nueva" || r.status === "aceptada"; }),
      finalizados: all.filter(function (r) { return r.status === "completada" || r.status === "rechazada"; })
    };
    var tabs = [["todos", "Todos (" + all.length + ")"], ["curso", "En curso"], ["finalizados", "Finalizados"]].map(function (t) {
      return '<button type="button" class="tab" data-tab="' + t[0] + '" aria-pressed="' + (buyerTab === t[0]) + '">' + t[1] + "</button>";
    }).join("");
    var list = groups[buyerTab];
    var body = list.length ? '<div class="grid cols-3">' + list.map(orderCard).join("") + "</div>"
      : '<div class="empty"><h3>' + (all.length ? "No hay pedidos en esta lista" : "Aún no has enviado solicitudes") + '</h3><p class="muted">Explora el catálogo y envía tu primera solicitud.</p><a class="btn btn-primary" href="#/catalogo">Ver productos</a></div>';
    return '<div class="page-head"><h1>Mis pedidos</h1><p>Consulta el estado de tus compras y coordina con cada productor.</p></div>' + flashHtml() +
      '<div class="tabs" role="group" aria-label="Filtrar pedidos">' + tabs + "</div>" + body +
      '<section class="help-box"><h2>¿Tienes alguna duda?</h2><p>Contacta al productor desde tu pedido para acordar la entrega o resolver preguntas.</p></section>';
  }

  // Tarjeta de solicitud recibida (productor)
  function requestCard(r) {
    var phone = r.buyerPhone;
    var buttons = "";
    if (r.status === "nueva") buttons = '<button class="btn btn-buy btn-sm" data-action="request" data-op="aceptar" data-id="' + esc(r.id) + '">Aceptar</button><button class="btn btn-outline-danger btn-sm" data-action="request" data-op="rechazar" data-id="' + esc(r.id) + '">Rechazar</button>';
    else {
      if (r.status === "aceptada" && phone) buttons += '<a class="btn btn-buy btn-sm" href="https://wa.me/57' + esc(phone) + '" target="_blank" rel="noopener">Contactar</a>';
      buttons += '<button type="button" class="btn btn-secondary btn-sm" data-action="toggle" data-target="more-' + esc(r.id) + '" aria-expanded="false" aria-controls="more-' + esc(r.id) + '">Ver pedido</button>';
    }
    var foot = { nueva: "Recibida " + timeAgo(r.createdAt), aceptada: "Aceptada " + whenLabel(r.updatedAt), completada: "Completada " + whenLabel(r.updatedAt), rechazada: "Rechazada " + whenLabel(r.updatedAt) }[r.status];
    var contact = phone ? '<div class="row"><a class="btn btn-secondary btn-sm" href="tel:+57' + esc(phone) + '">Llamar ' + esc(phone) + '</a><a class="btn btn-secondary btn-sm" href="https://wa.me/57' + esc(phone) + '" target="_blank" rel="noopener">WhatsApp</a></div>' : "";
    return '<article class="order" aria-label="Solicitud ' + esc(r.id) + '"><div class="top"><span>Solicitud #' + esc(r.id) + demoBadge(r.demo) + "</span>" + statusPill(r.status) + "</div>" +
      '<div class="who-row">' + avatar(r.buyerName) + "<div><strong>" + esc(r.buyerName) + '</strong><span class="sub">Comprador · ' + esc(r.buyerLocation) + "</span></div></div>" +
      '<dl class="kv"><div><dt>Producto</dt><dd>' + esc(r.productName) + "</dd></div><div><dt>Cantidad solicitada</dt><dd>" + qty(r.quantity) + " " + esc(r.unit) + "</dd></div>" +
      "<div><dt>Fecha de solicitud</dt><dd>" + dateShort(r.createdAt) + "</dd></div></dl>" +
      '<p class="quote' + (r.note ? "" : " none") + '">' + (r.note ? "“" + esc(r.note) + "”" : "Sin nota del comprador.") + "</p>" +
      '<div class="btns">' + buttons + "</div>" +
      '<div class="more" id="more-' + esc(r.id) + '" hidden><div><strong>Enviada:</strong> ' + dateShort(r.createdAt) + " (" + timeAgo(r.createdAt) + ")</div>" + contact + "</div>" +
      '<p class="foot">' + foot + " · Total: " + cop(r.total) + "</p></article>";
  }
  function followActions(r) {
    var phone = r.buyerPhone;
    return '<div class="follow">' +
      (phone ? '<a class="btn btn-secondary btn-block" href="https://wa.me/57' + esc(phone) + '" target="_blank" rel="noopener">Contactar al comprador</a>' : "") +
      '<button type="button" class="btn btn-secondary btn-block" data-action="soon" data-msg="Registrar la confirmación de pago aún no está disponible en este MVP: el pago se acuerda directamente con el comprador.">Registrar confirmación de pago</button>' +
      '<button type="button" class="btn btn-buy btn-block" data-action="request" data-op="completar" data-id="' + esc(r.id) + '">Marcar completada</button>' +
      '<p>Marca la compra como completada cuando hayas confirmado el pago y la entrega.</p></div>';
  }
  function acceptedItem(r) { return "<div>" + requestCard(r) + (r.status === "aceptada" ? followActions(r) : "") + "</div>"; }

  function viewDashboard() {
    var u = S.currentUser();
    if (!u) return redirectLogin("/panel");
    if (u.role !== "productor") return notFound("Esta sección es para productores.");
    var mine = S.listProducts({ producerId: u.id });
    var reqs = S.listRequestsForProducer();
    var nuevas = reqs.filter(function (r) { return r.status === "nueva"; });
    var productsHtml = mine.length
      ? '<div class="stack">' + mine.map(function (p) {
        return '<div class="row-card row between"><span class="row" style="flex-wrap:nowrap"><img src="' + esc(thumbSrc(p)) + '" alt="" width="48" height="40" style="width:48px;height:40px;object-fit:cover;border-radius:8px"><span><strong>' + esc(p.name) + "</strong>" + demoBadge(p.demo) + '<br><span class="muted small">' + esc(catLabel(p.category)) + " · " + cop(p.price) + " / " + esc(p.unit) + '</span></span></span><span class="row"><a class="btn btn-secondary btn-sm" href="#/producto/' + esc(p.id) + '">Ver</a><button class="btn btn-outline-danger btn-sm" data-action="delete-product" data-id="' + esc(p.id) + '" aria-label="Eliminar ' + esc(p.name) + '">Eliminar</button></span></div>';
      }).join("") + "</div>"
      : '<div class="empty"><h3>Aún no has publicado productos</h3><p class="muted">Publicar toma pocos pasos: nombre, categoría, precio y, si quieres, una foto.</p><a class="btn btn-primary" href="#/publicar">Publicar mi primer producto</a></div>';
    var latest = reqs.slice(0, 2);
    return flashHtml() +
      '<div class="owner-head"><div><h1>Hola, ' + esc(u.name.split(" ")[0]) + "</h1><p>" + esc(u.farm) + " · " + esc(u.location) + demoBadge(u.demo) + '</p><p class="muted xs">Tu cosecha cuenta con nuevas oportunidades.</p></div>' +
      '<a class="btn btn-primary" href="#/publicar">+ Publicar producto</a></div>' +
      '<div class="stats"><div class="stat"><h2>Mis productos</h2><div class="big"><span class="n">' + mine.length + "</span></div><p>Productos publicados</p></div>" +
      '<div class="stat attn"><h2>Solicitudes</h2><div class="big"><span class="n">' + nuevas.length + "</span> " + (nuevas.length === 1 ? "nueva" : "nuevas") + "</div><p>Por responder</p></div></div>" +
      '<h2 class="section-title" style="margin-top:0">Últimas solicitudes</h2><p class="small">Responde a tus compradores y acuerda los detalles de entrega.</p>' +
      (latest.length ? '<div class="grid cols-2">' + latest.map(requestCard).join("") + "</div>" : '<div class="empty"><p class="muted" style="margin:0">Cuando un comprador te envíe una solicitud, aparecerá aquí.</p></div>') +
      '<p style="margin-top:20px"><a class="btn btn-secondary" href="#/solicitudes">Ver todas las solicitudes</a></p>' +
      '<section class="my-products" style="margin-top:36px"><h2 class="section-title" style="margin-top:0">Mis productos</h2>' + productsHtml + "</section>";
  }

  var producerTab = "nueva";
  function viewReceived() {
    var u = S.currentUser();
    if (!u) return redirectLogin("/solicitudes");
    if (u.role !== "productor") return notFound("Esta sección es para productores.");
    var reqs = S.listRequestsForProducer();
    function of(st) { return reqs.filter(function (r) { return r.status === st; }); }
    var tabs = [["nueva", "Nuevas (" + of("nueva").length + ")"], ["aceptada", "Aceptadas"], ["completada", "Completadas"], ["rechazada", "Rechazadas"]].map(function (t) {
      return '<button type="button" class="tab" data-ptab="' + t[0] + '" aria-pressed="' + (producerTab === t[0]) + '">' + t[1] + "</button>";
    }).join("");
    function col(title, list, withFollow, emptyMsg) {
      return "<section><h2>" + title + "</h2>" + (list.length ? '<div class="stack">' + list.map(withFollow ? acceptedItem : function (r) { return requestCard(r); }).join("") + "</div>" : '<div class="empty"><p class="muted" style="margin:0">' + emptyMsg + "</p></div>") + "</section>";
    }
    var body;
    if (producerTab === "nueva") {
      body = '<div class="board">' + col("Nuevas · Por responder", of("nueva"), false, "No tienes solicitudes nuevas por responder.") +
        col("Aceptada · En seguimiento", of("aceptada"), true, "Aún no hay solicitudes aceptadas.") + "</div>";
    } else {
      var titles = { aceptada: "Aceptadas · En seguimiento", completada: "Completadas", rechazada: "Rechazadas" };
      var list = of(producerTab);
      body = '<section><h2>' + titles[producerTab] + "</h2>" + (list.length ? '<div class="grid cols-2">' + list.map(producerTab === "aceptada" ? acceptedItem : function (r) { return requestCard(r); }).join("") + "</div>" : '<div class="empty"><p class="muted" style="margin:0">No hay solicitudes en este estado.</p></div>') + "</section>";
    }
    return '<div class="page-head"><h1>Solicitudes recibidas</h1><p>Gestiona las compras y mantén informados a tus compradores.</p></div>' + flashHtml() +
      '<div class="tabs" role="group" aria-label="Filtrar solicitudes por estado">' + tabs + "</div>" + body;
  }

  function photoSlot(src) {
    return src ? '<div class="photo-slot filled"><img src="' + esc(src) + '" alt="Vista previa de la fotografía"></div>'
      : '<div class="photo-slot"><div>' + ico("camera") + "Aún no hay foto</div></div>";
  }
  function viewPublish(errors, values) {
    var u = S.currentUser();
    if (!u) return redirectLogin("/publicar");
    if (u.role !== "productor") return notFound("Solo los productores pueden publicar productos.");
    values = values || { name: "", category: "", price: "", unit: "kg", minOrder: "1", description: "" };
    var cats = '<option value="">Elige una categoría</option>' + S.CATEGORIES.map(function (c) { return '<option value="' + c.id + '"' + (values.category === c.id ? " selected" : "") + ">" + esc(c.label) + "</option>"; }).join("");
    var units = S.UNITS.map(function (x) { return '<option value="' + x + '"' + (values.unit === x ? " selected" : "") + ">" + (x === "kg" ? "Kilogramo (kg)" : x) + "</option>"; }).join("");
    return '<div class="page-head"><h1>Publicar producto</h1><p>Dale a tu cosecha un lugar en AgriMarket.</p></div>' +
      '<form id="publish-form" novalidate><div class="pub-layout">' +
      '<section class="card" aria-labelledby="foto-t"><h2 id="foto-t" style="font-size:16px">Foto del producto</h2><div id="photo-preview">' + photoSlot(pendingPhoto) + "</div>" +
      '<input class="sr-only" id="photo" name="photo" type="file" accept="image/*" aria-label="Fotografía del producto" tabindex="-1">' +
      '<button type="button" class="btn btn-secondary btn-block" data-action="pick-photo" style="margin:14px 0">Tomar o subir foto</button>' +
      '<p class="small" style="margin-bottom:18px">Usa una foto clara y con buena luz. Formatos JPG o PNG.</p>' +
      "<h3>Una buena foto hace la diferencia</h3><p class=\"small muted\" style=\"margin:0\">Muestra el producto tal como lo recibirá el comprador: fresco, completo y sin filtros.</p></section>" +
      '<section class="card form">' + errorSummary(errors) +
      '<div class="field"><label for="name">Nombre del producto</label><input id="name" name="name" type="text" maxlength="' + S.LIMITS.name + '" required placeholder="Ej.: Zanahoria fresca" value="' + esc(values.name) + '"' + invalidAttrs("name", errors) + '><p class="hint" id="name-hint">Usa un nombre sencillo y fácil de buscar.</p>' + fieldError("name", errors) + "</div>" +
      '<div class="field"><label for="category">Categoría</label><select id="category" name="category" required' + invalidAttrs("category", errors) + ">" + cats + '</select><p class="hint" id="category-hint">Así los compradores lo encuentran al filtrar.</p>' + fieldError("category", errors) + "</div>" +
      '<div class="row-2"><div class="field"><label for="price">Precio (COP)</label><div class="input-prefix"><span aria-hidden="true">$</span><input id="price" name="price" type="number" inputmode="numeric" min="1" step="1" required placeholder="5.000" value="' + esc(values.price) + '"' + invalidAttrs("price", errors) + '></div><p class="hint" id="price-hint">Precio por unidad de venta.</p>' + fieldError("price", errors) + "</div>" +
      '<div class="field"><label for="unit">Unidad</label><select id="unit" name="unit"' + invalidAttrs("unit", errors) + ">" + units + '</select><p class="hint" id="unit-hint">kg, libra, bulto, caja o unidad.</p>' + fieldError("unit", errors) + "</div></div>" +
      '<div class="field"><label for="minOrder">Pedido mínimo (opcional)</label><input id="minOrder" name="minOrder" type="number" inputmode="decimal" min="0.01" step="any" value="' + esc(values.minOrder) + '"' + invalidAttrs("minOrder", errors) + '><p class="hint" id="minOrder-hint">No llevas inventario: aceptas o rechazas cada solicitud.</p>' + fieldError("minOrder", errors) + "</div>" +
      '<div class="field"><label for="description">Descripción (opcional)</label><textarea id="description" name="description" maxlength="' + S.LIMITS.description + '" placeholder="Ej.: Zanahoria cultivada en mi finca, cosechada esta semana."' + invalidAttrs("description", errors) + ">" + esc(values.description) + '</textarea><p class="hint" id="description-hint">Describe el origen y las condiciones de entrega.</p>' + fieldError("description", errors) + "</div>" +
      '<p class="small" style="margin:0">Se publicará en ' + esc(u.location) + ", con los datos de tu perfil.</p>" +
      '<button class="btn btn-primary btn-lg btn-block" type="submit">Publicar producto</button></section></div></form>';
  }

  var MUNICIPIOS = ["Tunja", "Duitama", "Sogamoso", "Chiquinquirá", "Paipa", "Villa de Leyva", "Ventaquemada", "Samacá", "Nobsa", "Tibasosa", "Ráquira", "Úmbita", "Turmequé", "Soatá", "Garagoa", "Moniquirá", "Muzo", "Puerto Boyacá"].map(function (m) { return m + ", Boyacá"; });
  var OTRO = "__otro";

  function authArt(title, kind) {
    return '<div class="auth-art"><img src="assets/img/zanahoria.jpg" alt="Cajón de madera con zanahorias frescas recién cosechadas" width="450" height="286"><h2>' + title + "</h2>" +
      "<p>Conecta con productores locales, acuerda tu compra y lleva lo mejor del campo a tu mesa.</p>" +
      '<p class="tags">Productos frescos · Trato directo · Conexión local</p></div>';
  }
  function passwordField(label) {
    return '<div class="field"><label for="password">Contraseña</label><input id="password" type="password" autocomplete="off" placeholder="••••••" aria-describedby="password-hint"><p class="hint" id="password-hint">Modo demostración: la contraseña aún no se guarda ni se verifica.</p></div>';
  }

  function viewLogin(errors, next) {
    var demo = S.listDemoUsers().map(function (d) {
      return '<button type="button" class="btn btn-secondary btn-block btn-sm" data-action="demo-login" data-id="' + esc(d.id) + '" data-next="' + esc(next || "") + '">Entrar como ' + esc(d.name) + " (" + esc(d.role) + ")</button>";
    }).join("");
    return '<div class="auth">' + authArt("Qué bueno tenerte de vuelta.") + "<div>" +
      '<form class="auth-card form" id="login-form" data-next="' + esc(next || "") + '" novalidate><div><h1>Ingresa a AgriMarket</h1><p class="lead muted" style="margin:0">Tus productos y pedidos, en un solo lugar.</p></div>' + errorSummary(errors) +
      '<div class="field"><label for="phone">Celular</label><input id="phone" name="phone" type="tel" inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="Ej.: 300 123 4567"' + invalidAttrs("phone", errors) + '><p class="hint" id="phone-hint">Usa tu número de celular de 10 dígitos.</p>' + fieldError("phone", errors) + "</div>" +
      passwordField() +
      '<p style="margin:0"><button type="button" class="link-btn" data-action="soon" data-msg="Recuperar la contraseña no está disponible en el modo demostración.">¿Olvidaste tu contraseña?</button></p>' +
      '<button class="btn btn-primary btn-lg btn-block" type="submit">Ingresar</button><p class="foot-link" style="margin:0">¿No tienes cuenta? <a href="#/registro">Regístrate</a></p></form>' +
      '<section class="demo-box"><h2>Probar con datos de ejemplo</h2><p class="muted small">Perfiles de demostración para recorrer el flujo sin crear cuenta.</p><div class="stack">' + demo + "</div></section></div></div>";
  }

  function viewRegister(errors, values, preRole) {
    values = values || { role: preRole === "comprador" ? "comprador" : "productor", name: "", phone: "", location: "", farm: "" };
    var loc = values.location || "";
    var isOther = loc && MUNICIPIOS.indexOf(loc) === -1;
    var opts = '<option value="">Selecciona tu municipio</option>' + MUNICIPIOS.map(function (m) { return '<option value="' + esc(m) + '"' + (loc === m ? " selected" : "") + ">" + esc(m) + "</option>"; }).join("") +
      '<option value="' + OTRO + '"' + (isOther ? " selected" : "") + ">Otro municipio…</option>";
    return '<div class="auth">' + authArt("Una comunidad que crece contigo.") +
      '<form class="auth-card form" id="register-form" novalidate><div><h1>Crea tu cuenta</h1><p class="lead muted" style="margin:0">Elige tu rol y comienza a cosechar.</p></div>' + errorSummary(errors) +
      '<fieldset class="field"><legend>Quiero usar AgriMarket como</legend><div class="segmented" role="radiogroup" aria-describedby="role-hint">' +
      '<label><input type="radio" name="role" value="productor"' + (values.role === "productor" ? " checked" : "") + ">Productor</label>" +
      '<label><input type="radio" name="role" value="comprador"' + (values.role === "comprador" ? " checked" : "") + ">Comprador</label></div><span id=\"role-hint\" class=\"sr-only\">Elige una opción</span>" + fieldError("role", errors) + "</fieldset>" +
      '<div class="field"><label for="name">Nombre completo</label><input id="name" name="name" type="text" autocomplete="name" placeholder="Ej.: Ana Martínez" value="' + esc(values.name) + '"' + invalidAttrs("name", errors) + '><p class="hint" id="name-hint">Como aparece en tu documento.</p>' + fieldError("name", errors) + "</div>" +
      '<div class="field"><label for="phone">Celular</label><input id="phone" name="phone" type="tel" inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="Ej.: 300 123 4567" value="' + esc(values.phone) + '"' + invalidAttrs("phone", errors) + '><p class="hint" id="phone-hint">Usa un número de celular de 10 dígitos.</p>' + fieldError("phone", errors) + "</div>" +
      '<div class="field"><label for="location">Municipio / vereda</label><select id="location" name="location"' + invalidAttrs("location", errors) + ">" + opts + "</select>" +
      '<input id="location-other" name="locationOther" type="text" placeholder="Ej.: Silvania, Cundinamarca" aria-label="Municipio y departamento" style="margin-top:8px" value="' + esc(isOther ? loc : "") + '"' + (isOther ? "" : " hidden") + '><p class="hint" id="location-hint">Se muestra en tus productos o solicitudes.</p>' + fieldError("location", errors) + "</div>" +
      '<div class="field" id="farm-field"' + (values.role === "productor" ? "" : " hidden") + '><label for="farm">Nombre de la finca (opcional)</label><input id="farm" name="farm" type="text" maxlength="' + S.LIMITS.farm + '" value="' + esc(values.farm) + '"' + invalidAttrs("farm", errors) + '><p class="hint" id="farm-hint">Si lo dejas vacío usaremos tu nombre.</p>' + fieldError("farm", errors) + "</div>" +
      passwordField() +
      '<button class="btn btn-primary btn-lg btn-block" type="submit">Crear cuenta</button>' +
      '<p class="foot-link" style="margin:0">¿Ya tienes cuenta? <a href="#/ingresar">Ingresar</a></p><hr><p class="legal">Al crear tu cuenta aceptas los términos de uso y la política de privacidad.</p></form></div>';
  }

  function notFound(msg) {
    return '<div class="empty"><h1>' + esc(msg || "No encontramos esta página") + '</h1><p><a class="btn btn-primary" href="#/catalogo">Ir al catálogo</a></p></div>';
  }
  function redirectLogin(next) { setTimeout(function () { go("/ingresar?next=" + encodeURIComponent(next)); }, 0); return '<div class="loading" role="status">Necesitas ingresar para ver esta página…</div>'; }
  function flashHtml() { if (!flash) return ""; var f = flash; flash = null; return '<div class="alert alert-ok" role="status">' + esc(f) + "</div>"; }

  // ---------- render ----------
  function render() {
    var route = parseHash();
    var seg = route.segments;
    var html, title = "AgriMarket";
    closeMenu();
    switch (seg[0] || "") {
      case "": html = viewHome(); break;
      case "catalogo": html = viewCatalog(); title = "Catálogo"; break;
      case "como-funciona": html = viewHow(); title = "Cómo funciona"; break;
      case "producto": html = viewProduct(seg[1]); title = "Producto"; break;
      case "solicitar": html = viewRequestForm(seg[1]); title = "Solicitar compra"; break;
      case "mis-pedidos": html = viewMyOrders(); title = "Mis pedidos"; break;
      case "panel": html = viewDashboard(); title = "Mi panel"; break;
      case "solicitudes": html = viewReceived(); title = "Solicitudes"; break;
      case "publicar": html = viewPublish(); title = "Publicar producto"; break;
      case "ingresar": html = viewLogin(null, route.query.next); title = "Ingresar"; break;
      case "registro": html = viewRegister(null, null, route.query.rol); title = "Registro"; break;
      default: html = notFound(); title = "No encontrado";
    }
    if (seg[0] !== "publicar") pendingPhoto = null;
    main.innerHTML = html;
    document.title = title + " · AgriMarket";
    renderNav(route);
    if (!render.initial) { main.focus({ preventScroll: true }); window.scrollTo(0, 0); }
    render.initial = false;
  }
  render.initial = true;

  function rerender() { var y = window.scrollY; main.innerHTML = ""; render(); window.scrollTo(0, y); }

  // ---------- eventos ----------
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-action],[data-cat],[data-tab],[data-ptab],[data-homecat]");
    if (!menuEl.hidden && !e.target.closest("#menu") && !(t && t.getAttribute("data-action") === "menu")) closeMenu();
    if (!t) return;
    if (t.hasAttribute("data-homecat")) { catalogFilter.category = t.getAttribute("data-homecat"); return; }
    if (t.hasAttribute("data-cat")) {
      var c = t.getAttribute("data-cat");
      catalogFilter.category = catalogFilter.category === c ? "" : c;
      main.querySelectorAll("[data-cat]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-cat") === catalogFilter.category)); });
      document.getElementById("results").innerHTML = resultsHtml();
      return;
    }
    if (t.hasAttribute("data-tab")) { buyerTab = t.getAttribute("data-tab"); rerender(); return; }
    if (t.hasAttribute("data-ptab")) { producerTab = t.getAttribute("data-ptab"); rerender(); return; }
    var action = t.getAttribute("data-action");
    if (action === "menu") { openMenu(t); return; }
    if (action === "back") { if (history.length > 1) history.back(); else go("/"); return; }
    if (action === "logout") { S.logout(); closeMenu(); toast("Sesión cerrada."); go("/"); render(); return; }
    if (action === "soon") { toast(t.getAttribute("data-msg") || "Esta opción aún no está disponible en el MVP."); return; }
    if (action === "pick-photo") { document.getElementById("photo").click(); return; }
    if (action === "toggle") {
      var box = document.getElementById(t.getAttribute("data-target"));
      var open = box.hidden;
      box.hidden = !open;
      t.setAttribute("aria-expanded", String(open));
      t.textContent = open ? "Ocultar pedido" : "Ver pedido";
      return;
    }
    if (action === "step") {
      var inp = document.getElementById("quantity");
      var prod = S.getProduct(inp.closest("form").getAttribute("data-product"));
      var n = (Number(inp.value) || 0) + Number(t.getAttribute("data-dir"));
      if (prod && n < prod.minOrder) n = prod.minOrder;
      inp.value = String(Math.round(n * 100) / 100);
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    if (action === "clear-filters") { catalogFilter = { q: "", category: "" }; render(); return; }
    if (action === "demo-login") {
      var r = S.loginAs(t.getAttribute("data-id"));
      if (r.ok) { var next = t.getAttribute("data-next"); go(next || (r.user.role === "productor" ? "/panel" : "/catalogo")); toast("Ingresaste como " + r.user.name + " (demostración)."); }
      return;
    }
    if (action === "request") {
      var res = S.updateRequest(t.getAttribute("data-id"), t.getAttribute("data-op"));
      if (!res.ok) { toast(res.errors._global || "No se pudo actualizar."); rerender(); return; }
      var msg = { aceptar: "Solicitud aceptada. El comprador verá el nuevo estado.", rechazar: "Solicitud rechazada.", completar: "Solicitud marcada como completada." }[t.getAttribute("data-op")];
      toast(msg); rerender(); renderNav(parseHash()); return;
    }
    if (action === "delete-product") {
      if (!window.confirm("¿Eliminar este producto del catálogo? Las solicitudes ya recibidas se conservan.")) return;
      var d = S.deleteProduct(t.getAttribute("data-id"));
      toast(d.ok ? "Producto eliminado." : d.errors._global); rerender(); return;
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !menuEl.hidden) { closeMenu(); }
  });

  main.addEventListener("input", function (e) {
    if (e.target.id === "q") {
      catalogFilter.q = e.target.value;
      document.getElementById("results").innerHTML = resultsHtml();
    } else if (e.target.id === "quantity") {
      var form = e.target.closest("form");
      var p = S.getProduct(form.getAttribute("data-product"));
      var n = Number(e.target.value);
      document.getElementById("total").textContent = cop(p && n > 0 ? p.price * n : 0);
      document.getElementById("res-qty").textContent = p ? qty(n > 0 ? n : 0) + " " + p.unit : "";
    }
  });

  main.addEventListener("change", function (e) {
    if (e.target.name === "role" && document.getElementById("farm-field")) {
      document.getElementById("farm-field").hidden = e.target.value !== "productor";
    }
    if (e.target.id === "location") {
      var other = document.getElementById("location-other");
      other.hidden = e.target.value !== OTRO;
      if (!other.hidden) other.focus();
    }
    if (e.target.id === "photo") handlePhoto(e.target);
  });

  function handlePhoto(input) {
    var preview = document.getElementById("photo-preview");
    var file = input.files && input.files[0];
    pendingPhoto = null;
    preview.innerHTML = photoSlot(null);
    if (!file) return;
    if (!/^image\//.test(file.type)) { preview.insertAdjacentHTML("beforeend", '<p class="error" role="alert">Elige un archivo de imagen.</p>'); input.value = ""; return; }
    var reader = new FileReader();
    reader.onerror = function () { preview.insertAdjacentHTML("beforeend", '<p class="error" role="alert">No se pudo leer la imagen.</p>'); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { preview.insertAdjacentHTML("beforeend", '<p class="error" role="alert">No se pudo abrir esa imagen. Prueba con otra.</p>'); };
      img.onload = function () {
        var max = 640, scale = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement("canvas");
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        pendingPhoto = c.toDataURL("image/jpeg", 0.7);
        preview.innerHTML = photoSlot(pendingPhoto);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  main.addEventListener("submit", function (e) {
    var form = e.target;
    e.preventDefault();
    var data = formData(form);
    if (form.id === "home-search") {
      catalogFilter.q = data.q || ""; catalogFilter.category = "";
      go("/catalogo");
    } else if (form.id === "search-form") {
      return;
    } else if (form.id === "register-form") {
      if (data.location === OTRO) data.location = data.locationOther || "";
      var r = S.registerUser(data);
      if (!r.ok) { main.innerHTML = viewRegister(r.errors, data); focusFirstError(); return; }
      toast("Cuenta creada (modo demostración).");
      go(r.user.role === "productor" ? "/panel" : "/catalogo");
    } else if (form.id === "login-form") {
      var l = S.loginByPhone(data.phone);
      if (!l.ok) { main.innerHTML = viewLogin(l.errors, form.getAttribute("data-next")); var p = document.getElementById("phone"); p.value = data.phone; focusFirstError(); return; }
      toast("Bienvenido, " + l.user.name.split(" ")[0] + ".");
      go(form.getAttribute("data-next") || (l.user.role === "productor" ? "/panel" : "/catalogo"));
    } else if (form.id === "publish-form") {
      data.photo = pendingPhoto;
      var pr = S.createProduct(data);
      if (!pr.ok) { main.innerHTML = viewPublish(pr.errors, data); focusFirstError(); return; }
      pendingPhoto = null;
      flash = "Producto publicado: «" + pr.product.name + "» ya aparece en el catálogo.";
      go("/panel");
    } else if (form.id === "request-form") {
      data.productId = form.getAttribute("data-product");
      var rq = S.createRequest(data);
      if (!rq.ok) { main.innerHTML = viewRequestForm(data.productId, rq.errors, data); focusFirstError(); return; }
      flash = "Solicitud " + rq.request.id + " enviada. El productor la revisará y te contactará; mientras tanto puedes ver su estado aquí.";
      buyerTab = "todos";
      go("/mis-pedidos");
    }
  });

  document.getElementById("reset-demo").addEventListener("click", function () {
    if (!window.confirm("Esto borra los datos guardados en este navegador y restaura los datos de ejemplo. ¿Continuar?")) return;
    try { S.resetDemo(); S.logout(); toast("Datos de demostración restablecidos."); go("/"); render(); } catch (err) { toast(err.message); }
  });

  window.addEventListener("hashchange", render);

  // ---------- arranque ----------
  var info = S.init();
  if (!info.persistent) {
    var warn = document.createElement("div");
    warn.className = "alert alert-warn";
    warn.setAttribute("role", "status");
    warn.style.cssText = "max-width:1136px;margin:16px auto 0";
    warn.textContent = "Tu navegador bloquea el almacenamiento local: los datos se perderán al recargar la página.";
    document.body.insertBefore(warn, document.querySelector(".site-header"));
  }
  render();
})();
