/* Consentimiento de cookies y recursos opcionales.
   Las tipografías de Google no se piden hasta que hay un sí guardado.
   La elección se guarda en localStorage de este navegador, no en una cookie HTTP. */
(function () {
  var KEY = "securllave_cookie_consent";
  var VERSION = 1;
  var MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
  var FONT_HREF = "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap";

  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || data.v !== VERSION || typeof data.ts !== "number") return null;
      if (Date.now() - data.ts > MAX_AGE_MS) return null;
      return { fonts: !!data.fonts, ts: data.ts };
    } catch (err) {
      return null;
    }
  }

  function write(fonts) {
    localStorage.setItem(KEY, JSON.stringify({
      v: VERSION,
      ts: Date.now(),
      fonts: !!fonts
    }));
  }

  function loadFonts() {
    if (document.getElementById("securllave-fonts")) return;
    var link = document.createElement("link");
    link.id = "securllave-fonts";
    link.rel = "stylesheet";
    link.href = FONT_HREF;
    document.head.appendChild(link);
  }

  function unloadFonts() {
    var link = document.getElementById("securllave-fonts");
    if (link) link.remove();
  }

  function apply(choice) {
    if (choice && choice.fonts) loadFonts();
    else unloadFonts();
  }

  var saved = read();
  apply(saved);

  var banner = document.createElement("div");
  banner.className = "cookie-banner";
  banner.id = "cookie-banner";
  banner.setAttribute("role", "dialog");
  banner.setAttribute("aria-labelledby", "cookie-title");
  banner.setAttribute("aria-describedby", "cookie-desc");
  banner.hidden = true;
  banner.innerHTML =
    '<div id="cookie-layer-1">' +
      '<p class="cookie-kicker" id="cookie-title">Cookies</p>' +
      '<p id="cookie-desc">SecurLlave, de Ignacio Mondragón Ara, no usa cookies de analítica ni de publicidad. En este navegador solo guardamos tu elección, que es necesaria para respetarla. Las tipografías se piden a Google únicamente si lo aceptas: esa petición envía tu IP a Google. Puedes aceptarlo, rechazarlo o configurarlo. Rechazar no cierra la web.</p>' +
      '<p class="cookie-more"><a href="cookies.html">Política de cookies</a></p>' +
      '<div class="cookie-actions">' +
        '<button type="button" class="cookie-btn" data-cookie-accept>Aceptar</button>' +
        '<button type="button" class="cookie-btn" data-cookie-reject>Rechazar</button>' +
        '<button type="button" class="cookie-btn" data-cookie-configure>Configurar</button>' +
      '</div>' +
    '</div>' +
    '<div id="cookie-layer-2" hidden>' +
      '<p class="cookie-kicker" id="cookie-config-title">Configurar cookies</p>' +
      '<p>Elige qué se puede cargar. La tipografía de Google no viene marcada. Guardar sin marcarla equivale a rechazarla.</p>' +
      '<div class="cookie-option">' +
        '<label><input type="checkbox" checked disabled> Necesarias, siempre activas</label>' +
        '<p>Recuerdan en este navegador si aceptaste o rechazaste. No miden visitas ni se pueden desmarcar: sin esto no podríamos respetar tu elección.</p>' +
      '</div>' +
      '<div class="cookie-option">' +
        '<label><input type="checkbox" id="cookie-fonts"> Tipografías de Google, opcionales</label>' +
        '<p>Cargan Inter, Plus Jakarta Sans y JetBrains Mono desde Google. Si no las aceptas, la web usa las fuentes de tu sistema.</p>' +
      '</div>' +
      '<p class="cookie-more"><a href="cookies.html">Política de cookies</a></p>' +
      '<div class="cookie-actions">' +
        '<button type="button" class="cookie-btn" data-cookie-accept>Aceptar</button>' +
        '<button type="button" class="cookie-btn" data-cookie-reject>Rechazar</button>' +
        '<button type="button" class="cookie-btn" data-cookie-save>Guardar selección</button>' +
      '</div>' +
      '<button type="button" class="cookie-close" data-cookie-close hidden>Cerrar sin cambiar</button>' +
    '</div>';
  document.body.appendChild(banner);

  function syncFloat() {
    var root = document.documentElement;
    if (banner.hidden || window.matchMedia("(min-width: 980px)").matches) {
      root.style.setProperty("--cookie-stack", "0px");
      return;
    }
    var height = Math.ceil(banner.getBoundingClientRect().height);
    root.style.setProperty("--cookie-stack", (height + 12) + "px");
  }

  if (typeof ResizeObserver === "function") {
    new ResizeObserver(syncFloat).observe(banner);
  }
  window.addEventListener("resize", syncFloat);

  var layer1 = document.getElementById("cookie-layer-1");
  var layer2 = document.getElementById("cookie-layer-2");
  var fontsBox = document.getElementById("cookie-fonts");
  var closeBtn = banner.querySelector("[data-cookie-close]");
  var opener = null;

  function show(which) {
    var choice = read();
    banner.hidden = false;
    document.body.classList.add("has-cookie-banner");
    if (which === "config") {
      layer1.hidden = true;
      layer2.hidden = false;
      banner.setAttribute("aria-labelledby", "cookie-config-title");
      fontsBox.checked = !!(choice && choice.fonts);
      closeBtn.hidden = !choice;
    } else {
      layer1.hidden = false;
      layer2.hidden = true;
      banner.setAttribute("aria-labelledby", "cookie-title");
      closeBtn.hidden = true;
    }
    syncFloat();
  }

  function hide() {
    banner.hidden = true;
    document.body.classList.remove("has-cookie-banner");
    if (opener && typeof opener.focus === "function") opener.focus();
    opener = null;
    syncFloat();
  }

  function decide(fonts) {
    try {
      write(fonts);
    } catch (err) {
      unloadFonts();
      return;
    }
    apply(read());
    hide();
  }

  banner.addEventListener("click", function (event) {
    var target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest("[data-cookie-accept]")) {
      decide(true);
      return;
    }
    if (target.closest("[data-cookie-reject]")) {
      fontsBox.checked = false;
      decide(false);
      return;
    }
    if (target.closest("[data-cookie-save]")) {
      decide(fontsBox.checked);
      return;
    }
    if (target.closest("[data-cookie-configure]")) {
      show("config");
      return;
    }
    if (target.closest("[data-cookie-close]") && read()) hide();
  });

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!(target instanceof Element)) return;
    var button = target.closest("[data-cookie-settings]");
    if (!button) return;
    event.preventDefault();
    opener = button;
    show("config");
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !banner.hidden && read()) hide();
  });

  if (!saved) show("info");
})();
