(function () {
  const canvas = document.getElementById("fireworks-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let particles = [];
  let autoTimer = 0;

  const COLORS = [
    "rgba(212, 175, 55, 0.85)",
    "rgba(255, 248, 220, 0.75)",
    "rgba(255, 200, 120, 0.7)",
    "rgba(220, 80, 70, 0.55)",
    "rgba(255, 230, 180, 0.65)",
  ];

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
  }

  function randomColor() {
    return COLORS[Math.floor(Math.random() * COLORS.length)];
  }

  function createBurst(x, y, count) {
    const n = count || 48 + Math.floor(Math.random() * 24);
    for (let i = 0; i < n; i++) {
      const angle = (Math.PI * 2 * i) / n + Math.random() * 0.2;
      const speed = 1.2 + Math.random() * 3.5;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.012 + Math.random() * 0.018,
        color: randomColor(),
        size: 1 + Math.random() * 1.5,
        trail: [],
      });
    }
  }

  function launchFirework() {
    const x = width * (0.15 + Math.random() * 0.7);
    const y = height * (0.12 + Math.random() * 0.35);
    createBurst(x, y);
  }

  function update() {
    particles = particles.filter((p) => p.life > 0.02);
    particles.forEach((p) => {
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 4) p.trail.shift();

      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.04;
      p.vx *= 0.98;
      p.vy *= 0.98;
      p.life -= p.decay;
    });
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    particles.forEach((p) => {
      if (p.trail.length > 1) {
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let i = 1; i < p.trail.length; i++) {
          ctx.lineTo(p.trail[i].x, p.trail[i].y);
        }
        ctx.strokeStyle = p.color.replace(/[\d.]+\)$/, `${p.life * 0.35})`);
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fillStyle = p.color.replace(/[\d.]+\)$/, `${p.life * 0.9})`);
      ctx.fill();
    });
  }

  function loop(timestamp) {
    if (!autoTimer) autoTimer = timestamp;
    if (timestamp - autoTimer > 2800 + Math.random() * 2000) {
      launchFirework();
      autoTimer = timestamp;
    }
    update();
    draw();
    requestAnimationFrame(loop);
  }

  window.fireworksBurst = function (times) {
    const n = times || 2;
    for (let i = 0; i < n; i++) {
      setTimeout(() => launchFirework(), i * 350);
    }
  };

  resize();
  window.addEventListener("resize", resize);
  setTimeout(launchFirework, 600);
  requestAnimationFrame(loop);
})();
