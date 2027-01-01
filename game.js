(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  const appEl = document.getElementById("app");
  const floorEl = document.getElementById("floor");
  const scoreEl = document.getElementById("score");
  const nextFloorScoreEl = document.getElementById("next-floor-score");
  const bestEl = document.getElementById("best");
  const heartsEl = document.getElementById("hearts");
  const energyFillEl = document.getElementById("energy-fill");
  const energyTextEl = document.getElementById("energy-text");
  const soundBtn = document.getElementById("sound-btn");
  const pauseBtn = document.getElementById("pause-btn");

  const btnLeft = document.getElementById("btn-left");
  const btnRight = document.getElementById("btn-right");
  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayMsg = document.getElementById("overlay-msg");
  const startBtn = document.getElementById("start-btn");
  const resumeBtn = document.getElementById("resume-btn");
  const homeBtn = document.getElementById("home-btn");
  const shopPanel = document.getElementById("shop-panel");
  const coinsCountEl = document.getElementById("coins-count");

  const BEST_KEY = "dodge_blocks_neon_best_v6";
  const COINS_KEY = "dodge_blocks_coins_v1";
  const SKIN_KEY = "dodge_blocks_skin_v1";
  const OWNED_SKINS_KEY = "dodge_blocks_owned_skins_v1";

  const SKINS = [
    { id: "classic", name: "نيون أبيض", color: "#f8fafc", glow: "#38bdf8", price: 0 },
    { id: "gold", name: "ذهبي ملكي", color: "#fde047", glow: "#f59e0b", price: 150 },
    { id: "emerald", name: "زمردي", color: "#6ee7b7", glow: "#10b981", price: 300 },
    { id: "plasma", name: "بلازما", color: "#f9a8d4", glow: "#ec4899", price: 500 }
  ];

  let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
  let coins = Number(localStorage.getItem(COINS_KEY) || 0);
  let ownedSkins = JSON.parse(localStorage.getItem(OWNED_SKINS_KEY) || '["classic"]');
  let activeSkinId = localStorage.getItem(SKIN_KEY) || "classic";
  if (!ownedSkins.includes("classic")) ownedSkins.push("classic");

  bestEl.textContent = String(bestScore);
  if (coinsCountEl) coinsCountEl.textContent = String(coins);

  function getActiveSkin() {
    return SKINS.find((s) => s.id === activeSkinId) || SKINS[0];
  }

  function saveProgression() {
    localStorage.setItem(COINS_KEY, String(coins));
    localStorage.setItem(OWNED_SKINS_KEY, JSON.stringify(ownedSkins));
    localStorage.setItem(SKIN_KEY, activeSkinId);
    if (coinsCountEl) coinsCountEl.textContent = String(coins);
  }

  function renderShop() {
    if (!shopPanel) return;
    shopPanel.innerHTML = "";
    for (const skin of SKINS) {
      const owned = ownedSkins.includes(skin.id);
      const selected = activeSkinId === skin.id;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "shop-item" + (selected ? " active" : "");
      btn.innerHTML = `
        <span class="skin-dot" style="background:${skin.color};box-shadow:0 0 10px ${skin.glow}"></span>
        <span>${skin.name}</span>
        <small>${selected ? "مفعل" : owned ? "اختيار" : `${skin.price} عملة`}</small>
      `;
      btn.addEventListener("click", () => {
        if (owned) {
          activeSkinId = skin.id;
          saveProgression();
          renderShop();
        } else if (coins >= skin.price) {
          coins -= skin.price;
          ownedSkins.push(skin.id);
          activeSkinId = skin.id;
          saveProgression();
          sfx.powerup();
          renderShop();
        } else {
          sfx.hit();
        }
      });
      shopPanel.appendChild(btn);
    }
  }

  let audioCtx = null;
  let soundEnabled = true;

  function syncMusicState() {
    const music = window.__dodgeMusic;
    if (!music) return;
    if (!soundEnabled) {
      music.pause();
    } else if (music.hasTracks && music.wasPlaying) {
      music.resume();
    }
  }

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

  function playTone({ freq = 440, endFreq = null, duration = 0.12, type = "sine", gain = 0.07 }) {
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
    laserWarn: () => playTone({ freq: 820, endFreq: 1120, duration: 0.13, type: "sawtooth", gain: 0.04 }),
    laserFire: () => playTone({ freq: 520, endFreq: 150, duration: 0.2, type: "square", gain: 0.05 }),
    playerShot: () => playTone({ freq: 980, endFreq: 260, duration: 0.18, type: "sawtooth", gain: 0.055 }),
    hit: () => playTone({ freq: 190, endFreq: 55, duration: 0.28, type: "sawtooth", gain: 0.11 }),
    shieldBreak: () => playTone({ freq: 340, endFreq: 120, duration: 0.22, type: "triangle", gain: 0.09 }),
    powerup: () => {
      playTone({ freq: 587.33, duration: 0.09, type: "sine", gain: 0.08 });
      setTimeout(() => playTone({ freq: 880, duration: 0.14, type: "sine", gain: 0.08 }), 75);
    },
    levelUp: () => {
      playTone({ freq: 523.25, duration: 0.12, type: "triangle", gain: 0.08 });
      setTimeout(() => playTone({ freq: 783.99, duration: 0.18, type: "triangle", gain: 0.08 }), 110);
    }
  };

  window.__dodgeIsSoundEnabled = () => soundEnabled;

  soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundBtn.textContent = soundEnabled ? "🔊" : "🔇";
    syncMusicState();
    if (soundEnabled) {
      ensureAudio();
      sfx.levelUp();
    }
  });

  let viewW = 800;
  let viewH = 520;

  const player = {
    x: 400,
    y: 450,
    r: 14,
    baseSpeed: 410,
    invulnTimer: 0,
    hasShield: false,
    slowTimer: 0
  };

  let playerLaser = {
    active: false,
    timer: 0,
    duration: 0.24,
    width: 14,
    cost: 10
  };

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const isMobile = window.matchMedia("(max-width: 720px)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    viewW = Math.max(320, rect.width);
    viewH = Math.max(320, rect.height);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    player.y = viewH - 54;
    player.x = Math.min(Math.max(player.r + 10, player.x), viewW - player.r - 10);
  }

  const stars = Array.from({ length: 55 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.7 + Math.random() * 1.7,
    speed: 0.02 + Math.random() * 0.08,
    alpha: 0.35 + Math.random() * 0.65
  }));

  let beams = [];
  let lasers = [];
  let powerups = [];
  let particles = [];
  let popups = [];
  const MAX_PARTICLES = 90;

  let floorScore = 0;
  let totalScore = 0;
  let runCoins = 0;
  let floor = 1;
  let lives = 3;
  let energy = 100;
  let combo = 0;
  let maxCombo = 0;
  let comboTimer = 0;
  let running = false;
  let paused = false;
  let attractMode = true;
  let attractTime = 0;
  let lastTime = 0;
  let beamTimer = 0;
  let laserTimer = 0;
  let powerupTimer = 0;
  let bannerTimer = 0;
  let shakeTimer = 0;

  const input = { left: false, right: false };

  function setMenuChromeVisible(visible) {
    appEl?.classList.toggle("in-menu", visible);
  }

  function getFloorTarget(currentFloor) {
    return currentFloor * 1000;
  }

  function getSpeedMultiplier(f) {
    if (f <= 1) return 1.0;
    if (f === 2) return 2.2;
    return 2.2 + (f - 2) * 0.35;
  }

  function getEffectiveSpeedMultiplier() {
    const base = getSpeedMultiplier(floor);
    return player.slowTimer > 0 ? base * 0.45 : base;
  }

  function getComboMultiplier() {
    return Math.min(5, 1 + Math.floor(combo / 2));
  }

  function getLaserInterval(f) {
    return Math.max(25, 60 - (f - 1) * 5);
  }

  function addPopup(x, y, text, color = "#fde047") {
    if (popups.length > 24) popups.shift();
    popups.push({ x, y, text, color, life: 0.75, maxLife: 0.75 });
  }

  function syncHud() {
    const floorTarget = getFloorTarget(floor);
    floorEl.textContent = String(floor);
    scoreEl.textContent = String(Math.floor(floorScore));
    nextFloorScoreEl.textContent = String(floorTarget);
    bestEl.textContent = String(Math.floor(bestScore));
    heartsEl.textContent = "♥".repeat(Math.max(0, lives)) + "♡".repeat(Math.max(0, 3 - lives));

    const pct = Math.max(0, Math.min(100, Math.round(energy)));
    energyFillEl.style.width = `${pct}%`;
    energyTextEl.textContent = `${pct}%`;
  }

  function spawnParticles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      if (particles.length >= MAX_PARTICLES) particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 180;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.3 + Math.random() * 0.25,
        maxLife: 0.55,
        color
      });
    }
  }

  function firePlayerLaser() {
    if (!running || paused || attractMode) return;
    if (playerLaser.active || energy < playerLaser.cost) return;

    energy = Math.max(0, energy - playerLaser.cost);
    playerLaser.active = true;
    playerLaser.timer = playerLaser.duration;
    sfx.playerShot();
    spawnParticles(player.x, player.y - player.r, "#38bdf8", 10);
    syncHud();
  }

  function resetGame() {
    resizeCanvas();
    player.x = viewW / 2;
    player.y = viewH - 54;
    player.invulnTimer = 0;
    player.hasShield = false;
    player.slowTimer = 0;
    playerLaser.active = false;
    playerLaser.timer = 0;

    beams = [];
    lasers = [];
    powerups = [];
    particles = [];
    popups = [];

    floorScore = 0;
    totalScore = 0;
    runCoins = 0;
    floor = 1;
    lives = 3;
    energy = 100;
    combo = 0;
    maxCombo = 0;
    comboTimer = 0;
    beamTimer = 0.35;
    laserTimer = getLaserInterval(1);
    powerupTimer = 6.5;
    bannerTimer = 0;
    shakeTimer = 0;
    paused = false;

    syncHud();
  }

  function enterAttractMode() {
    running = false;
    paused = false;
    attractMode = true;
    beams = [];
    lasers = [];
    powerups = [];
    particles = [];
    popups = [];
    floor = 1;
    player.hasShield = true;
    player.slowTimer = 0;
    playerLaser.active = false;
    beamTimer = 0.35;
    setMenuChromeVisible(true);
    resizeCanvas();
    renderShop();
    overlayTitle.textContent = "DodgeBlocks";
    overlayMsg.textContent = "تفادى أشعة الليزر والكتل، اجمع عملات، وافتح أشكال جديدة.";
    startBtn.textContent = "ابدأ اللعب";
    resumeBtn?.classList.add("hidden");
    homeBtn?.classList.add("hidden");
    overlay.classList.remove("hidden");
  }

  function setPaused(nextPaused) {
    if (!running || attractMode) return;
    paused = nextPaused;
    if (paused) {
      window.__dodgeMusic?.pause(true);
      overlayTitle.textContent = "إيقاف مؤقت";
      overlayMsg.textContent = `الدور ${floor} — النقاط: ${Math.floor(totalScore)} — عملات الجولة: ${runCoins}`;
      startBtn.textContent = "إعادة الجولة";
      resumeBtn?.classList.remove("hidden");
      homeBtn?.classList.remove("hidden");
      overlay.classList.remove("hidden");
    } else {
      overlay.classList.add("hidden");
      resumeBtn?.classList.add("hidden");
      homeBtn?.classList.add("hidden");
      if (soundEnabled && window.__dodgeMusic?.hasTracks) {
        window.__dodgeMusic.resume();
      }
      lastTime = performance.now();
      requestAnimationFrame(loop);
    }
  }

  function startGame() {
    ensureAudio();
    attractMode = false;
    setMenuChromeVisible(false);
    resetGame();
    running = true;
    resumeBtn?.classList.add("hidden");
    homeBtn?.classList.add("hidden");
    overlay.classList.add("hidden");
    if (soundEnabled && window.__dodgeMusic?.hasTracks) {
      window.__dodgeMusic.resume();
    }
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function gameOver() {
    running = false;
    paused = false;
    window.__dodgeMusic?.pause(true);
    const finalScore = Math.floor(totalScore);
    if (finalScore > bestScore) {
      bestScore = finalScore;
      localStorage.setItem(BEST_KEY, String(bestScore));
    }
    saveProgression();
    renderShop();
    syncHud();
    overlayTitle.textContent = "انتهت الجولة";
    overlayMsg.textContent = `الدور ${floor} — الإجمالي: ${finalScore} — عملات مكتسبة: +${runCoins} — أعلى Combo: ${maxCombo} — الأعلى: ${Math.floor(bestScore)}`;
    startBtn.textContent = "إعادة اللعب";
    resumeBtn?.classList.add("hidden");
    homeBtn?.classList.remove("hidden");
    overlay.classList.remove("hidden");
  }

  function damagePlayer(x, y) {
    if (player.invulnTimer > 0 || !running || attractMode) return;

    combo = 0;
    comboTimer = 0;

    if (player.hasShield) {
      player.hasShield = false;
      player.invulnTimer = 0.9;
      shakeTimer = 0.14;
      sfx.shieldBreak();
      spawnParticles(x, y, "#38bdf8", 16);
      addPopup(x, y - 16, "درع!", "#38bdf8");
      syncHud();
      return;
    }

    lives -= 1;
    energy = Math.max(0, energy - 10);
    player.invulnTimer = 1.25;
    shakeTimer = 0.25;
    sfx.hit();
    spawnParticles(x, y, "#fb7185", 16);
    syncHud();

    if (lives <= 0) {
      gameOver();
    }
  }

  function spawnPowerup() {
    const types = ["shield", "slow", "energy"];
    const type = types[Math.floor(Math.random() * types.length)];
    const r = 16;
    const x = 28 + Math.random() * Math.max(40, viewW - 56);
    powerups.push({ type, x, y: -r, r, speed: 120 + Math.random() * 45 });
  }

  function applyPowerup(type) {
    sfx.powerup();
    if (type === "shield") {
      player.hasShield = true;
      addPopup(player.x, player.y - 20, "🛡️ درع", "#38bdf8");
      spawnParticles(player.x, player.y, "#38bdf8", 14);
    } else if (type === "slow") {
      player.slowTimer = 3.5;
      addPopup(player.x, player.y - 20, "⏳ تباطؤ", "#a78bfa");
      spawnParticles(player.x, player.y, "#a78bfa", 14);
    } else if (type === "energy") {
      energy = Math.min(100, energy + 40);
      addPopup(player.x, player.y - 20, "🔋 +40%", "#34d399");
      spawnParticles(player.x, player.y, "#34d399", 14);
    }
    syncHud();
  }

  function spawnBeam() {
    const mult = attractMode ? 0.75 : getEffectiveSpeedMultiplier();
    const w = 16 + Math.random() * 14;
    const h = 42 + Math.random() * 40;
    const x = 18 + Math.random() * Math.max(40, viewW - 36 - w);
    const speed = (145 + Math.random() * 85) * mult;

    const palette = !attractMode && floor >= 2
      ? ["#ff4d6d", "#ff8fa3", "#c084fc"]
      : ["#38bdf8", "#818cf8", "#f472b6"];

    beams.push({
      x, y: -h, w, h, speed,
      color: palette[Math.floor(Math.random() * palette.length)]
    });
  }

  function spawnLaserLane() {
    const isHorizontal = floor >= 2 && Math.random() < 0.35;
    if (isHorizontal) {
      const h = 18;
      const y = Math.max(120, Math.min(viewH - 140, player.y - 45 - Math.random() * 140));
      lasers.push({ mode: "h", x: 0, y, w: viewW, h, state: "warn", timer: 0.85, activeDuration: 0.45, dealtDamage: false });
    } else {
      const w = floor >= 2 ? 32 + Math.random() * 18 : 28;
      const x = 24 + Math.random() * Math.max(40, viewW - 48 - w);
      lasers.push({ mode: "v", x, y: 0, w, h: viewH, state: "warn", timer: 0.9, activeDuration: 0.5, dealtDamage: false });
    }
    sfx.laserWarn();
  }

  function circleRectHit(cx, cy, cr, rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(cx, rx + rw));
    const closestY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return dx * dx + dy * dy < cr * cr;
  }

  function updateAttract(dt) {
    attractTime += dt;
    const margin = Math.max(36, viewW * 0.16);
    const targetX = viewW / 2 + Math.sin(attractTime * 1.35) * (viewW / 2 - margin);
    player.x += (targetX - player.x) * Math.min(1, dt * 7);

    for (const s of stars) {
      s.y += s.speed * dt * 0.5;
      if (s.y > 1) {
        s.y = 0;
        s.x = Math.random();
      }
    }

    beamTimer -= dt;
    if (beamTimer <= 0) {
      spawnBeam();
      beamTimer = 0.65;
    }

    for (let i = beams.length - 1; i >= 0; i--) {
      const b = beams[i];
      b.y += b.speed * dt;
      if (b.y > viewH + 80) beams.splice(i, 1);
    }
  }

  function update(dt) {
    if (paused) return;
    if (attractMode) {
      updateAttract(dt);
      return;
    }

    const mult = getEffectiveSpeedMultiplier();

    for (const s of stars) {
      s.y += s.speed * mult * dt * 0.6;
      if (s.y > 1) {
        s.y = 0;
        s.x = Math.random();
      }
    }

    const scoreRate = 55 + Math.min(110, (floor - 1) * 20);
    const deltaScore = dt * scoreRate;
    floorScore += deltaScore;
    totalScore += deltaScore;

    const floorTarget = getFloorTarget(floor);
    if (floorScore >= floorTarget) {
      floorScore = 0;
      floor += 1;
      bannerTimer = 1.6;
      lives = Math.min(3, lives + 1);
      energy = 100;
      runCoins += 25;
      coins += 25;
      saveProgression();
      addPopup(viewW / 2, viewH / 2 - 60, "+25 عملة", "#fde047");
      sfx.levelUp();
    }

    let dir = 0;
    if (input.left) dir -= 1;
    if (input.right) dir += 1;

    const speed = player.baseSpeed * Math.min(1.9, 1 + (getSpeedMultiplier(floor) - 1) * 0.35);
    player.x += dir * speed * dt;
    player.x = Math.max(player.r + 10, Math.min(viewW - player.r - 10, player.x));

    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.slowTimer > 0) player.slowTimer = Math.max(0, player.slowTimer - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);

    if (comboTimer > 0) {
      comboTimer = Math.max(0, comboTimer - dt);
      if (comboTimer === 0) combo = 0;
    }

    energy = Math.min(100, energy + dt * (dir !== 0 ? 22 : 16));

    if (playerLaser.active) {
      playerLaser.timer -= dt;
      const lx = player.x - playerLaser.width / 2;

      for (let i = beams.length - 1; i >= 0; i--) {
        const b = beams[i];
        const hitX = b.x < lx + playerLaser.width && b.x + b.w > lx;
        const hitY = b.y < player.y;
        if (hitX && hitY) {
          combo += 1;
          maxCombo = Math.max(maxCombo, combo);
          comboTimer = 2.2;
          const multCombo = getComboMultiplier();
          const pts = 25 * multCombo;
          runCoins += 2;
          coins += 2;
          floorScore += pts;
          totalScore += pts;
          spawnParticles(b.x + b.w / 2, b.y + b.h / 2, b.color, 10);
          addPopup(b.x + b.w / 2, b.y, `+${pts}${multCombo > 1 ? ` x${multCombo}` : ""}`, "#38bdf8");
          beams.splice(i, 1);
        }
      }

      if (playerLaser.timer <= 0) playerLaser.active = false;
    }

    beamTimer -= dt;
    if (beamTimer <= 0) {
      spawnBeam();
      beamTimer = Math.max(0.2, 0.72 / Math.sqrt(mult));
    }

    powerupTimer -= dt;
    if (powerupTimer <= 0) {
      spawnPowerup();
      powerupTimer = 8.5 + Math.random() * 5.5;
    }

    laserTimer -= dt;
    if (laserTimer <= 0) {
      spawnLaserLane();
      laserTimer = getLaserInterval(floor);
    }

    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.y += p.speed * dt;
      const dx = player.x - p.x;
      const dy = player.y - p.y;
      if (dx * dx + dy * dy < (player.r + p.r) * (player.r + p.r)) {
        applyPowerup(p.type);
        powerups.splice(i, 1);
        continue;
      }
      if (p.y > viewH + 40) powerups.splice(i, 1);
    }

    for (let i = beams.length - 1; i >= 0; i--) {
      const b = beams[i];
      b.y += b.speed * dt;
      if (circleRectHit(player.x, player.y, player.r * 0.82, b.x, b.y, b.w, b.h)) {
        damagePlayer(player.x, player.y);
        beams.splice(i, 1);
        continue;
      }
      if (b.y > viewH + 80) beams.splice(i, 1);
    }

    for (let i = lasers.length - 1; i >= 0; i--) {
      const l = lasers[i];
      l.timer -= dt;
      if (l.state === "warn" && l.timer <= 0) {
        l.state = "active";
        l.timer = l.activeDuration;
        sfx.laserFire();
      } else if (l.state === "active") {
        if (!l.dealtDamage && circleRectHit(player.x, player.y, player.r * 0.85, l.x, l.y, l.w, l.h)) {
          l.dealtDamage = true;
          damagePlayer(player.x, player.y);
        }
        if (l.timer <= 0) lasers.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 36 * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    syncHud();
  }

  function draw() {
    ctx.save();
    ctx.shadowBlur = 0;

    if (shakeTimer > 0) {
      const mag = shakeTimer * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    const bg = ctx.createLinearGradient(0, 0, 0, viewH);
    if (!attractMode && player.slowTimer > 0) {
      bg.addColorStop(0, "#121a3a");
      bg.addColorStop(1, "#071626");
    } else if (!attractMode && floor >= 2) {
      bg.addColorStop(0, "#140924");
      bg.addColorStop(1, "#060916");
    } else {
      bg.addColorStop(0, "#0b1530");
      bg.addColorStop(1, "#050814");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, viewW, viewH);

    for (const s of stars) {
      ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x * viewW, s.y * viewH, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const p of powerups) {
      const color = p.type === "shield" ? "#38bdf8" : p.type === "slow" ? "#a78bfa" : "#34d399";
      const icon = p.type === "shield" ? "🛡️" : p.type === "slow" ? "⏳" : "🔋";
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = "16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(icon, p.x, p.y + 1);
    }

    for (const l of lasers) {
      if (l.state === "warn") {
        ctx.fillStyle = "rgba(244, 63, 94, 0.22)";
        ctx.fillRect(l.x, l.y, l.w, l.h);
        ctx.strokeStyle = "#fda4af";
        ctx.lineWidth = 2;
        ctx.strokeRect(l.x, l.y, l.w, l.h);
        ctx.fillStyle = "#ffe4e6";
        ctx.font = "800 13px system-ui, sans-serif";
        ctx.fillText("⚡", l.x + 6, l.y + 18);
      } else {
        const grad = l.mode === "h"
          ? ctx.createLinearGradient(0, l.y, 0, l.y + l.h)
          : ctx.createLinearGradient(l.x, 0, l.x + l.w, 0);
        grad.addColorStop(0, "rgba(244, 63, 94, 0.35)");
        grad.addColorStop(0.5, "#ffffff");
        grad.addColorStop(1, "rgba(244, 63, 94, 0.35)");
        ctx.fillStyle = grad;
        ctx.fillRect(l.x, l.y, l.w, l.h);
      }
    }

    for (const b of beams) {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 8);
      ctx.fill();
    }

    const activeSkin = getActiveSkin();
    if (playerLaser.active) {
      const lx = player.x - playerLaser.width / 2;
      const grad = ctx.createLinearGradient(0, player.y, 0, 0);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.35, activeSkin.glow);
      grad.addColorStop(1, "rgba(56, 189, 248, 0.15)");
      ctx.fillStyle = grad;
      ctx.fillRect(lx, 0, playerLaser.width, player.y);
    }

    const blink = player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0;
    if (!blink) {
      ctx.fillStyle = activeSkin.color;
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
      ctx.fill();

      if (player.hasShield) {
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.r + 7, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.font = "800 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    for (const pop of popups) {
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    if (!attractMode) {
      const badges = [];
      if (player.hasShield) badges.push("🛡️ درع مفعل");
      if (player.slowTimer > 0) badges.push(`⏳ تباطؤ ${player.slowTimer.toFixed(1)}s`);
      if (combo >= 2) badges.push(`🔥 Combo x${getComboMultiplier()}`);
      if (badges.length) {
        ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
        ctx.strokeStyle = "rgba(125, 211, 252, 0.4)";
        ctx.lineWidth = 1.5;
        const text = badges.join("  |  ");
        ctx.font = "700 13px system-ui, sans-serif";
        const tw = ctx.measureText(text).width + 24;
        const bx = (viewW - tw) / 2;
        ctx.beginPath();
        ctx.roundRect(bx, 12, tw, 28, 999);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#e0f2fe";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, viewW / 2, 26);
      }

      if (bannerTimer > 0) {
        ctx.fillStyle = "rgba(7, 12, 28, 0.88)";
        ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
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
      }
    }

    ctx.restore();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (!paused) {
      update(dt);
      draw();
    }

    if (running || attractMode) requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      input.left = true;
      btnLeft.classList.add("active");
    }
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      input.right = true;
      btnRight.classList.add("active");
    }
    if (running && !attractMode && (e.key === " " || e.key === "f" || e.key === "F")) {
      e.preventDefault();
      firePlayerLaser();
    }
    if (e.key === "p" || e.key === "P") {
      if (running && !attractMode) setPaused(!paused);
    }
    if (e.key === "m" || e.key === "M") {
      soundBtn.click();
    }
    if (e.key === "r" || e.key === "R") {
      startGame();
    }
    if (!running && e.key === "Enter") {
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
  resumeBtn?.addEventListener("click", () => setPaused(false));
  homeBtn?.addEventListener("click", enterAttractMode);
  pauseBtn?.addEventListener("click", () => setPaused(!paused));
  window.addEventListener("resize", resizeCanvas);

  enterAttractMode();
  syncHud();
  lastTime = performance.now();
  requestAnimationFrame(loop);
})(); 
