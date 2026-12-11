/* Escenas al hacer scroll y explorador de precios. Las cifras salen de js/precios-public.js. */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll("[data-story]").forEach(function (story) {
    var steps = story.querySelectorAll("[data-scene]");
    var scenes = story.querySelectorAll("[data-phone]");
    if (!steps.length || !scenes.length) return;

    function show(id) {
      steps.forEach(function (step) {
        var on = step.getAttribute("data-scene") === id;
        step.classList.toggle("is-active", on);
        if (on) step.setAttribute("aria-current", "step");
        else step.removeAttribute("aria-current");
      });
      scenes.forEach(function (scene) {
        scene.classList.toggle("is-on", scene.getAttribute("data-phone") === id);
      });
    }

    show(steps[0].getAttribute("data-scene"));
    if (!("IntersectionObserver" in window)) return;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) show(entry.target.getAttribute("data-scene"));
      });
    }, { rootMargin: "-45% 0px -45% 0px", threshold: 0.01 });
    steps.forEach(function (step) { observer.observe(step); });
  });

  var prices = window.SECURLLAVE_PRECIOS || {};
  function priceKey(name) {
    return "__" + "P_" + name + "__";
  }
  var keys = {
    golpe: { dia: priceKey("GOLPE_DIA"), otra: priceKey("GOLPE_OTRA") },
    llave: { dia: priceKey("LLAVE_DIA"), otra: priceKey("LLAVE_OTRA") },
    acorazada: { dia: priceKey("ACORAZADA_DIA"), otra: priceKey("ACORAZADA_OTRA") }
  };
  var explorer = document.querySelector("[data-explorer]");
  if (explorer) {
    var figure = explorer.querySelector("[data-price]");
    var service = "golpe";
    var band = "dia";
    var frame = 0;

    function amount(name) {
      var raw = prices[name];
      if (raw == null || String(raw).trim() === "") return null;
      var n = Number(String(raw).replace(",", "."));
      return Number.isFinite(n) ? n : null;
    }

    function paint(value) {
      if (!figure) return;
      figure.textContent = String(Math.round(value));
    }

    function go() {
      var value = amount(keys[service][band]);
      if (value == null || !figure) return;
      var from = Number(figure.textContent) || value;
      if (reduce || from === value) {
        paint(value);
        return;
      }
      var start = performance.now();
      cancelAnimationFrame(frame);
      function tick(now) {
        var t = Math.min(1, (now - start) / 420);
        var eased = 1 - Math.pow(1 - t, 3);
        paint(from + (value - from) * eased);
        if (t < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }

    explorer.addEventListener("click", function (event) {
      var button = event.target.closest("button");
      if (!button || !explorer.contains(button)) return;
      var nextService = button.getAttribute("data-service");
      var nextBand = button.getAttribute("data-band");
      if (nextService) service = nextService;
      if (nextBand) band = nextBand;
      var group = button.parentElement;
      if (group) {
        group.querySelectorAll("button").forEach(function (peer) {
          peer.setAttribute("aria-pressed", peer === button ? "true" : "false");
        });
      }
      go();
    });
  }

  document.querySelectorAll(".media-video").forEach(function (video) {
    var file = video.getAttribute("data-file");
    if (!file) return;
    video.hidden = true;
    video.addEventListener("loadeddata", function () {
      var slot = video.closest(".media-slot");
      if (slot) slot.classList.add("is-playing");
      video.hidden = false;
      if (!reduce) video.play().catch(function () {});
    });
    fetch(file, { method: "HEAD" }).then(function (res) {
      if (res.ok) video.src = file;
    }).catch(function () {});
  });
})();
