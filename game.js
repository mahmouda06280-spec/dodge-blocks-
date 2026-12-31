(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  const floorEl = document.getElementById("floor");
  const scoreEl = document.getElementById("score");
  const nextFloorScoreEl = document.getElementById("next-floor-score");
  const bestEl = document.getElementById("best");
  const heartsEl = document.getElementById("hearts");
  const energyFillEl = document.getElementById("energy-fill");
  const energyTextEl = document.getElementById("energy-text");
  const soundBtn = document.getElementById("sound-btn");

  const btnLeft = document.getElementById("btn-left");
  const btnRight = document.getElementById("btn-right");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayMsg = document.getElementById("overlay-msg");
  const startBtn = document.getElementById("start-btn");

  const BEST_KEY = "dodge_blocks_neon_best_v1";
  const FLOOR_STEP = 1000;

  let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
  bestEl.textContent = String(bestScore);

  // Audio synthesizer (no external assets needed)
  let audioCtx = null;
  let soundEnabled = true;

  function ensureAudio() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone({ freq = 440, endFreq = null, duration = 0.12, type = "sine", gain = 0.08 }) {
    const ctxAudio = ensureAudio();
    if (!ctxAudio) return;

    const now = ctxAudio.currentTime;
    const osc = ctxAudio.createOscillator();
    const g = ctxAudio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(ctxAudio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const sfx = {
    laserWarn: () => playTone({ freq: 880, endFreq: 1220, duration: 0.14, type: "sawtooth", gain: 0.045 }),
    laserFire: () => playTone({ freq: 520, endFreq: 150, duration: 0.22, type: "square", gain: 0.055 }),
    hit: () => playTone({ freq: 190, endFreq: 52, duration: 0.32, type: "sawtooth", gain: 0.12 }),
    levelUp: () => {
      playTone({ freq: 523.25, duration: 0.12, type: "triangle", gain: 0.09 });
      setTimeout(() => playTone({ freq: 783.99, duration: 0.18, type: "triangle", gain: 0.09 }), 110);
    }
  };

  soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundBtn.textContent = soundEnabled ? "🔊 الصوت: يعمل" : "🔇 الصوت: مكتوم";
    if (soundEnabled) {
      ensureAudio();
      sfx.levelUp();
    }
  });

  // Responsive full-stage canvas sizing
  let viewW = 800;
  let viewH = 520;

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = Math.max(320, rect.width);
    viewH = Math.max(320, rect.height);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (player) {
      player.y = viewH - 54;
      player.x = Math.min(Math.max(18, player.x), viewW - player.r - 18);
    }
  }

  // Stars background
  const stars = Array.from({ length: 85 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.7 + Math.random() * 1.9,
    speed: 0.02 + Math.random() * 0.09,
    alpha: 0.35 + Math.random() * 0.65
  }));

  const player = {
    x: 400,
    y: 450,
    r: 14,
    baseSpeed: 390,
    invulnTimer: 0
  };

  let beams = [];     // Falling neon laser bars
  let lasers = [];    // Timed warning -> active laser lanes
  let particles = [];

  let score = 0;
  let floor = 1;
  let lives = 3;
  let energy = 100;
  let running = false;
  let paused = false;
  let lastTime = 0;
  let beamTimer = 0;
  let laserTimer = 0;
  let bannerTimer = 0;
  let shakeTimer = 0;

  const input = { left: false, right: false };

  function getFloorFromScore(s) {
    return Math.floor(s / FLOOR_STEP) + 1;
  }

  function getSpeedMultiplier(f) {
    if (f <= 1) return 1.0;
    if (f === 2) return 2.9; // قفزة سريعة جداً من الدور الثاني
    return 2.9 + (f - 2) * 0.6; // استمرار ما لا نهاية
  }

  function syncHud() {
    floorEl.textContent = String(floor);
    scoreEl.textContent = String(Math.floor(score));
    nextFloorScoreEl.textContent = String(floor * FLOOR_STEP);
    bestEl.textContent = String(Math.floor(bestScore));
    heartsEl.textContent = "♥".repeat(Math.max(0, lives)) + "♡".repeat(Math.max(0, 3 - lives));

    const pct = Math.max(0, Math.min(100, Math.round(energy)));
    energyFillEl.style.width = `${pct}%`;
    energyTextEl.textContent = `${pct}%`;
  }

  function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 220;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color
      });
    }
  }

  function resetGame() {
    resizeCanvas();
    player.x = viewW / 2;
    player.y = viewH - 54;
    player.invulnTimer = 0;

    beams = [];
    lasers = [];
    particles = [];

    score = 0;
    floor = 1;
    lives = 3;
    energy = 100;
    beamTimer = 0.25;
    laserTimer = floor >= 2 ? 1.2 : 2.8;
    bannerTimer = 0;
    shakeTimer = 0;
    paused = false;

    syncHud();
  }

  function startGame() {
    ensureAudio();
    resetGame();
    running = true;
    overlay.classList.add("hidden");
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function gameOver() {
    running = false;
    const finalScore = Math.floor(score);
    if (finalScore > bestScore) {
      bestScore = finalScore;
      localStorage.setItem(BEST_KEY, String(bestScore));
    }
    syncHud();
    overlayTitle.textContent = "انتهت الجولة";
    overlayMsg.textContent = `وصلت للدور ${floor} — النقاط: ${finalScore} — الأعلى: ${Math.floor(bestScore)}`;
    startBtn.textContent = "إعادة اللعب";
    overlay.classList.remove("hidden");
  }

  function damagePlayer(x, y) {
    if (player.invulnTimer > 0 || !running) return;
    lives -= 1;
    energy = Math.max(0, energy - 30);
    player.invulnTimer = 1.1;
    shakeTimer = 0.28;
    sfx.hit();
    spawnParticles(x, y, "#fb7185", 22);
    syncHud();

    if (lives <= 0) {
      gameOver();
    }
  }

  function spawnBeam() {
    const mult = getSpeedMultiplier(floor);
    const w = 14 + Math.random() * 14;
    const h = 44 + Math.random() * 48;
    const x = 18 + Math.random() * Math.max(40, viewW - 36 - w);
    const speed = (165 + Math.random() * 115) * mult;

    const palette = floor >= 2
      ? ["#ff4d6d", "#ff8fa3", "#c084fc"]
      : ["#38bdf8", "#818cf8", "#f472b6"];

    beams.push({
      x,
      y: -h,
      w,
      h,
      speed,
      color: palette[Math.floor(Math.random() * palette.length)]
    });
  }

  function spawnLaserLane() {
    const w = floor >= 2 ? 28 + Math.random() * 22 : 24;
    const x = 24 + Math.random() * Math.max(40, viewW - 48 - w);
    lasers.push({
      x,
      w,
      state: "warn", // warn -> active
      timer: floor >= 2 ? 0.55 : 0.85,
      activeDuration: floor >= 2 ? 0.55 : 0.45,
      dealtDamage: false
    });
    sfx.laserWarn();
  }

  function circleRectHit(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < cr * cr;
  }

  function update(dt) {
    if (paused) return;

    const mult = getSpeedMultiplier(floor);

    // Stars drift
    for (const s of stars) {
      s.y += s.speed * mult * dt * 0.65;
      if (s.y > 1) {
        s.y = 0;
        s.x = Math.random();
      }
    }

    // Score & floor progression
    score += dt * (95 * mult);
    const nextFloor = getFloorFromScore(score);
    if (nextFloor > floor) {
      floor = nextFloor;
      bannerTimer = 1.6;
      lives = Math.min(3, lives + 1);
      energy = 100;
      sfx.levelUp();
    }

    // Player movement
    let dir = 0;
    if (input.left) dir -= 1;
    if (input.right) dir += 1;

    const speed = player.baseSpeed * Math.min(2.1, 1 + (mult - 1) * 0.25);
    player.x += dir * speed * dt;
    player.x = Math.max(player.r + 10, Math.min(viewW - player.r - 10, player.x));

    if (player.invulnTimer > 0) {
      player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    }
    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
    }
    if (bannerTimer > 0) {
      bannerTimer = Math.max(0, bannerTimer - dt);
    }

    // Energy recharge
    energy = Math.min(100, energy + dt * (dir !== 0 ? 14 : 9));

    // Spawn beams
    beamTimer -= dt;
    if (beamTimer <= 0) {
      spawnBeam();
      beamTimer = Math.max(0.12, 0.56 / mult);
    }

    // Spawn laser lanes
    laserTimer -= dt;
    if (laserTimer <= 0) {
      spawnLaserLane();
      laserTimer = floor >= 2 ? Math.max(0.65, 1.55 / (mult * 0.55)) : 2.9;
    }

    // Update beams
    for (let i = beams.length - 1; i >= 0; i--) {
      const b = beams[i];
      b.y += b.speed * dt;
      if (circleRectHit(player.x, player.y, player.r * 0.85, b.x, b.y, b.w, b.h)) {
        damagePlayer(player.x, player.y);
        beams.splice(i, 1);
        continue;
      }
      if (b.y > viewH + 80) beams.splice(i, 1);
    }

    // Update lasers
    for (let i = lasers.length - 1; i >= 0; i--) {
      const l = lasers[i];
      l.timer -= dt;

      if (l.state === "warn" && l.timer <= 0) {
        l.state = "active";
        l.timer = l.activeDuration;
        sfx.laserFire();
      } else if (l.state === "active") {
        if (!l.dealtDamage && circleRectHit(player.x, player.y, player.r * 0.85, l.x, 0, l.w, viewH)) {
          l.dealtDamage = true;
          damagePlayer(player.x, player.y);
        }
        if (l.timer <= 0) {
          lasers.splice(i, 1);
        }
      }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    syncHud();
  }

  function draw() {
    ctx.save();

    if (shakeTimer > 0) {
      const mag = shakeTimer * 28;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, viewH);
    if (floor >= 2) {
      bg.addColorStop(0, "#140924");
      bg.addColorStop(1, "#060916");
    } else {
      bg.addColorStop(0, "#0b1530");
      bg.addColorStop(1, "#050814");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, viewW, viewH);

    // Stars
    for (const s of stars) {
      ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x * viewW, s.y * viewH, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Laser lanes
    for (const l of lasers) {
      if (l.state === "warn") {
        ctx.save();
        ctx.fillStyle = "rgba(251, 113, 133, 0.14)";
        ctx.fillRect(l.x, 0, l.w, viewH);
        ctx.setLineDash([8, 8]);
        ctx.strokeStyle = "rgba(253, 164, 175, 0.85)";
        ctx.lineWidth = 2;
        ctx.strokeRect(l.x, 0, l.w, viewH);
        ctx.restore();
      } else {
        ctx.save();
        ctx.shadowColor = "#fb7185";
        ctx.shadowBlur = 22;
        const grad = ctx.createLinearGradient(l.x, 0, l.x + l.w, 0);
        grad.addColorStop(0, "rgba(244, 63, 94, 0.25)");
        grad.addColorStop(0.5, "#fff1f2");
        grad.addColorStop(1, "rgba(244, 63, 94, 0.25)");
        ctx.fillStyle = grad;
        ctx.fillRect(l.x, 0, l.w, viewH);
        ctx.restore();
      }
    }

    // Falling beams
    for (const b of beams) {
      ctx.save();
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 14;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.restore();
    }

    // Player orb
    const blink = player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0;
    if (!blink) {
      ctx.save();
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floor-up banner
    if (bannerTimer > 0) {
      ctx.save();
      ctx.fillStyle = "rgba(7, 12, 28, 0.85)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.6)";
      ctx.lineWidth = 2;
      const bw = Math.min(340, viewW - 40);
      const bx = (viewW - bw) / 2;
      const by = viewH / 2 - 42;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, 84, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.font = "800 24px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`الدور ${floor} — تسارع أعلى!`, viewW / 2, viewH / 2);
      ctx.restore();
    }

    ctx.restore();
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    update(dt);
    draw();

    if (running) requestAnimationFrame(loop);
  }

  // Controls
  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      input.left = true;
      btnLeft.classList.add("active");
    }
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      input.right = true;
      btnRight.classList.add("active");
    }
    if (e.key === "p" || e.key === "P") {
      if (running) paused = !paused;
    }
    if (e.key === "m" || e.key === "M") {
      soundBtn.click();
    }
    if (e.key === "r" || e.key === "R") {
      startGame();
    }
    if (!running && (e.key === "Enter" || e.key === " ")) {
      startGame();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      input.left = false;
      btnLeft.classList.remove("active");
    }
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      input.right = false;
      btnRight.classList.remove("active");
    }
  });

  function bindBtn(el, key) {
    const down = (e) => {
      e.preventDefault();
      ensureAudio();
      input[key] = true;
      el.classList.add("active");
    };
    const up = () => {
      input[key] = false;
      el.classList.remove("active");
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointerleave", up);
    el.addEventListener("pointercancel", up);
  }

  bindBtn(btnLeft, "left");
  bindBtn(btnRight, "right");

  startBtn.addEventListener("click", startGame);
  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
  syncHud();
  draw();
})(); 
