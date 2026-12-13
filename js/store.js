/*
 * AgriMarket MVP - capa de datos y reglas de negocio.
 *
 * Persistencia: localStorage del navegador (solo este dispositivo y navegador).
 * NO es una base de datos compartida: lo que registre un productor en un
 * navegador no lo ve un comprador en otro. Sirve para demostrar el flujo.
 *
 * Seguridad: no se guardan contraseñas. El "inicio de sesión" es un modo de
 * demostración que identifica al usuario por su celular (ver README).
 *
 * El archivo funciona en el navegador (window.AgriStore) y en Node (tests).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AgriStore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var STORAGE_KEY = "agrimarket.mvp.v1";

  // Categorías: RN 04 lista hortalizas, frutas y granos; la pantalla de catálogo
  // del prototipo añade tubérculos. Se incluyen las cuatro (decisión por confirmar).
  var CATEGORIES = [
    { id: "hortalizas", label: "Hortalizas" },
    { id: "frutas", label: "Frutas" },
    { id: "tuberculos", label: "Tubérculos" },
    { id: "granos", label: "Granos" }
  ];
  var UNITS = ["kg", "libra", "bulto", "caja", "unidad"];

  // Estados (RN 12): nueva, aceptada, completada. Rechazada es el resultado de
  // rechazar una solicitud nueva (RN 13).
  var STATUS = {
    nueva: "Nueva",
    aceptada: "Aceptada",
    rechazada: "Rechazada",
    completada: "Completada"
  };

  var LIMITS = { name: 60, description: 400, note: 300, farm: 60, location: 80, maxPrice: 100000000, maxQty: 100000 };

  function StorageError(msg) { this.message = msg; this.name = "StorageError"; }

  var memoryBackend = (function () {
    var data = {};
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
      setItem: function (k, v) { data[k] = String(v); },
      removeItem: function (k) { delete data[k]; }
    };
  })();

  var backend = memoryBackend;
  var state = null;
  var usingMemory = true;

  function pickBackend(custom) {
    if (custom) { usingMemory = false; return custom; }
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("__agri_probe", "1");
        localStorage.removeItem("__agri_probe");
        usingMemory = false;
        return localStorage;
      }
    } catch (e) { /* almacenamiento bloqueado */ }
    usingMemory = true;
    return memoryBackend;
  }

  function uid(prefix) {
    return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function nowIso() { return new Date().toISOString(); }

  function save() {
    try {
      backend.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      throw new StorageError("No se pudo guardar: el almacenamiento del navegador está lleno o bloqueado. Prueba con una foto más pequeña.");
    }
  }

  function emptyState() {
    return { version: 1, users: [], products: [], requests: [], sessionUserId: null, seq: { request: 0 } };
  }

  function daysAgo(n, hours) {
    return new Date(Date.now() - n * 86400000 - (hours || 0) * 3600000).toISOString();
  }

  // ---- Datos de demostración (todos marcados con demo: true) -------------
  function seedDemo(s) {
    var jose = { id: "u_demo_jose", role: "productor", name: "José Martínez", phone: "3000000001", farm: "Finca La Esperanza", location: "Silvania, Cundinamarca", demo: true, createdAt: daysAgo(30) };
    var rosa = { id: "u_demo_rosa", role: "productor", name: "Rosa Pérez", phone: "3000000002", farm: "Finca Los Naranjos", location: "Fusagasugá, Cundinamarca", demo: true, createdAt: daysAgo(28) };
    var mariana = { id: "u_demo_mariana", role: "comprador", name: "Mariana Franca", phone: "3000000003", farm: "", location: "Bogotá, Cundinamarca", demo: true, createdAt: daysAgo(20) };
    s.users.push(jose, rosa, mariana);

    function p(id, owner, name, category, price, unit, minOrder, description, ago) {
      s.products.push({ id: id, producerId: owner.id, name: name, category: category, price: price, unit: unit, minOrder: minOrder, description: description, photo: null, demo: true, createdAt: daysAgo(ago) });
    }
    p("p_demo_1", jose, "Tomate chonto", "hortalizas", 3200, "kg", 2, "Tomate de huerta, cosechado esta semana. Ideal para ensaladas y salsas.", 6);
    p("p_demo_2", jose, "Cebolla larga", "hortalizas", 2500, "unidad", 1, "Atados frescos de cebolla larga, sin agroquímicos de síntesis.", 5);
    p("p_demo_3", jose, "Papa pastusa", "tuberculos", 1800, "kg", 5, "Papa pastusa de la vereda, buena para sopas y puré.", 4);
    p("p_demo_4", jose, "Maíz amarillo", "granos", 2900, "kg", 3, "Maíz seco, desgranado y listo para moler.", 3);
    p("p_demo_5", rosa, "Fresa", "frutas", 7500, "caja", 1, "Caja de fresa de 500 g, madura y dulce.", 5);
    p("p_demo_6", rosa, "Mora de Castilla", "frutas", 6000, "kg", 1, "Mora fresca, cosecha de la mañana.", 3);
    p("p_demo_7", rosa, "Fríjol cargamanto", "granos", 8200, "kg", 2, "Fríjol cargamanto seco, grano grande.", 2);
    p("p_demo_8", rosa, "Zanahoria", "hortalizas", 2100, "kg", 2, "Zanahoria criolla, lavada y lista para cocinar.", 1);

    function r(n, prod, buyer, qty, note, status, ago) {
      var pr = s.products.filter(function (x) { return x.id === prod; })[0];
      s.requests.push({
        id: "SOL-" + String(n).padStart(4, "0"), productId: pr.id, productName: pr.name, unit: pr.unit, unitPrice: pr.price,
        producerId: pr.producerId, buyerId: buyer.id, buyerName: buyer.name, buyerLocation: buyer.location,
        quantity: qty, note: note, status: status, demo: true, createdAt: daysAgo(ago), updatedAt: daysAgo(ago)
      });
    }
    r(1, "p_demo_1", mariana, 4, "¿Pueden tenerlo listo para el fin de semana?", "nueva", 0, 2);
    r(2, "p_demo_3", mariana, 10, "", "aceptada", 1);
    r(3, "p_demo_8", mariana, 3, "Gracias.", "rechazada", 2);
    s.seq.request = 3;
  }

  // ---- Inicialización ---------------------------------------------------
  function init(customBackend) {
    backend = pickBackend(customBackend);
    var raw = null;
    try { raw = backend.getItem(STORAGE_KEY); } catch (e) { raw = null; }
    state = null;
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && Array.isArray(parsed.users) && Array.isArray(parsed.products) && Array.isArray(parsed.requests)) state = parsed;
      } catch (e) { state = null; }
    }
    if (!state) {
      state = emptyState();
      seedDemo(state);
      try { save(); } catch (e) { /* sigue en memoria */ }
    }
    return { persistent: !usingMemory };
  }

  function resetDemo() {
    state = emptyState();
    seedDemo(state);
    save();
  }

  function isPersistent() { return !usingMemory; }

  // ---- Sesión (modo demostración, sin contraseña) -------------------------
  function findUser(id) { return state.users.filter(function (u) { return u.id === id; })[0] || null; }
  function currentUser() { return state.sessionUserId ? findUser(state.sessionUserId) : null; }
  function listDemoUsers() { return state.users.filter(function (u) { return u.demo; }); }

  function cleanText(v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim(); }

  function registerUser(input) {
    var errors = {};
    var role = input && input.role;
    var name = cleanText(input && input.name);
    var phone = cleanText(input && input.phone).replace(/[\s-]/g, "");
    var location = cleanText(input && input.location);
    var farm = cleanText(input && input.farm);
    if (role !== "productor" && role !== "comprador") errors.role = "Elige si eres productor o comprador.";
    if (name.length < 3) errors.name = "Escribe tu nombre completo (mínimo 3 letras).";
    else if (name.length > LIMITS.name) errors.name = "El nombre es muy largo (máximo " + LIMITS.name + " caracteres).";
    if (!/^\d{10}$/.test(phone)) errors.phone = "El celular debe tener 10 dígitos, sin espacios.";
    else if (state.users.some(function (u) { return u.phone === phone; })) errors.phone = "Ese celular ya está registrado. Usa «Ingresar».";
    if (location.length < 3) errors.location = "Escribe tu municipio y departamento.";
    else if (location.length > LIMITS.location) errors.location = "La ubicación es muy larga.";
    if (role === "productor" && farm.length > LIMITS.farm) errors.farm = "El nombre de la finca es muy largo.";
    if (Object.keys(errors).length) return { ok: false, errors: errors };
    var user = { id: uid("u"), role: role, name: name, phone: phone, farm: role === "productor" ? (farm || "Finca de " + name.split(" ")[0]) : "", location: location, demo: false, createdAt: nowIso() };
    state.users.push(user);
    state.sessionUserId = user.id;
    try { save(); } catch (e) { state.users.pop(); state.sessionUserId = null; return { ok: false, errors: { _global: e.message } }; }
    return { ok: true, user: user };
  }

  function loginByPhone(phone) {
    var p = cleanText(phone).replace(/[\s-]/g, "");
    if (!/^\d{10}$/.test(p)) return { ok: false, errors: { phone: "El celular debe tener 10 dígitos." } };
    var user = state.users.filter(function (u) { return u.phone === p; })[0];
    if (!user) return { ok: false, errors: { phone: "No encontramos ese celular. Puedes crear una cuenta en «Registrarme»." } };
    state.sessionUserId = user.id;
    try { save(); } catch (e) { /* la sesión sigue en memoria */ }
    return { ok: true, user: user };
  }

  function loginAs(userId) {
    var user = findUser(userId);
    if (!user) return { ok: false, errors: { _global: "Usuario no encontrado." } };
    state.sessionUserId = user.id;
    try { save(); } catch (e) { /* idem */ }
    return { ok: true, user: user };
  }

  function logout() {
    state.sessionUserId = null;
    try { save(); } catch (e) { /* idem */ }
  }

  // ---- Productos -------------------------------------------------------
  function decorateProduct(p) {
    var producer = findUser(p.producerId);
    return Object.assign({}, p, {
      producer: producer ? { id: producer.id, name: producer.name, farm: producer.farm, location: producer.location, phone: producer.phone, demo: !!producer.demo } : null
    });
  }

  function normalize(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }

  function listProducts(filter) {
    filter = filter || {};
    var q = normalize(filter.q).trim();
    return state.products
      .filter(function (p) { return !filter.category || p.category === filter.category; })
      .filter(function (p) { return !filter.producerId || p.producerId === filter.producerId; })
      .filter(function (p) {
        if (!q) return true;
        var producer = findUser(p.producerId);
        var hay = normalize(p.name + " " + p.description + " " + (producer ? producer.farm + " " + producer.location : ""));
        return q.split(" ").every(function (word) { return hay.indexOf(word) !== -1; });
      })
      .sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; })
      .map(decorateProduct);
  }

  function getProduct(id) {
    var p = state.products.filter(function (x) { return x.id === id; })[0];
    return p ? decorateProduct(p) : null;
  }

  function validateProduct(input) {
    var errors = {};
    var name = cleanText(input.name);
    var description = cleanText(input.description);
    var price = Number(input.price);
    var minOrder = input.minOrder === "" || input.minOrder == null ? 1 : Number(input.minOrder);
    if (name.length < 2) errors.name = "Escribe el nombre del producto.";
    else if (name.length > LIMITS.name) errors.name = "El nombre es muy largo (máximo " + LIMITS.name + " caracteres).";
    if (!CATEGORIES.some(function (c) { return c.id === input.category; })) errors.category = "Elige una categoría.";
    if (input.price === "" || input.price == null || !isFinite(price) || price <= 0) errors.price = "Escribe un precio mayor que cero.";
    else if (price > LIMITS.maxPrice) errors.price = "El precio es demasiado alto.";
    if (UNITS.indexOf(input.unit) === -1) errors.unit = "Elige la unidad de venta.";
    if (!isFinite(minOrder) || minOrder <= 0) errors.minOrder = "El pedido mínimo debe ser mayor que cero.";
    else if (minOrder > LIMITS.maxQty) errors.minOrder = "El pedido mínimo es demasiado alto.";
    if (description.length > LIMITS.description) errors.description = "La descripción es muy larga (máximo " + LIMITS.description + " caracteres).";
    return { errors: errors, clean: { name: name, description: description, price: Math.round(price), minOrder: minOrder, category: input.category, unit: input.unit } };
  }

  function createProduct(input) {
    var user = currentUser();
    if (!user || user.role !== "productor") return { ok: false, errors: { _global: "Debes ingresar como productor para publicar productos." } };
    var v = validateProduct(input || {});
    if (Object.keys(v.errors).length) return { ok: false, errors: v.errors };
    var product = Object.assign({ id: uid("p"), producerId: user.id, photo: input.photo || null, demo: false, createdAt: nowIso() }, v.clean);
    state.products.push(product);
    try { save(); } catch (e) { state.products.pop(); return { ok: false, errors: { _global: e.message } }; }
    return { ok: true, product: decorateProduct(product) };
  }

  function deleteProduct(id) {
    var user = currentUser();
    var idx = -1;
    state.products.forEach(function (p, i) { if (p.id === id) idx = i; });
    if (idx === -1) return { ok: false, errors: { _global: "El producto ya no existe." } };
    if (!user || state.products[idx].producerId !== user.id) return { ok: false, errors: { _global: "Solo el productor dueño puede eliminar este producto." } };
    var removed = state.products.splice(idx, 1)[0];
    try { save(); } catch (e) { state.products.splice(idx, 0, removed); return { ok: false, errors: { _global: e.message } }; }
    return { ok: true };
  }

  // ---- Solicitudes de compra ----------------------------------------------
  function createRequest(input) {
    var user = currentUser();
    if (!user) return { ok: false, errors: { _global: "Inicia sesión como comprador para enviar una solicitud." } };
    if (user.role !== "comprador") return { ok: false, errors: { _global: "Solo los compradores pueden enviar solicitudes." } };
    var product = getProduct(input && input.productId);
    if (!product) return { ok: false, errors: { _global: "Este producto ya no está disponible." } };
    var errors = {};
    var qty = Number(input.quantity);
    var note = cleanText(input.note);
    if (input.quantity === "" || input.quantity == null || !isFinite(qty) || qty <= 0) errors.quantity = "Escribe una cantidad mayor que cero.";
    else if (qty > LIMITS.maxQty) errors.quantity = "La cantidad es demasiado alta.";
    else if (qty < product.minOrder) errors.quantity = "El pedido mínimo es " + product.minOrder + " " + product.unit + ".";
    else if (Math.round(qty * 100) !== qty * 100) errors.quantity = "Usa máximo dos decimales.";
    if (note.length > LIMITS.note) errors.note = "La nota es muy larga (máximo " + LIMITS.note + " caracteres).";
    if (Object.keys(errors).length) return { ok: false, errors: errors };
    state.seq.request += 1;
    var req = {
      id: "SOL-" + String(state.seq.request).padStart(4, "0"),
      productId: product.id, productName: product.name, unit: product.unit, unitPrice: product.price,
      producerId: product.producerId, buyerId: user.id, buyerName: user.name, buyerLocation: user.location,
      quantity: qty, note: note, status: "nueva", demo: false, createdAt: nowIso(), updatedAt: nowIso()
    };
    state.requests.push(req);
    try { save(); } catch (e) { state.requests.pop(); state.seq.request -= 1; return { ok: false, errors: { _global: e.message } }; }
    return { ok: true, request: decorateRequest(req) };
  }

  function decorateRequest(r) {
    var producer = findUser(r.producerId);
    var buyer = findUser(r.buyerId);
    return Object.assign({}, r, {
      total: Math.round(r.quantity * r.unitPrice),
      producerName: producer ? producer.name : "",
      farm: producer ? producer.farm : "",
      producerLocation: producer ? producer.location : "",
      producerPhone: producer ? producer.phone : "",
      buyerPhone: buyer ? buyer.phone : ""
    });
  }

  function listRequestsForProducer() {
    var user = currentUser();
    if (!user || user.role !== "productor") return [];
    return state.requests.filter(function (r) { return r.producerId === user.id; })
      .sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; }).map(decorateRequest);
  }

  function listRequestsForBuyer() {
    var user = currentUser();
    if (!user || user.role !== "comprador") return [];
    return state.requests.filter(function (r) { return r.buyerId === user.id; })
      .sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; }).map(decorateRequest);
  }

  // Transiciones permitidas (RN 13 y RN 14):
  //   nueva -> aceptada | rechazada ; aceptada -> completada
  var TRANSITIONS = { aceptar: ["nueva", "aceptada"], rechazar: ["nueva", "rechazada"], completar: ["aceptada", "completada"] };

  function updateRequest(id, action) {
    var user = currentUser();
    var t = TRANSITIONS[action];
    if (!t) return { ok: false, errors: { _global: "Acción no válida." } };
    var req = state.requests.filter(function (r) { return r.id === id; })[0];
    if (!req) return { ok: false, errors: { _global: "La solicitud no existe." } };
    if (!user || user.role !== "productor" || req.producerId !== user.id) return { ok: false, errors: { _global: "Solo el productor de este producto puede responder la solicitud." } };
    if (req.status !== t[0]) return { ok: false, errors: { _global: "Esta solicitud ya está en estado «" + STATUS[req.status] + "» y no admite esa acción." } };
    var previous = { status: req.status, updatedAt: req.updatedAt };
    req.status = t[1];
    req.updatedAt = nowIso();
    try { save(); } catch (e) { req.status = previous.status; req.updatedAt = previous.updatedAt; return { ok: false, errors: { _global: e.message } }; }
    return { ok: true, request: decorateRequest(req) };
  }

  function formatCOP(n) {
    return "$" + Math.round(n).toLocaleString("es-CO");
  }

  return {
    CATEGORIES: CATEGORIES, UNITS: UNITS, STATUS: STATUS, LIMITS: LIMITS,
    init: init, resetDemo: resetDemo, isPersistent: isPersistent,
    currentUser: currentUser, listDemoUsers: listDemoUsers, registerUser: registerUser,
    loginByPhone: loginByPhone, loginAs: loginAs, logout: logout,
    listProducts: listProducts, getProduct: getProduct, createProduct: createProduct, deleteProduct: deleteProduct,
    createRequest: createRequest, listRequestsForProducer: listRequestsForProducer,
    listRequestsForBuyer: listRequestsForBuyer, updateRequest: updateRequest,
    formatCOP: formatCOP, StorageKey: STORAGE_KEY
  };
});
