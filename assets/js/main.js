(() => {
  const canvas = document.querySelector('#particle-field');
  const context = canvas?.getContext('2d', { alpha: true });
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const aeroGateway = document.querySelector('.aero-gateway');
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let particles = [];
  let pointer = { x: -1000, y: -1000, active: false };
  let frame = 0;

  const makeParticles = () => {
    const amount = window.innerWidth < 650 ? 42 : 82;
    particles = Array.from({ length: amount }, (_, index) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.2,
      vy: (Math.random() - 0.5) * 0.2,
      radius: index % 9 === 0 ? 1.5 : 0.8,
      tint: index % 5 === 0 ? '154, 171, 255' : '201, 255, 66',
    }));
  };

  const resizeCanvas = () => {
    if (!canvas || !context) return;
    window.cancelAnimationFrame(frame);
    width = window.innerWidth;
    height = window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    makeParticles();
    drawFrame();
  };

  const drawFrame = () => {
    if (!context) return;
    context.clearRect(0, 0, width, height);

    if (pointer.active && !reducedMotion.matches) {
      const glow = context.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 235);
      glow.addColorStop(0, 'rgba(201, 255, 66, .065)');
      glow.addColorStop(1, 'rgba(201, 255, 66, 0)');
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height);
    }

    for (let i = 0; i < particles.length; i += 1) {
      const particle = particles[i];
      if (!reducedMotion.matches) {
        particle.x += particle.vx;
        particle.y += particle.vy;
        if (particle.x < -8) particle.x = width + 8;
        if (particle.x > width + 8) particle.x = -8;
        if (particle.y < -8) particle.y = height + 8;
        if (particle.y > height + 8) particle.y = -8;
      }

      for (let j = i + 1; j < particles.length; j += 1) {
        const other = particles[j];
        const dx = particle.x - other.x;
        const dy = particle.y - other.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 118) {
          context.beginPath();
          context.moveTo(particle.x, particle.y);
          context.lineTo(other.x, other.y);
          context.strokeStyle = `rgba(${particle.tint}, ${(1 - distance / 118) * 0.19})`;
          context.lineWidth = 0.65;
          context.stroke();
        }
      }

      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fillStyle = `rgba(${particle.tint}, .56)`;
      context.fill();
    }

    if (!reducedMotion.matches && !document.hidden) frame = window.requestAnimationFrame(drawFrame);
  };

  const updateScrollTrace = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    root.style.setProperty('--scroll-progress', progress.toFixed(4));

    if (!aeroGateway) return;
    if (reducedMotion.matches) {
      aeroGateway.style.setProperty('--portal-rise', '0px');
      aeroGateway.style.setProperty('--portal-copy-rise', '0px');
      aeroGateway.style.setProperty('--portal-scale', '1');
      aeroGateway.style.setProperty('--portal-opacity', '1');
      aeroGateway.style.setProperty('--portal-progress', '100%');
      aeroGateway.style.setProperty('--vortex-open', '1.12');
      aeroGateway.style.setProperty('--vortex-rotation', '0deg');
      return;
    }

    const bounds = aeroGateway.getBoundingClientRect();
    const transition = Math.min(1, Math.max(0, (window.innerHeight - bounds.top) / (window.innerHeight + bounds.height)));
    aeroGateway.style.setProperty('--portal-rise', `${Math.round((1 - transition) * 150)}px`);
    aeroGateway.style.setProperty('--portal-copy-rise', `${Math.round((1 - transition) * 48)}px`);
    aeroGateway.style.setProperty('--portal-scale', (0.84 + transition * 0.16).toFixed(3));
    aeroGateway.style.setProperty('--portal-opacity', (0.62 + transition * 0.38).toFixed(3));
    aeroGateway.style.setProperty('--portal-progress', `${Math.round(transition * 100)}%`);
    aeroGateway.style.setProperty('--vortex-open', (0.38 + transition * 0.76).toFixed(3));
    aeroGateway.style.setProperty('--vortex-rotation', `${Math.round((1 - transition) * -24)}deg`);
  };

  if (canvas && context) resizeCanvas();
  window.addEventListener('resize', resizeCanvas, { passive: true });
  window.addEventListener('resize', updateScrollTrace, { passive: true });
  window.addEventListener('scroll', updateScrollTrace, { passive: true });
  updateScrollTrace();

  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    pointer = { x: event.clientX, y: event.clientY, active: true };
  }, { passive: true });
  window.addEventListener('pointerleave', () => { pointer.active = false; }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) window.cancelAnimationFrame(frame);
    else if (!reducedMotion.matches) drawFrame();
  });

  reducedMotion.addEventListener?.('change', () => {
    window.cancelAnimationFrame(frame);
    if (reducedMotion.matches) drawFrame();
    else drawFrame();
    updateScrollTrace();
  });

  const revealItems = document.querySelectorAll('[data-reveal]');
  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    root.classList.add('motion-ready');
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    revealItems.forEach((item, index) => {
      item.style.setProperty('--reveal-delay', `${(index % 3) * 90}ms`);
      revealObserver.observe(item);
    });
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }
})();
