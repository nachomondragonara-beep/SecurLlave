(function () {
  'use strict';

  const svg = document.getElementById('securllave-hero-flow');
  if (!svg) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) return;

  function setPlayState(state) {
    svg.style.animationPlayState = state;
    const animatedNodes = svg.querySelectorAll('*');
    for (let i = 0; i < animatedNodes.length; i++) {
      animatedNodes[i].style.animationPlayState = state;
    }
  }

  function restartCycleFromZero() {
    const animatedNodes = svg.querySelectorAll('*');
    for (let i = 0; i < animatedNodes.length; i++) {
      const el = animatedNodes[i];
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
    }
  }

  restartCycleFromZero();

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          setPlayState(entry.isIntersecting ? 'running' : 'paused');
        });
      },
      { threshold: 0.15 }
    );
    observer.observe(svg);
  }

  document.addEventListener('visibilitychange', function () {
    setPlayState(document.hidden ? 'paused' : 'running');
  });
})();
