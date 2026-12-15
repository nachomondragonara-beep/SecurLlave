import {
  filesProblem,
  normalizeTaxId,
  parseEuro,
  parseYears,
  spanishMobile,
  validEmail,
  validSpanishTaxId,
} from "./alta-validate.js";

const form = document.querySelector('form[name="alta-cerrajero"]');
if (form) initAlta(form);

function initAlta(form) {
  const steps = [...form.querySelectorAll("[data-step]")];
  const total = steps.length;
  const bar = form.querySelector("[data-progress]");
  const label = form.querySelector("[data-step-label]");
  const errors = form.querySelector("[data-errors]");
  const prev = form.querySelector("[data-prev]");
  const next = form.querySelector("[data-next]");
  const submit = form.querySelector('[type="submit"]');
  const thanks = document.getElementById("alta-gracias");
  const prueba = new URLSearchParams(location.search).get("prueba") === "1";
  const marca = form.querySelector('[name="marca"]');
  let step = 1;
  let sending = false;

  if (prueba) {
    if (marca) marca.value = "TEST";
    const banner = document.getElementById("test-banner");
    if (banner) banner.hidden = false;
  }

  function syncConditional() {
    const otras = form.querySelector("[data-otras]");
    const otrasWrap = document.getElementById("otras-wrap");
    if (otrasWrap) otrasWrap.hidden = !(otras && otras.checked);
    const seguroSi = form.querySelector('input[name="seguro"][value="Sí"]');
    const seguroExtra = document.getElementById("seguro-extra");
    if (seguroExtra) seguroExtra.hidden = !(seguroSi && seguroSi.checked);
    form.querySelectorAll("[data-service]").forEach(function (box) {
      const rates = form.querySelector('[data-rates="' + box.getAttribute("data-service") + '"]');
      if (rates) rates.hidden = !box.checked;
    });
  }

  function showStep(n, moveFocus) {
    step = n;
    steps.forEach(function (panel) {
      panel.hidden = Number(panel.getAttribute("data-step")) !== n;
    });
    if (bar) bar.style.width = ((n / total) * 100) + "%";
    const progress = form.querySelector("[data-progressbar]");
    if (progress) progress.setAttribute("aria-valuenow", String(n));
    const title = steps[n - 1] ? steps[n - 1].getAttribute("data-title") || "" : "";
    if (label) label.textContent = "Paso " + n + " de " + total + " · " + title;
    if (prev) prev.hidden = n === 1;
    if (next) next.hidden = n === total;
    if (submit) submit.hidden = n !== total;
    const heading = steps[n - 1] && steps[n - 1].querySelector("h3");
    if (moveFocus && heading) heading.focus();
  }

  function clearErrors() {
    form.querySelectorAll(".is-invalid").forEach(function (el) {
      el.classList.remove("is-invalid");
      el.removeAttribute("aria-invalid");
    });
    form.querySelectorAll(".field-error").forEach(function (el) { el.remove(); });
    if (errors) {
      errors.hidden = true;
      errors.textContent = "";
    }
  }

  function paintErrors(list) {
    clearErrors();
    if (!list.length) return;
    list.forEach(function (item) {
      const input = item.input;
      if (!input || input.dataset.marked === "1") return;
      input.dataset.marked = "1";
      input.classList.add("is-invalid");
      input.setAttribute("aria-invalid", "true");
      const note = document.createElement("p");
      note.className = "field-error";
      note.textContent = item.message;
      const host = input.closest("label") || input.parentElement;
      host.insertAdjacentElement("afterend", note);
    });
    form.querySelectorAll("[data-marked]").forEach(function (el) { delete el.dataset.marked; });
    if (errors) {
      errors.hidden = false;
      errors.textContent = list.length === 1
        ? list[0].message
        : "Revisa los campos marcados para continuar.";
    }
    const first = list[0].input;
    if (first && first.focus) first.focus();
  }

  function inputOf(name) {
    return form.querySelector('[name="' + name + '"]');
  }

  function checked(name) {
    return [...form.querySelectorAll('input[name="' + name + '"]:checked')];
  }

  function validateStep(n) {
    const found = [];
    const need = function (el, message) {
      found.push({ input: el, message: message });
    };

    if (n === 1) {
      const name = inputOf("name");
      if (!name.value.trim() || name.value.trim().length < 2) {
        need(name, "Escribe el nombre y apellidos, o la empresa.");
      }
      const nif = inputOf("nif");
      if (!validSpanishTaxId(nif.value)) {
        need(nif, "El NIF o CIF no es válido. Revisa la letra.");
      }
      const phone = inputOf("phone");
      if (!spanishMobile(phone.value)) {
        need(phone, "El teléfono tiene que ser un móvil español, con WhatsApp.");
      }
      const email = inputOf("email");
      if (!validEmail(email.value)) need(email, "El email no es válido.");
    }

    if (n === 2) {
      const situacion = inputOf("situacion");
      if (!checked("situacion").length) {
        need(situacion, "Indica si eres autónomo o sociedad.");
      }
      const years = inputOf("experiencia");
      if (parseYears(years.value) === null) {
        need(years, "Indica los años de experiencia, entre 0 y 70.");
      }
      const seguro = inputOf("seguro");
      const seguroChecked = checked("seguro");
      if (!seguroChecked.length) {
        need(seguro, "Indica si tienes seguro de responsabilidad civil.");
      } else if (seguroChecked[0].value === "Sí") {
        const company = inputOf("seguro_compania");
        if (!company.value.trim()) need(company, "Escribe la compañía del seguro.");
        const expiry = inputOf("seguro_caducidad");
        if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry.value)) {
          need(expiry, "Indica la fecha de caducidad del seguro.");
        }
      }
    }

    if (n === 3) {
      const zones = checked("zonas");
      const firstZone = inputOf("zonas");
      if (!zones.length) need(firstZone, "Marca al menos una zona.");
      const otras = form.querySelector("[data-otras]");
      const otrasText = inputOf("zonas_otras");
      if (otras && otras.checked && otrasText.value.trim().length < 2) {
        need(otrasText, "Escribe qué otras zonas cubres.");
      }
      const llegada = inputOf("llegada");
      if (!llegada.value) need(llegada, "Indica el tiempo típico de llegada.");
    }

    if (n === 4) {
      if (!checked("disponibilidad").length) {
        need(inputOf("disponibilidad"), "Marca al menos una disponibilidad.");
      }
    }

    if (n === 5) {
      const chosen = form.querySelectorAll("[data-service]:checked");
      if (!chosen.length) {
        need(form.querySelector("[data-service]"), "Marca al menos un servicio que hagas.");
      }
      chosen.forEach(function (box) {
        const key = box.getAttribute("data-service");
        const label = box.value;
        ["dia", "otra", "salida"].forEach(function (kind) {
          const el = inputOf(kind + "_" + key);
          if (parseEuro(el.value) === null) {
            need(el, "Indica la tarifa de " + label + " (número, sin IVA).");
          }
        });
      });
    }

    if (n === 6) {
      const files = ["doc_alta", "doc_seguro", "doc_foto"].map(function (name) {
        const el = inputOf(name);
        return el && el.files && el.files[0] ? el.files[0] : null;
      });
      const problems = filesProblem(files);
      if (problems.length) need(inputOf("doc_alta"), problems[0]);
    }

    if (n === 7) {
      [
        ["acepta_datos", "Acepta la información de protección de datos."],
        ["acepta_apertura", "Acepta el compromiso de apertura no destructiva y de consentimiento."],
        ["acepta_identificado", "Acepta ir identificado."],
        ["acepta_no_captar", "Acepta no captar por fuera a los clientes de SecurLlave."],
      ].forEach(function (pair) {
        const el = inputOf(pair[0]);
        if (!el.checked) need(el, pair[1]);
      });
    }

    return found;
  }

  function stepOf(input) {
    const panel = input && input.closest("[data-step]");
    return panel ? Number(panel.getAttribute("data-step")) : step;
  }

  function goNext() {
    const found = validateStep(step);
    if (found.length) {
      paintErrors(found);
      return;
    }
    clearErrors();
    if (step < total) showStep(step + 1, true);
    form.scrollIntoView({ block: "start" });
  }

  function euroText(n) {
    const text = n.toFixed(2).replace(".", ",");
    return (text.endsWith(",00") ? text.slice(0, -3) : text) + " €";
  }

  function summary() {
    const lines = [];
    lines.push("MARCA: " + ((marca && marca.value) || ""));
    lines.push("Nombre: " + inputOf("name").value.trim());
    lines.push("NIF/CIF: " + normalizeTaxId(inputOf("nif").value));
    lines.push("Teléfono WhatsApp: " + spanishMobile(inputOf("phone").value));
    lines.push("Email: " + inputOf("email").value.trim());
    lines.push("Situación: " + (checked("situacion")[0] ? checked("situacion")[0].value : ""));
    lines.push("Años de experiencia: " + parseYears(inputOf("experiencia").value));
    const seguro = checked("seguro")[0] ? checked("seguro")[0].value : "";
    lines.push("Seguro RC: " + seguro);
    if (seguro === "Sí") {
      lines.push("Compañía: " + inputOf("seguro_compania").value.trim());
      lines.push("Caducidad: " + inputOf("seguro_caducidad").value);
    }
    lines.push("Zonas: " + checked("zonas").map(function (el) { return el.value; }).join(", "));
    if (form.querySelector("[data-otras]") && form.querySelector("[data-otras]").checked) {
      lines.push("Otras zonas: " + inputOf("zonas_otras").value.trim());
    }
    lines.push("Llegada típica: " + inputOf("llegada").value);
    lines.push("Disponibilidad: " + checked("disponibilidad").map(function (el) { return el.value; }).join(", "));
    lines.push("Servicios (su tarifa, sin IVA, que cobra íntegra):");
    form.querySelectorAll("[data-service]:checked").forEach(function (box) {
      const key = box.getAttribute("data-service");
      lines.push(
        "- " + box.value
        + ": día " + euroText(parseEuro(inputOf("dia_" + key).value))
        + ", noche o fin de semana " + euroText(parseEuro(inputOf("otra_" + key).value))
        + ", salida fallida " + euroText(parseEuro(inputOf("salida_" + key).value))
      );
    });
    lines.push("Documentación (los archivos, si los hay, están en Cloudflare R2, no en la hoja):");
    [
      ["doc_alta", "Alta fiscal o escrituras"],
      ["doc_seguro", "Póliza RC"],
      ["doc_foto", "Foto de perfil"],
    ].forEach(function (pair) {
      const el = inputOf(pair[0]);
      const file = el.files && el.files[0];
      lines.push("- " + pair[1] + ": " + (file ? file.name : "no adjuntado, se puede enviar después"));
    });
    lines.push("Acepta protección de datos: sí");
    lines.push("Acepta apertura no destructiva y consentimiento antes de dañar: sí");
    lines.push("Acepta ir identificado: sí");
    lines.push("Acepta no captar clientes de SecurLlave: sí");
    lines.push("Comunicaciones: " + (inputOf("comunicaciones").checked ? "sí" : "no"));
    return lines.join("\n");
  }

  function showThanks() {
    form.hidden = true;
    const card = form.closest("article");
    if (card) card.hidden = true;
    if (thanks) {
      thanks.hidden = false;
      const note = thanks.querySelector("[data-test-note]");
      if (note) note.hidden = !(marca && marca.value === "TEST");
      thanks.scrollIntoView({ block: "start" });
    }
  }

  function phoneForError() {
    const digits = String(window.SECURLLAVE_WHATSAPP || "").replace(/\D/g, "");
    const national = digits.indexOf("34") === 0 && digits.length === 11 ? digits.slice(2) : digits;
    if (national.length !== 9) return "el teléfono de la web";
    return national.slice(0, 3) + " " + national.slice(3, 6) + " " + national.slice(6);
  }

  async function send() {
    if (sending) return;
    const all = [];
    for (let n = 1; n <= total; n += 1) all.push.apply(all, validateStep(n));
    if (all.length) {
      showStep(stepOf(all[0].input), true);
      paintErrors(all);
      return;
    }
    const bot = form.querySelector('[name="bot-field"]');
    if (bot && bot.value) {
      showThanks();
      return;
    }

    inputOf("nif").value = normalizeTaxId(inputOf("nif").value);
    inputOf("phone").value = spanishMobile(inputOf("phone").value);
    if (marca && marca.value === "TEST" && inputOf("name").value.indexOf("TEST") === -1) {
      inputOf("name").value = "TEST " + inputOf("name").value.trim();
    }

    const text = summary();
    const payload = {
      tipo: "lead",
      pestana: "Cerrajeros",
      nombre: inputOf("name").value.trim(),
      empresa: checked("situacion")[0] ? checked("situacion")[0].value : "Cerrajero",
      email: inputOf("email").value.trim(),
      telefono: inputOf("phone").value.trim(),
      segmento: "Cerrajero (alta)",
      canal: "Web Alta cerrajero",
      responsable: "info@securllave.com",
      mensaje: text,
      notas: text,
      marca: (marca && marca.value) || "",
    };

    sending = true;
    if (submit) {
      submit.disabled = true;
      submit.textContent = "Enviando…";
    }

    const fileInputs = [...form.querySelectorAll('input[type="file"]')];
    const hasFile = fileInputs.some(function (el) { return el.files && el.files[0] && el.files[0].size; });
    const disabled = [];
    function mute(el) {
      if (!el || el.disabled) return;
      el.disabled = true;
      disabled.push(el);
    }
    fileInputs.forEach(function (el) {
      if (!el.files || !el.files[0] || !el.files[0].size) mute(el);
    });
    form.querySelectorAll("[data-rates]").forEach(function (box) {
      if (!box.hidden) return;
      box.querySelectorAll("input").forEach(mute);
    });
    const seguroExtra = document.getElementById("seguro-extra");
    if (seguroExtra && seguroExtra.hidden) seguroExtra.querySelectorAll("input").forEach(mute);
    const otrasWrap = document.getElementById("otras-wrap");
    if (otrasWrap && otrasWrap.hidden) otrasWrap.querySelectorAll("input").forEach(mute);

    let sheetsOk = false;
    let cfOk = false;
    try {
      const webhook = "https://script.google.com/macros/s/AKfycbzwTfyIuDz29_s1_yEUzLrjKBQGL_aBVET4pMndQ0s8SYlP_shxvBwvL-GYnwwDNlHUqA/exec";
      try {
        await fetch(webhook, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload),
        });
        sheetsOk = true;
      } catch (err) {
        console.warn("Sheets webhook warning:", err);
      }

      const init = {
        method: "POST",
        headers: { "X-Securllave-Client": "js" },
      };
      if (hasFile) {
        init.body = new FormData(form);
      } else {
        const body = new URLSearchParams();
        new FormData(form).forEach(function (value, key) {
          if (typeof File !== "undefined" && value instanceof File) return;
          body.append(key, value);
        });
        if (!body.has("form-name")) body.append("form-name", "alta-cerrajero");
        init.headers["Content-Type"] = "application/x-www-form-urlencoded";
        init.body = body.toString();
      }
      try {
        const res = await fetch("/api/forms", init);
        cfOk = res.ok;
      } catch (err) {
        console.warn("Cloudflare Forms warning:", err);
      }
    } finally {
      disabled.forEach(function (el) { el.disabled = false; });
      sending = false;
      if (submit) {
        submit.disabled = false;
        submit.textContent = "Enviar alta";
      }
    }

    if (sheetsOk || cfOk) {
      showThanks();
    } else if (errors) {
      errors.hidden = false;
      errors.textContent = "No se ha podido enviar. Escríbenos a info@securllave.com o llama al " + phoneForError() + ".";
    }
  }

  form.addEventListener("change", syncConditional);
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (step < total) goNext();
    else send();
  });
  if (next) next.addEventListener("click", goNext);
  if (prev) {
    prev.addEventListener("click", function () {
      clearErrors();
      if (step > 1) showStep(step - 1, true);
    });
  }
  form.addEventListener("input", function () {
    if (errors && !errors.hidden) clearErrors();
  });

  syncConditional();
  showStep(1, false);
}
