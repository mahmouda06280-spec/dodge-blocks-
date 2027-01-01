(() => {
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d", { alpha: false });

  const appEl = document.getElementById("app");
  const menuScreen = document.getElementById("menu-screen");
  const menuTitle = document.getElementById("menu-title");
  const menuMsg = document.getElementById("menu-msg");
  const menuSoundBtn = document.getElementById("menu-sound-btn");

  const floorEl = document.getElementById("floor");
  const scoreEl = document.getElementById("score");
  const nextFloorScoreEl = document.getElementById("next-floor-score");
  const bestEl = document.getElementById("best");
  const heartsEl = document.getElementById("hearts");
  const energyFillEl = document.getElementById("energy-fill");
  const energyTextEl = document.getElementById("energy-text");
  const soundBtn = document.getElementById("sound-btn");
  const pauseBtn = document.getElementById("pause-btn");

  const playBtn = document.getElementById("play-btn");
  const resumeBtn = document.getElementById("resume-btn");
  const homeBtn = document.getElementById("home-btn");
  const shopPanel = document.getElementById("shop-panel");
  const coinsCountEl = document.getElementById("coins-count");

  const BEST_KEY = "dodge_blocks_neon_best_v6";
  const COINS_KEY = "dodge_blocks_coins_v1";
  const SKIN_KEY = "dodge_blocks_skin_v1";
  const OWNED_SKINS_KEY = "dodge_blocks_owned_skins_v1";

  const SKINS = [
    { id: "classic", name: "نيون أبيض", color: "#ffffff", ring: "#38bdf8", glow: "#38bdf8", price: 0 },
    { id: "cyan", name: "محيط سماوي", color: "#67e8f9", ring: "#0284c7", glow: "#22d3ee", price: 60 },
    { id: "gold", name: "ذهبي ملكي", color: "#fef08a", ring: "#f59e0b", glow: "#facc15", price: 120 },
    { id: "emerald", name: "زمردي حيوي", color: "#a7f3d0", ring: "#059669", glow: "#34d399", price: 180 },
    { id: "plasma", name: "وردي بلازما", color: "#fbcfe8", ring: "#db2777", glow: "#f472b6", price: 240 },
    { id: "solar", name: "بركاني", color: "#fed7aa", ring: "#ea580c", glow: "#fb923c", price: 320 },
    { id: "violet", name: "بنفسجي ملكي", color: "#e9d5ff", ring: "#7c3aed", glow: "#a78bfa", price: 420 },
    { id: "aurora", name: "شفق قطبي", color: "#ccfbf1", ring: "#06b6d4", glow: "#2dd4bf", price: 550 }
  ];

  const FLOOR_THEMES = [
    { top: "#0b2447", mid: "#19376d", bot: "#060c1f", grid: "rgba(56, 189, 248, 0.16)", orbA: "rgba(34, 211, 238, 0.24)", orbB: "rgba(167, 139, 250, 0.18)" },
    { top: "#2b1055", mid: "#4c1d95", bot: "#0c071d", grid: "rgba(244, 114, 182, 0.16)", orbA: "rgba(251, 113, 133, 0.24)", orbB: "rgba(56, 189, 248, 0.18)" },
    { top: "#064e3b", mid: "#0f766e", bot: "#04181a", grid: "rgba(52, 211, 153, 0.16)", orbA: "rgba(250, 204, 21, 0.22)", orbB: "rgba(34, 211, 238, 0.18)" },
    { top: "#4a154b", mid: "#831843", bot: "#140718", grid: "rgba(251, 191, 36, 0.16)", orbA: "rgba(244, 114, 182, 0.26)", orbB: "rgba(251, 146, 60, 0.2)" }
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
        <span class="skin-left">
          <span class="skin-dot" style="background:radial-gradient(circle at 35% 35%, ${skin.color}, ${skin.ring});box-shadow:0 0 10px ${skin.glow}"></span>
          <span>${skin.name}</span>
        </span>
        <span>${selected ? "مفعل" : owned ? "اختيار" : `${skin.price} 🪙`}</span>
      `;
      btn.addEventListener("click", () => {
        if (owned) {
          activeSkinId = skin.id;
          saveProgression();
          sfx.powerup();
          renderShop();
        } else if (coins >= skin.price) {
          coins -= skin.price;
          ownedSkins.push(skin.id);
          activeSkinId = skin.id;
          saveProgression();
          sfx.levelUp();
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
    if (!soundEnabled) music.pause();
    else if (music.hasTracks && music.wasPlaying) music.resume();
  }

  function ensureAudio() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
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
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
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
    coin: () => playTone({ freq: 1046.5, endFreq: 1318.5, duration: 0.09, type: "triangle", gain: 0.075 }),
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
    if (menuSoundBtn) menuSoundBtn.textContent = soundEnabled ? "🔊 الصوت" : "🔇 مكتوم";
    syncMusicState();
    if (soundEnabled) { ensureAudio(); sfx.levelUp(); }
  });

  let viewW = 800;
  let viewH = 520;
  let cachedFloor = -1;
  let bgCache = null;

  const player = {
    x: 400,
    y: 450,
    r: 16,
    baseSpeed: 440,
    invulnTimer: 0,
    hasShield: false,
    slowTimer: 0,
    trail: []
  };

  let playerLaser = { active: false, timer: 0, duration: 0.24, width: 16, cost: 10 };

  function buildBgCache() {
    const off = document.createElement("canvas");
    off.width = Math.max(1, Math.round(viewW));
    off.height = Math.max(1, Math.round(viewH));
    const octx = off.getContext("2d");

    const theme = FLOOR_THEMES[(floor - 1) % FLOOR_THEMES.length];
    const grad = octx.createLinearGradient(0, 0, 0, viewH);
    grad.addColorStop(0, theme.top);
    grad.addColorStop(0.55, theme.mid);
    grad.addColorStop(1, theme.bot);
    octx.fillStyle = grad;
    octx.fillRect(0, 0, viewW, viewH);

    octx.fillStyle = theme.orbA;
    octx.beginPath(); octx.arc(viewW * 0.22, viewH * 0.22, Math.min(viewW, viewH) * 0.36, 0, Math.PI * 2); octx.fill();
    octx.fillStyle = theme.orbB;
    octx.beginPath(); octx.arc(viewW * 0.8, viewH * 0.32, Math.min(viewW, viewH) * 0.32, 0, Math.PI * 2); octx.fill();

    octx.strokeStyle = theme.grid;
    octx.lineWidth = 1;
    for (let x = 0; x <= viewW; x += 48) {
      octx.beginPath(); octx.moveTo(x, 0); octx.lineTo(x, viewH); octx.stroke();
    }
    for (let y = 0; y <= viewH; y += 48) {
      octx.beginPath(); octx.moveTo(0, y); octx.lineTo(viewW, y); octx.stroke();
    }

    bgCache = off;
    cachedFloor = floor;
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const isMobile = window.matchMedia("(max-width: 720px)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);
    viewW = Math.max(320, rect.width);
    viewH = Math.max(320, rect.height);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    player.y = viewH - 64;
    player.x = Math.min(Math.max(player.r + 12, player.x), viewW - player.r - 12);
    buildBgCache();
  }

  const stars = Array.from({ length: 34 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.1 + Math.random() * 1.9,
    speed: 0.03 + Math.random() * 0.07,
    hue: [190, 270, 330, 48, 155][Math.floor(Math.random() * 5)]
  }));

  let beams = [];
  let lasers = [];
  let powerups = [];
  let coinDrops = [];
  let particles = [];
  let popups = [];
  const MAX_PARTICLES = 75;

  let gridOffset = 0;
  let timeSec = 0;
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
  let lastTime = 0;
  let beamTimer = 0;
  let laserTimer = 0;
  let powerupTimer = 0;
  let coinTimer = 0;
  let bannerTimer = 0;
  let shakeTimer = 0;

  const input = { left: false, right: false, pointerActive: false, targetX: null, lastTap: 0 };

  function getFloorTarget(f) { return f * 1000; }
  function getSpeedMultiplier(f) {
    if (f <= 1) return 1.0;
    if (f === 2) return 2.2;
    return 2.2 + (f - 2) * 0.35;
  }
  function getEffectiveSpeedMultiplier() {
    const base = getSpeedMultiplier(floor);
    return player.slowTimer > 0 ? base * 0.45 : base;
  }
  function getComboMultiplier() { return Math.min(5, 1 + Math.floor(combo / 2)); }
  function getLaserInterval(f) { return Math.max(25, 60 - (f - 1) * 5); }

  function addPopup(x, y, text, color = "#fde047") {
    if (popups.length >= 18) popups.shift();
    popups.push({ x, y, text, color, life: 0.78, maxLife: 0.78 });
  }

  function syncHud() {
    floorEl.textContent = String(floor);
    scoreEl.textContent = String(Math.floor(floorScore));
    nextFloorScoreEl.textContent = String(getFloorTarget(floor));
    bestEl.textContent = String(Math.floor(bestScore));
    heartsEl.textContent = "♥".repeat(Math.max(0, lives)) + "♡".repeat(Math.max(0, 3 - lives));
    const pct = Math.max(0, Math.min(100, Math.round(energy)));
    energyFillEl.style.width = `${pct}%`;
    energyTextEl.textContent = `${pct}%`;
  }

  function spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      if (particles.length >= MAX_PARTICLES) particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 190;
      particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 0.28 + Math.random() * 0.22, maxLife: 0.5, color });
    }
  }

  function firePlayerLaser() {
    if (!running || paused || playerLaser.active || energy < playerLaser.cost) return;
    energy = Math.max(0, energy - playerLaser.cost);
    playerLaser.active = true;
    playerLaser.timer = playerLaser.duration;
    sfx.playerShot();
    spawnParticles(player.x, player.y - player.r, getActiveSkin().glow, 10);
    syncHud();
  }

  function resetGame() {
    resizeCanvas();
    player.x = viewW / 2;
    player.y = viewH - 64;
    player.invulnTimer = 0;
    player.hasShield = false;
    player.slowTimer = 0;
    player.trail = [];
    playerLaser.active = false;
    playerLaser.timer = 0;

    beams = []; lasers = []; powerups = []; coinDrops = []; particles = []; popups = [];
    floorScore = 0; totalScore = 0; runCoins = 0; floor = 1; lives = 3; energy = 100;
    combo = 0; maxCombo = 0; comboTimer = 0;
    beamTimer = 0.35; laserTimer = getLaserInterval(1); powerupTimer = 5.5; coinTimer = 1.5;
    bannerTimer = 0; shakeTimer = 0; paused = false;
    buildBgCache();
    syncHud();
  }

  function openMenu(mode = "home") {
    running = false;
    paused = false;
    window.__dodgeMusic?.pause(true);
    appEl?.classList.add("in-menu");
    renderShop();

    if (mode === "pause") {
      menuTitle.textContent = "إيقاف مؤقت";
      menuMsg.textContent = `الدور ${floor} — النقاط: ${Math.floor(totalScore)} — عملات الجولة: ${runCoins}`;
      playBtn.textContent = "إعادة الجولة";
      resumeBtn.classList.remove("hidden");
      homeBtn.classList.remove("hidden");
    } else if (mode === "gameover") {
      menuTitle.textContent = "انتهت الجولة";
      menuMsg.textContent = `الدور ${floor} — الإجمالي: ${Math.floor(totalScore)} — عملات: +${runCoins} — أعلى Combo: ${maxCombo}`;
      playBtn.textContent = "إعادة اللعب";
      resumeBtn.classList.add("hidden");
      homeBtn.classList.remove("hidden");
    } else {
      menuTitle.textContent = "DodgeBlocks";
      menuMsg.textContent = "اسحب بصباعك للتحرك، ولمسة مزدوجة أو ⚡ لليزر، والقط الكوينات والدروع في الطريق.";
      playBtn.textContent = "ابدأ اللعب";
      resumeBtn.classList.add("hidden");
      homeBtn.classList.add("hidden");
    }
    menuScreen.classList.remove("hidden");
  }

  function startGame() {
    ensureAudio();
    appEl?.classList.remove("in-menu");
    menuScreen.classList.add("hidden");
    resetGame();
    running = true;
    if (soundEnabled && window.__dodgeMusic?.hasTracks) window.__dodgeMusic.resume();
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function resumeGame() {
    if (!running) return;
    paused = false;
    appEl?.classList.remove("in-menu");
    menuScreen.classList.add("hidden");
    if (soundEnabled && window.__dodgeMusic?.hasTracks) window.__dodgeMusic.resume();
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function gameOver() {
    running = false;
    const finalScore = Math.floor(totalScore);
    if (finalScore > bestScore) {
      bestScore = finalScore;
      localStorage.setItem(BEST_KEY, String(bestScore));
    }
    saveProgression();
    syncHud();
    openMenu("gameover");
  }

  function damagePlayer(x, y) {
    if (player.invulnTimer > 0 || !running) return;
    combo = 0; comboTimer = 0;

    if (player.hasShield) {
      player.hasShield = false;
      player.invulnTimer = 0.9;
      shakeTimer = 0.14;
      sfx.shieldBreak();
      spawnParticles(x, y, "#38bdf8", 14);
      addPopup(x, y - 16, "درع!", "#38bdf8");
      syncHud();
      return;
    }

    lives -= 1;
    energy = Math.max(0, energy - 10);
    player.invulnTimer = 1.25;
    shakeTimer = 0.25;
    sfx.hit();
    spawnParticles(x, y, "#fb7185", 14);
    syncHud();
    if (lives <= 0) gameOver();
  }

  function spawnCoinDrop(x = null, y = -18, value = null) {
    const isMega = value === null && Math.random() < 0.2;
    const val = value ?? (isMega ? 15 : 5);
    const r = isMega ? 15 : 12;
    const posX = x ?? (28 + Math.random() * Math.max(40, viewW - 56));
    coinDrops.push({ x: posX, y, r, value: val, mega: val >= 15, speed: 125 + Math.random() * 45, phase: Math.random() * Math.PI * 2 });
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
    if (type === "shield") { player.hasShield = true; addPopup(player.x, player.y - 20, "🛡️ درع", "#38bdf8"); }
    else if (type === "slow") { player.slowTimer = 3.5; addPopup(player.x, player.y - 20, "⏳ تباطؤ", "#c084fc"); }
    else { energy = Math.min(100, energy + 40); addPopup(player.x, player.y - 20, "🔋 +40%", "#34d399"); }
    syncHud();
  }

  function spawnBeam() {
    const mult = getEffectiveSpeedMultiplier();
    const w = 18 + Math.random() * 14;
    const h = 44 + Math.random() * 38;
    const x = 18 + Math.random() * Math.max(40, viewW - 36 - w);
    const speed = (145 + Math.random() * 80) * mult;
    const palette = ["#22d3ee", "#a78bfa", "#f472b6", "#fb923c", "#34d399", "#facc15"];
    beams.push({ x, y: -h, w, h, speed, color: palette[Math.floor(Math.random() * palette.length)] });
  }

  function spawnLaserLane() {
    const isHorizontal = floor >= 2 && Math.random() < 0.35;
    if (isHorizontal) {
      const h = 18;
      const y = Math.max(110, Math.min(viewH - 140, player.y - 45 - Math.random() * 140));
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

  function update(dt) {
    if (paused) return;
    timeSec += dt;
    const mult = getEffectiveSpeedMultiplier();
    gridOffset = (gridOffset + 140 * mult * dt) % 48;

    for (const s of stars) {
      s.y += s.speed * mult * dt;
      if (s.y > 1) { s.y = 0; s.x = Math.random(); }
    }

    const deltaScore = dt * (55 + Math.min(110, (floor - 1) * 20));
    floorScore += deltaScore; totalScore += deltaScore;

    if (floorScore >= getFloorTarget(floor)) {
      floorScore = 0; floor += 1; bannerTimer = 1.6;
      lives = Math.min(3, lives + 1); energy = 100;
      runCoins += 40; coins += 40; saveProgression();
      buildBgCache();
      addPopup(viewW / 2, viewH / 2 - 60, "+40 🪙", "#fde047");
      sfx.levelUp();
    }

    if (input.pointerActive && input.targetX !== null) {
      const diff = input.targetX - player.x;
      player.x += diff * Math.min(1, dt * 16);
    } else {
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      const speed = player.baseSpeed * Math.min(1.9, 1 + (getSpeedMultiplier(floor) - 1) * 0.35);
      player.x += dir * speed * dt;
    }
    player.x = Math.max(player.r + 12, Math.min(viewW - player.r - 12, player.x));

    player.trail.unshift({ x: player.x, y: player.y });
    if (player.trail.length > 8) player.trail.pop();

    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.slowTimer > 0) player.slowTimer = Math.max(0, player.slowTimer - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);
    if (comboTimer > 0) { comboTimer = Math.max(0, comboTimer - dt); if (comboTimer === 0) combo = 0; }
    energy = Math.min(100, energy + dt * 18);

    if (playerLaser.active) {
      playerLaser.timer -= dt;
      const lx = player.x - playerLaser.width / 2;
      for (let i = beams.length - 1; i >= 0; i--) {
        const b = beams[i];
        if (b.x < lx + playerLaser.width && b.x + b.w > lx && b.y < player.y) {
          combo += 1; maxCombo = Math.max(maxCombo, combo); comboTimer = 2.2;
          const pts = 25 * getComboMultiplier();
          const bonusCoins = 5;
          runCoins += bonusCoins; coins += bonusCoins; saveProgression();
          floorScore += pts; totalScore += pts;
          spawnParticles(b.x + b.w / 2, b.y + b.h / 2, b.color, 9);
          addPopup(b.x + b.w / 2, b.y, `+${pts}  +${bonusCoins}🪙`, "#fde047");
          beams.splice(i, 1);
        }
      }
      if (playerLaser.timer <= 0) playerLaser.active = false;
    }

    beamTimer -= dt;
    if (beamTimer <= 0) { spawnBeam(); beamTimer = Math.max(0.22, 0.75 / Math.sqrt(mult)); }

    coinTimer -= dt;
    if (coinTimer <= 0) { spawnCoinDrop(); coinTimer = 1.5 + Math.random() * 1.3; }

    powerupTimer -= dt;
    if (powerupTimer <= 0) { spawnPowerup(); powerupTimer = 7.5 + Math.random() * 4.5; }

    laserTimer -= dt;
    if (laserTimer <= 0) { spawnLaserLane(); laserTimer = getLaserInterval(floor); }

    for (let i = coinDrops.length - 1; i >= 0; i--) {
      const c = coinDrops[i];
      c.y += c.speed * dt;
      c.x += Math.sin(timeSec * 3.5 + c.phase) * 24 * dt;
      const dx = player.x - c.x, dy = player.y - c.y;
      if (dx * dx + dy * dy < (player.r + c.r + 4) * (player.r + c.r + 4)) {
        runCoins += c.value; coins += c.value; saveProgression();
        sfx.coin();
        spawnParticles(c.x, c.y, "#fde047", 9);
        addPopup(c.x, c.y - 12, `+${c.value} 🪙`, "#fde047");
        coinDrops.splice(i, 1);
        continue;
      }
      if (c.y > viewH + 40) coinDrops.splice(i, 1);
    }

    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i]; p.y += p.speed * dt;
      const dx = player.x - p.x, dy = player.y - p.y;
      if (dx * dx + dy * dy < (player.r + p.r) * (player.r + p.r)) { applyPowerup(p.type); powerups.splice(i, 1); continue; }
      if (p.y > viewH + 40) powerups.splice(i, 1);
    }

    for (let i = beams.length - 1; i >= 0; i--) {
      const b = beams[i]; b.y += b.speed * dt;
      if (circleRectHit(player.x, player.y, player.r * 0.82, b.x, b.y, b.w, b.h)) { damagePlayer(player.x, player.y); beams.splice(i, 1); continue; }
      if (b.y > viewH + 80) beams.splice(i, 1);
    }

    for (let i = lasers.length - 1; i >= 0; i--) {
      const l = lasers[i]; l.timer -= dt;
      if (l.state === "warn" && l.timer <= 0) { l.state = "active"; l.timer = l.activeDuration; sfx.laserFire(); }
      else if (l.state === "active") {
        if (!l.dealtDamage && circleRectHit(player.x, player.y, player.r * 0.85, l.x, l.y, l.w, l.h)) { l.dealtDamage = true; damagePlayer(player.x, player.y); }
        if (l.timer <= 0) lasers.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i]; pop.y -= 36 * dt; pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    syncHud();
  }

  function draw() {
    ctx.save();
    if (shakeTimer > 0) {
      const mag = shakeTimer * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    if (!bgCache || cachedFloor !== floor) buildBgCache();
    ctx.drawImage(bgCache, 0, 0, viewW, viewH);

    // حركة رأسية خفيفة للشبكة
    ctx.strokeStyle = FLOOR_THEMES[(floor - 1) % FLOOR_THEMES.length].grid;
    ctx.lineWidth = 1;
    for (let y = -48 + gridOffset; y < viewH; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(viewW, y); ctx.stroke();
    }

    for (const s of stars) {
      ctx.fillStyle = `hsla(${s.hue}, 95%, 75%, 0.55)`;
      ctx.beginPath(); ctx.arc(s.x * viewW, s.y * viewH, s.r, 0, Math.PI * 2); ctx.fill();
    }

    for (const c of coinDrops) {
      const pulse = 1 + Math.sin(timeSec * 8 + c.phase) * 0.08;
      ctx.fillStyle = c.mega ? "#f97316" : "#eab308";
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r * pulse, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#1e1b4b";
      ctx.font = "900 11px system-ui, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(c.mega ? "3x" : "¢", c.x, c.y + 0.5);
    }

    for (const p of powerups) {
      const color = p.type === "shield" ? "#38bdf8" : p.type === "slow" ? "#c084fc" : "#34d399";
      const icon = p.type === "shield" ? "🛡️" : p.type === "slow" ? "⏳" : "🔋";
      ctx.fillStyle = "rgba(15, 23, 42, 0.92)"; ctx.strokeStyle = color; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = "16px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(icon, p.x, p.y + 1);
    }

    for (const l of lasers) {
      if (l.state === "warn") {
        ctx.fillStyle = "rgba(244, 63, 94, 0.22)"; ctx.fillRect(l.x, l.y, l.w, l.h);
        ctx.strokeStyle = "#fda4af"; ctx.lineWidth = 2; ctx.strokeRect(l.x, l.y, l.w, l.h);
      } else {
        const grad = l.mode === "h"
          ? ctx.createLinearGradient(0, l.y, 0, l.y + l.h)
          : ctx.createLinearGradient(l.x, 0, l.x + l.w, 0);
        grad.addColorStop(0, "rgba(244, 63, 94, 0.35)"); grad.addColorStop(0.5, "#ffffff"); grad.addColorStop(1, "rgba(244, 63, 94, 0.35)");
        ctx.fillStyle = grad; ctx.fillRect(l.x, l.y, l.w, l.h);
      }
    }

    for (const b of beams) {
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 9); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.34)";
      ctx.beginPath(); ctx.roundRect(b.x + 2, b.y + 2, Math.max(4, b.w - 4), 10, 6); ctx.fill();
    }

    const skin = getActiveSkin();
    if (playerLaser.active) {
      const lx = player.x - playerLaser.width / 2;
      const grad = ctx.createLinearGradient(0, player.y, 0, 0);
      grad.addColorStop(0, "#ffffff"); grad.addColorStop(0.35, skin.glow); grad.addColorStop(1, "rgba(56, 189, 248, 0.12)");
      ctx.fillStyle = grad; ctx.fillRect(lx, 0, playerLaser.width, player.y);
    }

    for (let i = player.trail.length - 1; i >= 0; i--) {
      const t = player.trail[i];
      ctx.globalAlpha = (1 - i / player.trail.length) * 0.28;
      ctx.fillStyle = skin.glow;
      ctx.beginPath(); ctx.arc(t.x, t.y, player.r * (0.85 - i * 0.05), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    const blink = player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0;
    if (!blink) {
      // حلقة مدارية خفيفة حول الكورة
      const orbitAngle = timeSec * 4.2;
      const ox = player.x + Math.cos(orbitAngle) * (player.r + 7);
      const oy = player.y + Math.sin(orbitAngle) * (player.r + 7);
      ctx.fillStyle = skin.glow;
      ctx.beginPath(); ctx.arc(ox, oy, 3.6, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = skin.glow;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(player.x, player.y, player.r + 3.5, 0, Math.PI * 2); ctx.stroke();

      const orb = ctx.createRadialGradient(player.x - 5, player.y - 5, 2, player.x, player.y, player.r);
      orb.addColorStop(0, skin.color);
      orb.addColorStop(1, skin.ring);
      ctx.fillStyle = orb;
      ctx.beginPath(); ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2); ctx.fill();

      if (player.hasShield) {
        ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(player.x, player.y, player.r + 10, 0, Math.PI * 2); ctx.stroke();
      }
    }

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.font = "800 14px system-ui, sans-serif"; ctx.textAlign = "center";
    for (const pop of popups) {
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;

    if (combo >= 2 || player.slowTimer > 0) {
      const txt = [player.slowTimer > 0 ? `⏳ ${player.slowTimer.toFixed(1)}s` : "", combo >= 2 ? `🔥 x${getComboMultiplier()}` : ""].filter(Boolean).join("  |  ");
      ctx.fillStyle = "rgba(15, 23, 42, 0.82)"; ctx.beginPath(); ctx.roundRect(viewW / 2 - 75, 26, 150, 26, 999); ctx.fill();
      ctx.fillStyle = "#e0f2fe"; ctx.font = "700 12px system-ui, sans-serif"; ctx.fillText(txt, viewW / 2, 39);
    }

    if (bannerTimer > 0) {
      ctx.fillStyle = "rgba(7, 12, 28, 0.9)"; ctx.beginPath(); ctx.roundRect(viewW / 2 - 150, viewH / 2 - 40, 300, 80, 16); ctx.fill();
      ctx.fillStyle = "#f8fafc"; ctx.font = "800 22px system-ui, sans-serif"; ctx.fillText(`الدور ${floor}`, viewW / 2, viewH / 2);
    }

    ctx.restore();
  }

  function loop(now) {
    if (!running || paused) return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    draw();
    if (running && !paused) requestAnimationFrame(loop);
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (!running || paused) return;
    ensureAudio();
    const now = performance.now();
    if (now - input.lastTap < 260) firePlayerLaser();
    input.lastTap = now;
    const rect = canvas.getBoundingClientRect();
    input.pointerActive = true;
    input.targetX = e.clientX - rect.left;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!input.pointerActive) return;
    const rect = canvas.getBoundingClientRect();
    input.targetX = e.clientX - rect.left;
  });
  const endPointer = () => { input.pointerActive = false; input.targetX = null; };
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") input.left = true;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") input.right = true;
    if (running && (e.key === " " || e.key === "f" || e.key === "F")) { e.preventDefault(); firePlayerLaser(); }
    if (e.key === "p" || e.key === "P") { if (running) (paused ? resumeGame() : openMenu("pause")); }
    if (e.key === "m" || e.key === "M") soundBtn.click();
    if (e.key === "r" || e.key === "R") startGame();
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") input.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") input.right = false;
  });

  playBtn.addEventListener("click", startGame);
  resumeBtn.addEventListener("click", resumeGame);
  homeBtn.addEventListener("click", () => openMenu("home"));
  pauseBtn.addEventListener("click", () => openMenu("pause"));
  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
  syncHud();
  draw();
  openMenu("home");
})(); 
