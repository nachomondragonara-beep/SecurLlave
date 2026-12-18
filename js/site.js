/* SecurLlave: menú, preselección de planes, aparición al hacer scroll y envío de formularios.
   El webhook de Google Apps Script mantiene el contrato JSON con tipo "lead". */
(function () {
  document.documentElement.classList.add("js");

  function waDigits() {
    return String(window.SECURLLAVE_WHATSAPP || "").replace(/\D/g, "");
  }

  function waDisplay(digits) {
    var national = digits.indexOf("34") === 0 && digits.length === 11 ? digits.slice(2) : digits;
    if (national.length !== 9) return national;
    return national.slice(0, 3) + " " + national.slice(3, 5) + " " + national.slice(5, 7) + " " + national.slice(7);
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
    return map;
  }

  function applyToken(text, map) {
    return text.replace(/__(?:WA|P)_[A-Z0-9_]+/g, function (match) {
      return Object.prototype.hasOwnProperty.call(map, match) ? map[match] : match;
    });
  }

  function fillPublicFigures() {
    var map = tokenMap();
    if (!Object.keys(map).length) return;
    var walk = function (node) {
      if (node.nodeType === 3) {
        if (node.nodeValue.indexOf("__") !== -1) node.nodeValue = applyToken(node.nodeValue, map);
        return;
      }
      if (node.nodeType !== 1 || node.tagName === "SCRIPT" && node.src) return;
      if (node.attributes) {
        for (var i = 0; i < node.attributes.length; i += 1) {
          var attr = node.attributes[i];
          if (attr.value.indexOf("__") !== -1) attr.value = applyToken(attr.value, map);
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

  document.querySelectorAll("[data-plan-slot]").forEach(function (trigger) {
    trigger.addEventListener("click", function () {
      var slot = trigger.getAttribute("data-plan-slot");
      var selectId = slot === "empresa" && trigger.getAttribute("href") === "#form-contacto"
        ? "select-plan-contacto"
        : "select-plan-custodia";
      var select = document.getElementById(selectId);
      if (!select) return;
      var opt = select.querySelector('[data-plan-option="' + slot + '"]');
      if (opt) select.value = opt.value;
    });
  });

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

  function classifyPlan(raw) {
    var lower = String(raw || "").toLowerCase();
    if (lower.indexOf("intermedio") !== -1) return "Intermedio";
    if (lower.indexOf("empresa") !== -1) return "Empresa";
    if (lower.indexOf("básico") !== -1 || lower.indexOf("basico") !== -1) return "Básico";
    return raw ? "Consulta" : "Particular";
  }

  function notesFrom(fd, planValue, zonaValue) {
    var skip = { "form-name": 1, "bot-field": 1, name: 1, email: 1, phone: 1, plan: 1, profile: 1, zona: 1 };
    var lines = [];
    if (planValue) lines.push("plan: " + planValue);
    if (zonaValue) lines.push("barrio_cp: " + zonaValue);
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

  function buildLeadPayload(formName, fd) {
    var nombre = field(fd, "name");
    var email = field(fd, "email");
    var telefono = field(fd, "phone");
    var zona = field(fd, "zona");
    var rawPlan = field(fd, "plan") || field(fd, "profile");
    var planNivel = classifyPlan(rawPlan);
    var planDetalle = rawPlan || "Particular";
    var mensajeUsuario = field(fd, "message");
    var notas = notesFrom(fd, rawPlan, zona);

    var canal = formName === "custodia" ? "Web Custodia" : "Web Contacto";
    var segmento = formName === "custodia"
      ? ("Custodia · " + (planNivel !== "Particular" ? planNivel : planDetalle))
      : planDetalle;
    var empresa = formName === "custodia"
      ? ("Custodia (" + planNivel + ")")
      : (planNivel === "Empresa" ? "Empresa" : planNivel);

    var headerParts = [];
    if (rawPlan) headerParts.push("Plan: " + rawPlan);
    if (zona) headerParts.push("Barrio/CP: " + zona);
    var mensajeFinal = mensajeUsuario
      ? (headerParts.length ? "[" + headerParts.join(" · ") + "] " + mensajeUsuario : mensajeUsuario)
      : notas;

    return {
      tipo: "lead",
      nombre: nombre,
      empresa: empresa,
      email: email,
      telefono: telefono,
      plan: planDetalle,
      plan_nivel: planNivel,
      zona: zona,
      barrio_cp: zona,
      segmento: segmento,
      canal: canal,
      responsable: "info@securllave.com",
      mensaje: mensajeFinal,
      notas: notas || mensajeUsuario
    };
  }

  function buildFormParams(formName, fd) {
    var rawPlan = field(fd, "plan") || field(fd, "profile");
    var body = new URLSearchParams();
    fd.forEach(function (value, key) {
      if (typeof File !== "undefined" && value instanceof File) return;
      if (key === "plan" && !String(value || "").trim() && rawPlan) {
        body.append("plan", rawPlan);
        return;
      }
      body.append(key, value);
    });
    if (!body.has("plan") && rawPlan) body.append("plan", rawPlan);
    if (!body.has("form-name")) body.append("form-name", formName);
    return body;
  }

  function showStatus(form, kind, message) {
    var status = form.querySelector(".form-status");
    if (!status) return;
    status.className = "form-status is-on " + kind;
    status.textContent = message;
  }

  document.querySelectorAll("form[data-cf-form]").forEach(function (form) {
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
      var payload = buildLeadPayload(formName, fd);
      var body = buildFormParams(formName, fd);

      var sheetsOk = false;
      var cfOk = false;

      var sheetsReq = enviarAGoogleSheets(payload).then(function () {
        sheetsOk = true;
      }).catch(function (err) {
        console.warn("Sheets webhook warning:", err);
      });

      var cfReq = fetch("/api/forms", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "X-Securllave-Client": "js"
        },
        body: body.toString()
      }).then(function (res) {
        cfOk = res.ok;
      }).catch(function (err) {
        console.warn("Cloudflare Forms warning:", err);
      });

      Promise.all([sheetsReq, cfReq]).then(function () {
        if (button) {
          button.disabled = false;
          button.textContent = original;
        }
        if (sheetsOk || cfOk) {
          form.reset();
          showStatus(form, "ok", form.getAttribute("data-success") || "Mensaje enviado. Te respondemos en breve.");
        } else {
          showStatus(form, "err", "No se ha podido enviar. Escríbenos a info@securllave.com o llama al " + (waDisplay(waDigits()) || "teléfono de la web") + ".");
        }
      });
    });
  });
})();

/* Stripe Checkout & Customer Portal */
(function initSecurLlaveStripe() {
  document.addEventListener('click', async (event) => {
    const payBtn = event.target.closest('[data-checkout-plan], #btn-pagar-contratar');
    if (payBtn) {
      event.preventDefault();
      const form = payBtn.closest('form') || document.getElementById('alta-custodia') || document;
      const plan =
        payBtn.getAttribute('data-checkout-plan') ||
        form.querySelector('[name="plan"]:checked')?.value ||
        form.querySelector('[name="plan"]')?.value ||
        'basico';
      if (plan === 'empresa') {
        window.location.href = '#contacto';
        return;
      }
      const consentRenov = form.querySelector('#consent-renovacion-anual, [name="aceptacionRenovacion"]');
      const consentTerms = form.querySelector('[name="aceptacionTerminos"]');
      if (consentRenov && !consentRenov.checked) {
        alert('Debes aceptar la renovación anual automática para continuar.');
        return;
      }
      const payload = {
        plan,
        nombre: (form.querySelector('[name="nombre"], [name="name"]')?.value || '').trim(),
        email: (form.querySelector('[name="email"]')?.value || '').trim(),
        telefono: (form.querySelector('[name="telefono"], [name="phone"]')?.value || '').trim(),
        zona: (form.querySelector('[name="zona"], [name="distrito"]')?.value || 'Madrid').trim(),
        aceptacionTerminos: consentTerms ? Boolean(consentTerms.checked) : true,
        aceptacionRenovacion: true,
      };
      payBtn.disabled = true;
      try {
        const res = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (res.ok && data.url) {
          window.location.href = data.url;
        } else {
          alert('No se pudo iniciar el pago online. Puedes continuar por WhatsApp.');
        }
      } catch (_) {
        alert('Error de conexión al iniciar el pago.');
      } finally {
        payBtn.disabled = false;
      }
      return;
    }

    const portalTrigger = event.target.closest('[data-open-portal], #gestionar-suscripcion-link');
    if (portalTrigger) {
      event.preventDefault();
      const params = new URLSearchParams(window.location.search);
      const sessionId = params.get('session_id') || '';
      const email = sessionId ? '' : (window.prompt('Introduce el email con el que contrataste tu custodia:') || '').trim();
      if (!sessionId && !email) return;
      const res = await fetch('/api/portal', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(sessionId ? { session_id: sessionId } : { email }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        window.location.href = data.url;
      } else {
        alert('No encontramos una suscripción activa asociada a ese dato.');
      }
    }
  });
})();
