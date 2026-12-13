// Ejecutar con: node --test tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../js/store.js");

function fakeStorage() {
  const d = {};
  return { d, getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; } };
}
function fresh() { const st = fakeStorage(); S.init(st); return st; }

const validProduct = { name: "Lulo", category: "frutas", price: "5000", unit: "kg", minOrder: "1", description: "Lulo de la vereda" };

test("el primer arranque carga datos de ejemplo marcados como demo", () => {
  fresh();
  const all = S.listProducts();
  assert.ok(all.length >= 6);
  assert.ok(all.every((p) => p.demo === true));
  assert.ok(S.listDemoUsers().length >= 3);
});

test("registro valida campos y celular único", () => {
  fresh();
  assert.equal(S.registerUser({}).ok, false);
  const bad = S.registerUser({ role: "productor", name: "Ana", phone: "123", location: "" });
  assert.ok(bad.errors.phone && bad.errors.location);
  const dup = S.registerUser({ role: "comprador", name: "Otra Persona", phone: "3000000001", location: "Bogotá" });
  assert.match(dup.errors.phone, /ya está registrado/);
  const ok = S.registerUser({ role: "productor", name: "Ana Gómez", phone: "3110000000", location: "Silvania, Cundinamarca" });
  assert.equal(ok.ok, true);
  assert.equal(ok.user.demo, false);
  assert.equal(S.currentUser().id, ok.user.id);
});

test("no se guarda ninguna contraseña", () => {
  const st = fresh();
  S.registerUser({ role: "comprador", name: "Luis Ruiz", phone: "3120000000", location: "Bogotá", password: "secreto123" });
  assert.ok(!st.d[S.StorageKey].includes("secreto123"));
  assert.ok(!/password|contrase/i.test(st.d[S.StorageKey]));
});

test("solo un productor autenticado puede publicar; valida precio y categoría", () => {
  fresh();
  assert.equal(S.createProduct(validProduct).ok, false); // sin sesión
  S.loginAs("u_demo_mariana");
  assert.equal(S.createProduct(validProduct).ok, false); // comprador
  S.loginAs("u_demo_jose");
  const bad = S.createProduct({ name: "", category: "x", price: "-3", unit: "tonelada", minOrder: "0" });
  assert.deepEqual(Object.keys(bad.errors).sort(), ["category", "minOrder", "name", "price", "unit"]);
  assert.equal(S.createProduct({ ...validProduct, price: "abc" }).errors.price !== undefined, true);
  const ok = S.createProduct(validProduct);
  assert.equal(ok.ok, true);
  assert.equal(ok.product.demo, false);
  assert.equal(ok.product.producer.id, "u_demo_jose");
});

test("el producto publicado aparece en el catálogo y se puede buscar y filtrar", () => {
  fresh();
  S.loginAs("u_demo_jose");
  const { product } = S.createProduct(validProduct);
  assert.ok(S.listProducts().some((p) => p.id === product.id));
  assert.ok(S.listProducts({ q: "LULO" }).some((p) => p.id === product.id));
  assert.ok(S.listProducts({ category: "frutas" }).some((p) => p.id === product.id));
  assert.ok(!S.listProducts({ category: "granos" }).some((p) => p.id === product.id));
  assert.equal(S.listProducts({ q: "tomate" })[0].name, "Tomate chonto");
  assert.equal(S.listProducts({ q: "tomáte" }).length, 1); // ignora tildes
  assert.equal(S.listProducts({ q: "zzzz" }).length, 0);
});

test("solicitud: solo comprador, cantidad válida, nota opcional, estado inicial nueva", () => {
  fresh();
  assert.equal(S.createRequest({ productId: "p_demo_1", quantity: "3" }).ok, false); // sin sesión
  S.loginAs("u_demo_jose");
  assert.equal(S.createRequest({ productId: "p_demo_1", quantity: "3" }).ok, false); // productor
  S.loginAs("u_demo_mariana");
  for (const q of ["", "0", "-2", "abc", "1", "1000000", "2.555"]) {
    const r = S.createRequest({ productId: "p_demo_1", quantity: q });
    assert.equal(r.ok, false, "cantidad " + q);
    assert.ok(r.errors.quantity);
  }
  assert.equal(S.createRequest({ productId: "p_demo_1", quantity: "3", note: "x".repeat(301) }).errors.note !== undefined, true);
  assert.equal(S.createRequest({ productId: "no_existe", quantity: "3" }).ok, false);
  const ok = S.createRequest({ productId: "p_demo_1", quantity: "3.5", note: "  Para el sábado  " });
  assert.equal(ok.ok, true);
  const r = ok.request;
  assert.equal(r.status, "nueva");
  assert.equal(r.note, "Para el sábado");
  assert.equal(r.total, Math.round(3.5 * 3200));
  assert.match(r.id, /^SOL-\d{4}$/);
  assert.equal(r.producerId, "u_demo_jose");
  assert.equal(r.buyerId, "u_demo_mariana");
  assert.ok(r.createdAt);
});

