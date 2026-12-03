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
    if (document.hidden) {
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(gameFrame);
      gameLastTime = 0;
    } else {
      if (!reducedMotion.matches) drawFrame();
      if (gameState === 'playing') gameFrame = window.requestAnimationFrame(gameTick);
    }
  });

  reducedMotion.addEventListener?.('change', () => {
    window.cancelAnimationFrame(frame);
    if (reducedMotion.matches) drawFrame();
    else drawFrame();
    updateScrollTrace();
  });

  const gameCanvas = document.querySelector('.dino-game');
  const gameContext = gameCanvas?.getContext('2d');
  const gameButton = document.querySelector('.arcade-button');
  const gameStatus = document.querySelector('.arcade-status');
  const leaderboardForm = document.querySelector('.score-submit');
  let gameFrame = 0;
  let gameState = 'ready';
  let gameLastTime = 0;
  let gameScore = 0;
  let gameSpeed = 285;
  let gameCloudOffset = 0;
  let gameObstacles = [];
  let nextObstacle = 440;
  const gameWidth = 900;
  const gameHeight = 260;
  const groundY = 211;
  const dino = { x: 92, y: groundY - 48, width: 39, height: 48, velocityY: 0, grounded: true, step: 0 };
  let bestScore = 0;
  try { bestScore = Number(window.localStorage.getItem('arrigui-dino-best')) || 0; } catch { /* Storage may be disabled. */ }

  const announceGame = (message) => { if (gameStatus) gameStatus.textContent = message; };
  const drawDino = () => {
    const ctx = gameContext;
    if (!ctx) return;
    const x = dino.x;
    const y = dino.y;
    ctx.fillStyle = '#07516a';
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 19); ctx.lineTo(x + 6, y + 9); ctx.lineTo(x + 14, y + 4);
    ctx.lineTo(x + 16, y - 2); ctx.lineTo(x + 22, y + 4); ctx.lineTo(x + 29, y + 4);
    ctx.lineTo(x + 36, y + 10); ctx.lineTo(x + 38, y + 24); ctx.lineTo(x + 35, y + 35);
    ctx.lineTo(x + 12, y + 35); ctx.lineTo(x + 8, y + 29); ctx.lineTo(x + 1, y + 30);
    ctx.lineTo(x - 3, y + 27); ctx.lineTo(x + 4, y + 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f5ffff'; ctx.fillRect(x + 28, y + 11, 5, 5);
    ctx.fillStyle = '#07364a'; ctx.fillRect(x + 31, y + 12, 2, 3);
    ctx.fillStyle = '#168da0'; ctx.fillRect(x + 34, y + 23, 3, 2);
    if (!dino.grounded || gameState !== 'playing') {
      ctx.fillStyle = '#07516a'; ctx.fillRect(x + 12, y + 33, 7, 14); ctx.fillRect(x + 25, y + 33, 7, 14);
      ctx.fillRect(x + 34, y + 21, 11, 4);
    } else {
      const alternate = Math.floor(dino.step) % 2 === 0;
      ctx.fillStyle = '#07516a';
      ctx.fillRect(x + 12, y + 33, 7, alternate ? 12 : 8);
      ctx.fillRect(x + 25, y + 33, 7, alternate ? 8 : 12);
      ctx.fillRect(x + 33, y + 21, 11, 4);
      ctx.fillRect(x + 11, y + (alternate ? 44 : 40), 10, 4);
      ctx.fillRect(x + 24, y + (alternate ? 40 : 44), 10, 4);
    }
  };

  const drawGame = () => {
    const ctx = gameContext;
    if (!ctx) return;
    ctx.clearRect(0, 0, gameWidth, gameHeight);
    const sky = ctx.createLinearGradient(0, 0, 0, gameHeight);
    sky.addColorStop(0, '#9debf3'); sky.addColorStop(.7, '#d7f7e7'); sky.addColorStop(1, '#b7e9ca');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, gameWidth, gameHeight);
    ctx.fillStyle = 'rgba(255,255,255,.48)';
    for (let i = 0; i < 4; i += 1) {
      const cloudX = ((i * 248 - gameCloudOffset * (.28 + i * .04)) % 1050 + 1050) % 1050 - 70;
      const cloudY = 43 + (i % 2) * 26;
      ctx.beginPath(); ctx.ellipse(cloudX, cloudY, 28, 8, 0, 0, Math.PI * 2); ctx.ellipse(cloudX - 14, cloudY + 1, 12, 9, 0, 0, Math.PI * 2); ctx.ellipse(cloudX + 12, cloudY, 14, 11, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(51,166,142,.15)';
    ctx.beginPath(); ctx.moveTo(0, 179); ctx.quadraticCurveTo(165, 129, 318, 179); ctx.quadraticCurveTo(500, 135, 660, 178); ctx.quadraticCurveTo(800, 144, 900, 176); ctx.lineTo(900, groundY); ctx.lineTo(0, groundY); ctx.fill();
    ctx.strokeStyle = 'rgba(12,105,116,.56)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(gameWidth, groundY); ctx.stroke();
    ctx.fillStyle = 'rgba(20,120,127,.45)';
    for (let i = 0; i < 28; i += 1) {
      const dashX = ((i * 43 - gameCloudOffset * .8) % 950 + 950) % 950;
      ctx.fillRect(dashX, groundY + 12 + (i % 3) * 5, 11 + (i % 4) * 3, 2);
    }
    gameObstacles.forEach((obstacle) => {
      const x = obstacle.x;
      ctx.fillStyle = obstacle.color;
      ctx.fillRect(x + 8, groundY - obstacle.height, 14, obstacle.height);
      ctx.fillRect(x, groundY - obstacle.height + 15, 10, 8);
      ctx.fillRect(x + 1, groundY - obstacle.height + 8, 8, 17);
      ctx.fillRect(x + 20, groundY - obstacle.height + 24, 10, 8);
      ctx.fillRect(x + 22, groundY - obstacle.height + 17, 8, 17);
      ctx.fillStyle = 'rgba(223,255,203,.72)';
      ctx.fillRect(x + 11, groundY - obstacle.height + 7, 2, Math.max(5, obstacle.height - 16));
    });
    drawDino();
    ctx.textAlign = 'right'; ctx.font = 'bold 17px ui-monospace, monospace'; ctx.fillStyle = '#07516a';
    ctx.fillText(`HI ${String(bestScore).padStart(5, '0')}   ${String(Math.floor(gameScore)).padStart(5, '0')}`, 866, 30);
    if (gameState !== 'playing') {
      ctx.fillStyle = 'rgba(5,62,78,.82)'; ctx.textAlign = 'center'; ctx.font = '600 14px ui-monospace, monospace';
      ctx.fillText(gameState === 'ready' ? 'PULSA INICIAR PARA JUGAR' : '¡FIN DE LA PARTIDA!', 450, 116);
      ctx.font = '11px ui-monospace, monospace'; ctx.fillStyle = 'rgba(5,62,78,.65)';
      ctx.fillText(gameState === 'ready' ? 'ESPACIO · FLECHA ARRIBA · TOCAR' : 'SALTA PARA VOLVER A INTENTARLO', 450, 139);
    }
  };

  const finishGame = () => {
    gameState = 'over';
    window.cancelAnimationFrame(gameFrame);
    gameFrame = 0;
    if (gameScore > bestScore) {
      bestScore = Math.floor(gameScore);
      try { window.localStorage.setItem('arrigui-dino-best', String(bestScore)); } catch { /* Keep this run playable without storage. */ }
    }
    announceGame(`Partida terminada: ${Math.floor(gameScore)} puntos. Escribe tu apodo debajo del juego para entrar al ranking.`);
    if (Math.floor(gameScore) > 0) {
      const finalScore = Math.floor(gameScore);
      window.ARRIGUI_PENDING_SCORE = finalScore;
      if (leaderboardForm) {
        leaderboardForm.hidden = false;
        leaderboardForm.classList.remove('score-submit-ready');
        void leaderboardForm.offsetWidth;
        leaderboardForm.classList.add('score-submit-ready');
        leaderboardForm.elements.nickname?.focus({ preventScroll: true });
      }
      window.dispatchEvent(new CustomEvent('arrigui:score-ready', { detail: { score: finalScore } }));
    }
    if (gameButton) gameButton.innerHTML = 'JUGAR DE NUEVO <span aria-hidden="true">↗</span>';
    drawGame();
  };

  const gameTick = (timestamp) => {
    if (gameState !== 'playing' || !gameContext) return;
    const delta = gameLastTime ? Math.min((timestamp - gameLastTime) / 1000, .032) : 0;
    gameLastTime = timestamp;
    gameScore += delta * 10;
    // Ramp the pace slowly and cap it so jumps remain manageable.
    gameSpeed = Math.min(440, 285 + gameScore * 0.45);
    gameCloudOffset += gameSpeed * delta;
    dino.step += delta * 11;
    dino.velocityY += 1580 * delta;
    dino.y += dino.velocityY * delta;
    if (dino.y >= groundY - dino.height) { dino.y = groundY - dino.height; dino.velocityY = 0; dino.grounded = true; }
    gameObstacles.forEach((obstacle) => { obstacle.x -= gameSpeed * delta; });
    gameObstacles = gameObstacles.filter((obstacle) => obstacle.x > -45);
    nextObstacle -= gameSpeed * delta;
    if (nextObstacle <= 0) {
      const height = 31 + Math.random() * 23;
      gameObstacles.push({ x: gameWidth + 20, height, color: Math.random() > .5 ? '#268c72' : '#38a47c' });
      // Keep a generous time gap between cacti even as the world speeds up.
      nextObstacle = gameSpeed * (1.45 + Math.random() * 0.3);
    }
    const dinoBox = { left: dino.x + 5, right: dino.x + dino.width - 2, top: dino.y + 5, bottom: dino.y + dino.height };
    const hit = gameObstacles.some((obstacle) => dinoBox.right > obstacle.x + 2 && dinoBox.left < obstacle.x + 29 && dinoBox.bottom > groundY - obstacle.height + 3 && dinoBox.top < groundY);
    if (hit) { finishGame(); return; }
    drawGame();
    gameFrame = window.requestAnimationFrame(gameTick);
  };

  const beginGame = () => {
    window.cancelAnimationFrame(gameFrame);
    gameState = 'playing'; gameLastTime = 0; gameScore = 0; gameSpeed = 285; gameCloudOffset = 0; gameObstacles = []; nextObstacle = 440;
    dino.y = groundY - dino.height; dino.velocityY = 0; dino.grounded = true; dino.step = 0;
    if (gameButton) gameButton.innerHTML = 'REINICIAR PARTIDA <span aria-hidden="true">↻</span>';
    announceGame('Partida en curso. Usa espacio, flecha arriba o toca el juego para saltar.');
    drawGame(); gameFrame = window.requestAnimationFrame(gameTick);
  };

  const jump = () => {
    if (gameState !== 'playing') { beginGame(); dino.velocityY = -590; dino.grounded = false; return; }
    if (!dino.grounded) return;
    dino.velocityY = -590; dino.grounded = false; dino.step = 0;
  };

  if (gameCanvas && gameContext) {
    drawGame();
    gameButton?.addEventListener('click', () => {
      if (gameState === 'playing') beginGame();
      else { beginGame(); gameCanvas.focus({ preventScroll: true }); }
    });
    gameCanvas.addEventListener('keydown', (event) => {
      if (event.code === 'Space' || event.code === 'ArrowUp') { event.preventDefault(); jump(); }
    });
    gameCanvas.addEventListener('pointerdown', (event) => { event.preventDefault(); jump(); gameCanvas.focus({ preventScroll: true }); });
  }

  const arcadeLauncher = document.querySelector('.arcade-enter');
  const arcadeTransition = document.querySelector('.arcade-transition');
  const arcadeDialog = document.querySelector('.arcade-mode');
  const arcadeExit = document.querySelector('.arcade-exit');
  let arcadeTransitioning = false;

  const openArcade = () => {
    if (!arcadeDialog || arcadeDialog.open || arcadeTransitioning) return;
    arcadeTransitioning = true;
    arcadeLauncher?.setAttribute('aria-busy', 'true');
    arcadeTransition?.classList.add('is-launching');
    if (reducedMotion.matches) {
      arcadeDialog.showModal();
      arcadeExit?.focus({ preventScroll: true });
      arcadeLauncher?.removeAttribute('aria-busy');
      arcadeTransitioning = false;
      return;
    }
    window.setTimeout(() => {
      arcadeTransition?.classList.remove('is-launching');
      arcadeDialog.showModal();
      arcadeExit?.focus({ preventScroll: true });
      arcadeLauncher?.removeAttribute('aria-busy');
      arcadeTransitioning = false;
    }, 460);
  };

  const closeArcade = () => {
    if (!arcadeDialog?.open || arcadeTransitioning) return;
    arcadeTransitioning = true;
    arcadeDialog.classList.add('is-closing');
    if (reducedMotion.matches) {
      arcadeDialog.classList.remove('is-closing');
      arcadeDialog.close();
      arcadeTransitioning = false;
      window.dispatchEvent(new Event('arrigui:arcade-close'));
      return;
    }
    window.setTimeout(() => {
      arcadeDialog.classList.remove('is-closing');
      arcadeDialog.close();
      arcadeTransitioning = false;
      window.dispatchEvent(new Event('arrigui:arcade-close'));
    }, 360);
  };

  arcadeLauncher?.addEventListener('click', openArcade);
  arcadeExit?.addEventListener('click', closeArcade);
  arcadeDialog?.addEventListener('cancel', (event) => { event.preventDefault(); closeArcade(); });
  arcadeDialog?.addEventListener('click', (event) => { if (event.target === arcadeDialog) closeArcade(); });
  arcadeDialog?.addEventListener('close', () => {
    if (arcadeLauncher) arcadeLauncher.focus({ preventScroll: true });
  });
  window.addEventListener('arrigui:arcade-close', () => {
    if (gameState !== 'playing') return;
    window.cancelAnimationFrame(gameFrame);
    gameFrame = 0;
    gameState = 'ready';
    gameLastTime = 0;
    if (gameButton) gameButton.innerHTML = 'INICIAR PARTIDA <span aria-hidden="true">↗</span>';
    announceGame('Partida pausada al salir del arcade.');
    drawGame();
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
