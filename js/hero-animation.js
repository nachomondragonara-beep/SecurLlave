(function () {
  'use strict';

  const svg = document.getElementById('securllave-hero-flow');
  if (!svg) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PHASE_DURATION_MS = 3500;
  const TOTAL_PHASES = 4;

  let currentPhase = 1;
  let timerId = null;
  let isVisible = true;

  function setPhase(phase) {
    currentPhase = phase;
    svg.setAttribute('data-phase', String(phase));
  }

  function startLoop() {
    if (prefersReducedMotion || timerId !== null || !isVisible) return;
    timerId = window.setInterval(function () {
      const next = currentPhase >= TOTAL_PHASES ? 1 : currentPhase + 1;
      setPhase(next);
    }, PHASE_DURATION_MS);
  }

  function stopLoop() {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  // Estado inicial inmediato
  setPhase(1);

  if (!prefersReducedMotion) {
    startLoop();

    // Pausa ahorro de batería cuando el Hero sale del viewport
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            isVisible = entry.isIntersecting;
            if (isVisible) {
              startLoop();
            } else {
              stopLoop();
            }
          });
        },
        { threshold: 0.15 }
      );
      observer.observe(svg);
    }

    // Pausa cuando el usuario cambia de pestaña
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stopLoop();
      } else if (isVisible) {
        startLoop();
      }
    });
  }
})();