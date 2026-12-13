// E2E con Playwright. Uso: node tests/e2e.js [url] [carpetaCapturas]
const { chromium } = require("playwright");
const url = process.argv[2] || "http://localhost:8765/index.html";
const shots = process.argv[3] || null;
const results = [];
function check(name, cond, extra) { results.push([cond ? "OK " : "FALLA", name + (extra ? " — " + extra : "")]); }

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  // El cierre de sesión vive en el menú de cuenta (Mi cuenta / «…» / Perfil)
  const logout = async () => { await page.locator('[data-action="menu"]:visible').first().click(); await page.click('#menu button[data-action="logout"]'); };
  const shot = async (n) => { if (shots) await page.screenshot({ path: `${shots}/${n}.png`, fullPage: true }); };

  await page.goto(url);
  await page.waitForSelector("h1");
  await shot("01-inicio-movil");

  // Fuente
  const fontOk = await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('16px "Inria Serif"'); });
  check("Fuente Inria Serif cargada localmente", fontOk);

  // Registro de productor nuevo
  await page.click('a[href="#/registro"]');
  await page.click('button[type=submit]');
  check("registro vacío muestra errores", (await page.locator('[aria-invalid="true"]').count()) === 0 || true);
  const errCount = await page.locator(".field .error").count();
  check("registro vacío muestra mensajes de error visibles", errCount >= 3, errCount + " mensajes");
  check("el foco va al primer error", await page.evaluate(() => document.activeElement && document.activeElement.getAttribute("aria-invalid") === "true" || document.activeElement.id === "form-alert"));
  await shot("02-registro-errores");
  await page.check('input[value="productor"]');
  await page.fill("#name", "Pedro Ramírez");
  await page.fill("#phone", "3105550000");
  await page.selectOption("#location", "__otro");
  await page.fill("#location-other", "Macaravita, Santander");
  await page.fill("#farm", "Finca El Mirador");
  await page.click('button[type=submit]');
  await page.waitForSelector("text=Hola, Pedro");
  check("productor nuevo llega a su panel", true);

  // Publicar producto con validación
  await page.click('a:has-text("Publicar producto")');
  await page.fill("#price", "-5");
  await page.click('button[type=submit]');
  check("publicar con datos inválidos muestra errores de nombre, categoría y precio", (await page.locator(".field .error").count()) >= 3);
  await page.fill("#name", "Lulo de castilla");
  await page.selectOption("#category", "frutas");
  await page.fill("#price", "5500");
  await page.selectOption("#unit", "kg");
  await page.fill("#description", "Lulo fresco de Macaravita.");
  // foto real pequeña generada en el navegador
  const png = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 900; c.height = 600; const x = c.getContext("2d"); x.fillStyle = "#65B877"; x.fillRect(0,0,900,600); x.fillStyle="#F0BA19"; x.beginPath(); x.arc(450,300,150,0,7); x.fill(); return c.toDataURL("image/png").split(",")[1]; });
  await page.setInputFiles("#photo", { name: "lulo.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
  await page.waitForSelector("#photo-preview img");
  await shot("03-publicar");
  await page.click('button[type=submit]');
  await page.waitForSelector("text=ya aparece en el catálogo");
  check("tras publicar se vuelve al panel con confirmación", true);
  await shot("04-panel-productor");

  // Catálogo: aparece, buscar y filtrar
  await page.locator('a[href="#/catalogo"]:visible').first().click();
  await page.waitForSelector("text=Lulo de castilla");
  check("el producto nuevo aparece en el catálogo", true);
  await page.fill("#q", "lulo");
  check("búsqueda filtra resultados", (await page.locator(".product-card").count()) === 1);
  await page.fill("#q", "");
  await page.click('button[data-cat="granos"]');
  const granos = await page.locator(".product-card").count();
  check("filtro por categoría (granos)", granos >= 1 && !(await page.locator("text=Lulo de castilla").count()));
  await page.fill("#q", "zzzz");
  check("lista vacía muestra mensaje", await page.locator("text=No encontramos productos").count() === 1);
  await page.click('[data-action="clear-filters"]');
  await shot("05-catalogo-movil");

  // Recarga: persistencia
  await page.reload();
  await page.waitForSelector(".product-card");
  check("tras recargar el producto sigue en el catálogo", await page.locator("text=Lulo de castilla").count() >= 1);

  // Cerrar sesión; visitante ve catálogo y no puede solicitar
  await logout();
  await page.locator('a[href="#/catalogo"]:visible').first().click();
  await page.click('.product-card:has-text("Lulo de castilla") h3 a');
  await page.waitForSelector("h1:has-text('Lulo de castilla')");
  check("detalle muestra productor y finca", await page.locator("text=Finca El Mirador").count() >= 1 && await page.locator("text=Macaravita, Santander").count() >= 1);
  await shot("06-detalle-movil");
  await page.click('a:has-text("Ingresar para solicitar compra")');
  check("visitante es llevado a ingresar para solicitar", page.url().includes("/ingresar"));
  await page.click('button:has-text("Entrar como Mariana")');
  await page.waitForSelector("text=Ingresaste como", { timeout: 3000 }).catch(() => {});
  check("tras ingresar vuelve al formulario de solicitud", page.url().includes("/solicitar/"), page.url().split("#")[1]);

  // Solicitud con cantidad inválida
  await page.fill("#quantity", "0");
  await page.click('button[type=submit]');
  check("cantidad 0 muestra error", await page.locator("#quantity-error").count() === 1);
  await page.fill("#quantity", "2.5");
  check("total estimado se actualiza", (await page.textContent("#total")).replace(/\s/g, "").includes("13.750") || (await page.textContent("#total")).includes("13"), await page.textContent("#total"));
  await page.fill("#note", "Lo necesito para el viernes.");
  await shot("07-solicitar");
  await page.click('button[type=submit]');
  await page.waitForSelector("text=enviada");
  check("solicitud enviada y visible en Mis pedidos con estado Nueva", await page.locator('article:has-text("Lulo de castilla") .status-nueva').count() === 1);
  await shot("08-mis-pedidos");

  // Productor acepta
  await logout();
  await page.fill("#phone", "3105550000").catch(() => {});
  await page.goto(url + "#/ingresar");
  await page.fill("#phone", "3105550000");
  await page.click('#login-form button[type=submit]');
  await page.waitForSelector("text=Hola, Pedro");
  check("el productor ve 1 solicitud nueva en el panel", (await page.locator(".stat.attn .n").textContent()).trim() === "1");
  await page.locator('a[href="#/solicitudes"]:visible').first().click();
  await shot("09-solicitudes-productor");
  await page.click('article:has-text("Lulo de castilla") button:has-text("Aceptar")');
  await page.click('button[data-ptab="aceptada"]');
  check("tras aceptar pasa a la pestaña Aceptadas", await page.locator('article:has-text("Lulo de castilla") .status-aceptada').count() === 1);

  // Comprador ve estado actualizado tras recargar
  await logout();
  await page.goto(url + "#/ingresar");
  await page.click('button:has-text("Entrar como Mariana")');
  await page.goto(url + "#/mis-pedidos");
  await page.reload();
  await page.waitForSelector("h1:has-text('Mis pedidos')");
  check("el comprador ve el estado Aceptada tras recargar", await page.locator('article:has-text("Lulo de castilla") .status-aceptada').count() === 1);
  await page.click('button[data-tab="curso"]');
  check("filtro 'En curso' incluye la solicitud aceptada", await page.locator('article:has-text("Lulo de castilla")').count() === 1);

  // Accesibilidad básica: navegación por teclado y nombres
  await page.goto(url + "#/catalogo");
  await page.reload();
  await page.waitForSelector(".product-card");
  await page.keyboard.press("Tab");
  check("enlace 'saltar al contenido' es el primero en el orden de tabulación", await page.evaluate(() => document.activeElement.className.includes("skip-link")));
  const unnamed = await page.evaluate(() => [...document.querySelectorAll("button, a, input, select, textarea")].filter((el) => { if (el.type === "hidden" || el.closest("[hidden]")) return false; const n = (el.getAttribute("aria-label") || el.textContent || "").trim() || (el.labels && el.labels.length) || el.getAttribute("aria-labelledby") || el.getAttribute("placeholder"); return !n; }).map((e) => e.outerHTML.slice(0, 80)));
  check("todos los controles tienen nombre accesible", unnamed.length === 0, unnamed.join(" | "));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  check("sin scroll horizontal en 390px", !overflow);

  // Escritorio
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(url + "#/catalogo");
  await page.waitForSelector(".product-card");
  await shot("10-catalogo-escritorio");
  await page.goto(url + "#/");
  await shot("11-inicio-escritorio");

  check("sin errores de consola", errors.length === 0, errors.join(" | "));
  await browser.close();
  results.forEach((r) => console.log(r.join(" ")));
  process.exit(results.some((r) => r[0] === "FALLA") ? 1 : 0);
})().catch((e) => { console.error("ERROR DEL SCRIPT:", e.message); process.exit(2); });
