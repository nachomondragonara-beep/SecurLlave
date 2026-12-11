/* SecurLlave: menú, aparición al hacer scroll y envío de formularios.
   El webhook de Google Apps Script se mantiene con el mismo contrato (tipo "lead"). */
(function () {
  document.documentElement.classList.add("js");

  function waDigits() {
    return String(window.SECURLLAVE_WHATSAPP || "").replace(/\D/g, "");
  }

  function waDisplay(digits) {
    var national = digits.indexOf("34") === 0 && digits.length === 11 ? digits.slice(2) : digits;
    if (national.length !== 9) return national;
    return national.slice(0, 3) + " " + national.slice(3, 6) + " " + national.slice(6);
  }

  function tokenMap() {
    var map = {};
    var digits = waDigits();
    if (digits) {
      map.__WA_DIGITS__ = digits;
      map.__WA_DISPLAY__ = waDisplay(digits);
    }
    var prices = window.SECURLLAVE_PRECIOS || {};
    Object.keys(prices).forEach(function (key) {
      map[key] = String(prices[key]);
    });
    return Object.keys(map).sort(function (a, b) { return b.length - a.length; }).map(function (key) {
      return { key: key, value: map[key] };
    });
  }

  function applyToken(text, pairs) {
    var out = text;
    for (var i = 0; i < pairs.length; i += 1) {
      if (out.indexOf(pairs[i].key) !== -1) out = out.split(pairs[i].key).join(pairs[i].value);
    }
    return out;
  }

  function fillPublicFigures() {
    var pairs = tokenMap();
    if (!pairs.length) return;
    var walk = function (node) {
      if (node.nodeType === 3) {
        if (node.nodeValue.indexOf("__") !== -1) node.nodeValue = applyToken(node.nodeValue, pairs);
        return;
      }
      if (node.nodeType !== 1 || node.tagName === "SCRIPT" && node.src) return;
      if (node.attributes) {
        for (var i = 0; i < node.attributes.length; i += 1) {
          var attr = node.attributes[i];
          if (attr.value.indexOf("__") !== -1) attr.value = applyToken(attr.value, pairs);
        }
      }
      var child = node.firstChild;
      while (child) {
        var next = child.nextSibling;
        walk(child);
        child = next;
      }
    };
    walk(document.documentElement);
  }
  fillPublicFigures();

  var SHEETS_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbzwTfyIuDz29_s1_yEUzLrjKBQGL_aBVET4pMndQ0s8SYlP_shxvBwvL-GYnwwDNlHUqA/exec";

  function enviarAGoogleSheets(payload) {
    if (!SHEETS_WEBHOOK_URL) return Promise.resolve();
    return fetch(SHEETS_WEBHOOK_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
  }

  var toggle = document.getElementById("menu-toggle");
  var panel = document.getElementById("menu-panel");
  if (toggle && panel) {
    toggle.addEventListener("click", function () {
      var open = panel.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    panel.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        panel.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        panel.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  var revealables = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    revealables.forEach(function (el) { el.classList.add("is-in"); });
  } else if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.16, rootMargin: "0px 0px -8% 0px" });
    revealables.forEach(function (el) { observer.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add("is-in"); });
  }

  function field(fd, name) {
    return (fd.get(name) || "").toString().trim();
  }

  function notesFrom(fd) {
    var skip = { "form-name": 1, "bot-field": 1, name: 1, email: 1, phone: 1 };
    var lines = [];
    fd.forEach(function (value, key) {
      if (skip[key]) return;
      if (typeof File !== "undefined" && value instanceof File) {
        if (value.name) lines.push(key + ": " + value.name);
        return;
      }
      var text = (value || "").toString().trim();
      if (text) lines.push(key + ": " + text);
    });
    return lines.join("\n");
  }

  function showStatus(form, kind, message) {
    var status = form.querySelector(".form-status");
    if (!status) return;
    status.className = "form-status is-on " + kind;
    status.textContent = message;
  }

  document.querySelectorAll("form[data-netlify]").forEach(function (form) {
    if (form.hasAttribute("data-wizard")) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var bot = form.querySelector('[name="bot-field"]');
      if (bot && bot.value) {
        showStatus(form, "ok", form.getAttribute("data-success") || "Recibido.");
        form.reset();
        return;
      }

      var button = form.querySelector('[type="submit"]');
      var original = button ? button.textContent : "";
      if (button) {
        button.disabled = true;
        button.textContent = "Enviando…";
      }

      var fd = new FormData(form);
      var formName = form.getAttribute("name") || "contacto";
      var nombre = field(fd, "name");
      var email = field(fd, "email");
      var telefono = field(fd, "phone");
      var mensaje = field(fd, "message");
      var perfil = field(fd, "profile") || "Particular";
      var notas = notesFrom(fd);
      var segmento = perfil;
      var canal = "Web Contacto";
      var empresa = perfil;

      if (formName === "custodia") {
        segmento = "Custodia / lista de espera";
        canal = "Web Custodia";
        empresa = "Custodia";
      } else if (formName === "cerrajero") {
        segmento = "Cerrajero (oferta)";
        canal = "Web Cerrajeros";
        empresa = perfil || "Cerrajero";
      }

      var payload = {
        tipo: "lead",
        nombre: nombre,
        empresa: empresa,
        email: email,
        telefono: telefono,
        segmento: segmento,
        canal: canal,
        responsable: "info@securllave.com",
        mensaje: mensaje || notas,
        notas: notas || mensaje
      };

      var sheetsOk = false;
      var netlifyOk = false;

      enviarAGoogleSheets(payload).then(function () {
        sheetsOk = true;
      }).catch(function (err) {
        console.warn("Sheets webhook warning:", err);
      }).then(function () {
        var body = new URLSearchParams();
        fd.forEach(function (value, key) {
          body.append(key, value);
        });
        if (!body.has("form-name")) body.append("form-name", formName);
        return fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body.toString()
        }).then(function (res) {
          netlifyOk = res.ok;
        });
      }).catch(function (err) {
        console.warn("Netlify Forms warning:", err);
      }).then(function () {
        if (button) {
          button.disabled = false;
          button.textContent = original;
        }
        if (sheetsOk || netlifyOk) {
          form.reset();
          showStatus(form, "ok", form.getAttribute("data-success") || "Mensaje enviado. Te respondemos en breve.");
        } else {
          showStatus(form, "err", "No se ha podido enviar. Escríbenos a info@securllave.com o llama al " + (waDisplay(waDigits()) || "teléfono de la web") + ".");
        }
      });
    });
  });
})();