test("flujo completo: publicar → solicitar → aceptar → completar → comprador ve estado", () => {
  fresh();
  S.loginAs("u_demo_rosa");
  const { product } = S.createProduct({ ...validProduct, name: "Uchuva" });
  S.logout();
  S.loginAs("u_demo_mariana");
  const { request } = S.createRequest({ productId: product.id, quantity: "2", note: "" });
  S.loginAs("u_demo_rosa");
  assert.equal(S.listRequestsForProducer().filter((r) => r.id === request.id)[0].status, "nueva");
  assert.equal(S.updateRequest(request.id, "completar").ok, false); // no se puede completar una nueva
  assert.equal(S.updateRequest(request.id, "aceptar").request.status, "aceptada");
  assert.equal(S.updateRequest(request.id, "rechazar").ok, false); // ya no es nueva
  assert.equal(S.updateRequest(request.id, "completar").request.status, "completada");
  S.loginAs("u_demo_mariana");
  assert.equal(S.listRequestsForBuyer().filter((r) => r.id === request.id)[0].status, "completada");
});

test("rechazar una solicitud nueva", () => {
  fresh();
  S.loginAs("u_demo_jose");
  const id = S.listRequestsForProducer().filter((r) => r.status === "nueva")[0].id;
  assert.equal(S.updateRequest(id, "rechazar").request.status, "rechazada");
});

test("un productor no puede responder solicitudes de otro ni un comprador modificar estados", () => {
  fresh();
  S.loginAs("u_demo_rosa");
  assert.equal(S.updateRequest("SOL-0001", "aceptar").ok, false); // SOL-0001 es de José
  S.loginAs("u_demo_mariana");
  assert.equal(S.updateRequest("SOL-0001", "aceptar").ok, false);
  assert.equal(S.updateRequest("SOL-0001", "borrar").ok, false);
});

test("cada rol solo ve sus propias solicitudes", () => {
  fresh();
  S.loginAs("u_demo_rosa");
  assert.ok(S.listRequestsForProducer().every((r) => r.producerId === "u_demo_rosa"));
  assert.equal(S.listRequestsForBuyer().length, 0);
  S.loginAs("u_demo_mariana");
  assert.equal(S.listRequestsForProducer().length, 0);
  assert.ok(S.listRequestsForBuyer().every((r) => r.buyerId === "u_demo_mariana"));
});

test("eliminar producto: solo el dueño; la solicitud conserva el nombre", () => {
  fresh();
  S.loginAs("u_demo_rosa");
  assert.equal(S.deleteProduct("p_demo_1").ok, false);
  S.loginAs("u_demo_jose");
  assert.equal(S.deleteProduct("p_demo_1").ok, true);
  assert.equal(S.getProduct("p_demo_1"), null);
  assert.equal(S.listRequestsForProducer().filter((r) => r.id === "SOL-0001")[0].productName, "Tomate chonto");
});

test("los datos persisten al 'recargar' (reinicializar con el mismo almacenamiento)", () => {
  const st = fresh();
  S.loginAs("u_demo_jose");
  const { product } = S.createProduct(validProduct);
  S.loginAs("u_demo_mariana");
  const { request } = S.createRequest({ productId: product.id, quantity: "2" });
  S.init(st); // simula recarga
  assert.equal(S.currentUser().id, "u_demo_mariana");
  assert.ok(S.getProduct(product.id));
  assert.equal(S.listRequestsForBuyer().filter((r) => r.id === request.id).length, 1);
});

test("datos corruptos en el almacenamiento no rompen la app", () => {
  const st = fakeStorage();
  st.setItem(S.StorageKey, "{no es json");
  S.init(st);
  assert.ok(S.listProducts().length > 0);
});

test("si el almacenamiento está lleno, se devuelve error y no queda estado a medias", () => {
  const st = fresh();
  S.loginAs("u_demo_jose");
  const before = S.listProducts().length;
  st.setItem = () => { throw new Error("QuotaExceededError"); };
  const r = S.createProduct(validProduct);
  assert.equal(r.ok, false);
  assert.match(r.errors._global, /almacenamiento/);
  assert.equal(S.listProducts().length, before);
});

test("login por celular", () => {
  fresh();
  assert.equal(S.loginByPhone("12").ok, false);
  assert.equal(S.loginByPhone("3999999999").ok, false);
  assert.equal(S.loginByPhone("300 000 0001").ok, true);
  assert.equal(S.currentUser().role, "productor");
  S.logout();
  assert.equal(S.currentUser(), null);
});

test("resetDemo restaura los datos de ejemplo", () => {
  fresh();
  S.loginAs("u_demo_jose");
  S.createProduct(validProduct);
  S.resetDemo();
  assert.ok(S.listProducts().every((p) => p.demo));
});
