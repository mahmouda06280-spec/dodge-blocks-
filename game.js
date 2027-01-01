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
  const modePanel = document.getElementById("mode-panel");
  const trackPanel = document.getElementById("track-panel");
  const shopPanel = document.getElementById("shop-panel");
  const coinsCountEl = document.getElementById("coins-count");

  const introOverlay = document.getElementById("intro-overlay");
  const introPercentEl = document.getElementById("intro-percent");
  const introStatusEl = document.getElementById("intro-player-status");
  const introSkipBtn = document.getElementById("intro-skip-btn");

  const BEST_KEY = "dodge_blocks_neon_best_v6";
  const COINS_KEY = "dodge_blocks_coins_v1";
  const SKIN_KEY = "dodge_blocks_skin_v1";
  const OWNED_SKINS_KEY = "dodge_blocks_owned_skins_v1";
  const MODE_KEY = "dodge_blocks_mode_v1";
  const THEME_KEY = "dodge_blocks_theme_v1";

  const MODES = [
    { id: "normal", name: "عادي", desc: "سرعة 1.0x", mult: 1.0 },
    { id: "hard", name: "صعب", desc: "سرعة 1.35x", mult: 1.35 },
    { id: "hell", name: "جحيم", desc: "سرعة 1.75x", mult: 1.75 }
  ];

  const FLOOR_THEMES = [
    { id: "ocean", name: "محيط نيون", artist: "Synth Wave", top: "#071730", mid: "#133668", bot: "#040814", grid: "rgba(56, 189, 248, 0.24)", subGrid: "rgba(56, 189, 248, 0.08)", orbA: "rgba(34, 211, 238, 0.34)", orbB: "rgba(167, 139, 250, 0.26)" },
    { id: "cyber", name: "سايبربانك", artist: "Neon Pulse", top: "#240844", mid: "#52177e", bot: "#090414", grid: "rgba(244, 114, 182, 0.24)", subGrid: "rgba(244, 114, 182, 0.08)", orbA: "rgba(251, 113, 133, 0.34)", orbB: "rgba(56, 189, 248, 0.26)" },
    { id: "emerald", name: "زمردي", artist: "Aurora Beat", top: "#04332b", mid: "#0d6e66", bot: "#020e12", grid: "rgba(52, 211, 153, 0.24)", subGrid: "rgba(52, 211, 153, 0.08)", orbA: "rgba(250, 204, 21, 0.28)", orbB: "rgba(34, 211, 238, 0.26)" },
    { id: "crimson", name: "قرمزي", artist: "Overdrive", top: "#3d0415", mid: "#8f1034", bot: "#0e0308", grid: "rgba(251, 191, 36, 0.24)", subGrid: "rgba(251, 191, 36, 0.08)", orbA: "rgba(244, 114, 182, 0.35)", orbB: "rgba(251, 146, 60, 0.28)" }
  ];

  const SKINS = [
    { id: "classic", name: "نيون أبيض", color: "#ffffff", ring: "#38bdf8", glow: "#38bdf8", price: 0 },
    { id: "cyan", name: "محيط سماوي", color: "#a5f3fc", ring: "#0284c7", glow: "#22d3ee", price: 250 },
    { id: "gold", name: "ذهبي ملكي", color: "#fef08a", ring: "#d97706", glow: "#facc15", price: 450 },
    { id: "emerald", name: "زمردي حيوي", color: "#a7f3d0", ring: "#059669", glow: "#34d399", price: 650 },
    { id: "plasma", name: "وردي بلازما", color: "#fbcfe8", ring: "#db2777", glow: "#f472b6", price: 900 },
    { id: "solar", name: "بركاني", color: "#fed7aa", ring: "#ea580c", glow: "#fb923c", price: 1150 },
    { id: "violet", name: "بنفسجي ملكي", color: "#e9d5ff", ring: "#7c3aed", glow: "#a78bfa", price: 1450 },
    { id: "aurora", name: "شفق قطبي", color: "#ccfbf1", ring: "#0d9488", glow: "#2dd4bf", price: 1750 },
    { id: "crimson", name: "قرمزي ناري", color: "#fecdd3", ring: "#e11d48", glow: "#fb7185", price: 2050 },
    { id: "electric", name: "كهربائي", color: "#bfdbfe", ring: "#2563eb", glow: "#60a5fa", price: 2350 },
    { id: "lime", name: "ليموني مشع", color: "#ecfccb", ring: "#65a30d", glow: "#a3e635", price: 2650 },
    { id: "magenta", name: "ماجنتا حاد", color: "#f5d0fe", ring: "#c026d3", glow: "#e879f9", price: 2950 },
    { id: "amber", name: "عنبر ذهبي", color: "#fde68a", ring: "#b45309", glow: "#fbbf24", price: 3300 },
    { id: "ice", name: "كريستال جليدي", color: "#e0f2fe", ring: "#0369a1", glow: "#7dd3fc", price: 3650 },
    { id: "sunset", name: "غسق أرجواني", color: "#fed7aa", ring: "#9333ea", glow: "#f97316", price: 4050 },
    { id: "prism", name: "منشور كوني", color: "#ffffff", ring: "#ec4899", glow: "#38bdf8", price: 4500, rainbow: true }
  ];

  let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
  let coins = Number(localStorage.getItem(COINS_KEY) || 0);
  let ownedSkins = JSON.parse(localStorage.getItem(OWNED_SKINS_KEY) || '["classic"]');
  let activeSkinId = localStorage.getItem(SKIN_KEY) || "classic";
  let activeModeId = localStorage.getItem(MODE_KEY) || "hard";
  let activeThemeId = localStorage.getItem(THEME_KEY) || "ocean";
  if (!ownedSkins.includes("classic")) ownedSkins.push("classic");

  bestEl.textContent = String(bestScore);
  if (coinsCountEl) coinsCountEl.textContent = String(coins);

  function getActiveSkin() {
    return SKINS.find((s) => s.id === activeSkinId) || SKINS[0];
  }

  function getActiveMode() {
    return MODES.find((m) => m.id === activeModeId) || MODES[1];
  }

  function getActiveThemeIndex() {
    const idx = FLOOR_THEMES.findIndex((t) => t.id === activeThemeId);
    return idx >= 0 ? idx : 0;
  }

  function saveProgression() {
    localStorage.setItem(COINS_KEY, String(coins));
    localStorage.setItem(OWNED_SKINS_KEY, JSON.stringify(ownedSkins));
    localStorage.setItem(SKIN_KEY, activeSkinId);
    localStorage.setItem(MODE_KEY, activeModeId);
    localStorage.setItem(THEME_KEY, activeThemeId);
    if (coinsCountEl) coinsCountEl.textContent = String(coins);
  }

  function renderModes() {
    if (!modePanel) return;
    modePanel.innerHTML = "";
    for (const m of MODES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-card" + (m.id === activeModeId ? " active" : "");
      btn.innerHTML = `<strong>${m.name}</strong><span>${m.desc}</span>`;
      btn.addEventListener("click", () => {
        activeModeId = m.id;
        saveProgression();
        sfx.powerup();
        renderModes();
      });
      modePanel.appendChild(btn);
    }
  }

  function renderTracks() {
    if (!trackPanel) return;
    trackPanel.innerHTML = "";
    for (const t of FLOOR_THEMES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-card" + (t.id === activeThemeId ? " active" : "");
      btn.innerHTML = `<strong>${t.name}</strong><span>${t.artist}</span>`;
      btn.addEventListener("click", () => {
        activeThemeId = t.id;
        saveProgression();
        buildBgCache();
        draw();
        sfx.powerup();
        renderTracks();
      });
      trackPanel.appendChild(btn);
    }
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
      const swatch = skin.rainbow
        ? "conic-gradient(#ff4d6d, #facc15, #34d399, #38bdf8, #a78bfa, #ff4d6d)"
        : `radial-gradient(circle at 35% 35%, ${skin.color}, ${skin.ring})`;
      btn.innerHTML = `
        <span class="skin-left">
          <span class="skin-dot" style="background:${swatch};box-shadow:0 0 12px ${skin.glow}"></span>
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

  function toggleSound() {
    soundEnabled = !soundEnabled;
    soundBtn.textContent = soundEnabled ? "🔊" : "🔇";
    if (menuSoundBtn) menuSoundBtn.textContent = soundEnabled ? "🔊 الصوت" : "🔇 مكتوم";
    syncMusicState();
    if (soundEnabled) { ensureAudio(); sfx.levelUp(); }
  }

  soundBtn.addEventListener("click", toggleSound);

  let viewW = 800;
  let viewH = 520;
  let cachedThemeKey = "";
  let bgCache = null;
  let rafId = 0;

  const player = {
    x: 400,
    y: 450,
    r: 16,
    baseSpeed: 445,
    invulnTimer: 0,
    hasShield: false,
    slowTimer: 0,
    trail: []
  };

  let playerLaser = { active: false, timer: 0, duration: 0.22, width: 16, cost: 14 };
  let floor = 1;

  function getTheme() {
    const baseIdx = getActiveThemeIndex();
    return FLOOR_THEMES[(baseIdx + floor - 1) % FLOOR_THEMES.length];
  }

  function buildBgCache() {
    const off = document.createElement("canvas");
    const scale = 2.6;
    off.width = Math.max(1, Math.round(viewW * scale));
    off.height = Math.max(1, Math.round(viewH * scale));
    const octx = off.getContext("2d");
    octx.setTransform(scale, 0, 0, scale, 0, 0);

    const theme = getTheme();
    const grad = octx.createLinearGradient(0, 0, 0, viewH);
    grad.addColorStop(0, theme.top);
    grad.addColorStop(0.55, theme.mid);
    grad.addColorStop(1, theme.bot);
    octx.fillStyle = grad;
    octx.fillRect(0, 0, viewW, viewH);

    const orb1 = octx.createRadialGradient(viewW * 0.22, viewH * 0.2, 10, viewW * 0.22, viewH * 0.2, Math.min(viewW, viewH) * 0.48);
    orb1.addColorStop(0, theme.orbA);
    orb1.addColorStop(1, "rgba(0,0,0,0)");
    octx.fillStyle = orb1;
    octx.fillRect(0, 0, viewW, viewH);

    const orb2 = octx.createRadialGradient(viewW * 0.8, viewH * 0.34, 10, viewW * 0.8, viewH * 0.34, Math.min(viewW, viewH) * 0.44);
    orb2.addColorStop(0, theme.orbB);
    orb2.addColorStop(1, "rgba(0,0,0,0)");
    octx.fillStyle = orb2;
    octx.fillRect(0, 0, viewW, viewH);

    octx.strokeStyle = theme.subGrid;
    octx.lineWidth = 0.7;
    for (let x = 0; x <= viewW; x += 22) {
      octx.beginPath(); octx.moveTo(x, 0); octx.lineTo(x, viewH); octx.stroke();
    }
    octx.strokeStyle = theme.grid;
    octx.lineWidth = 1.15;
    for (let x = 0; x <= viewW; x += 44) {
      octx.beginPath(); octx.moveTo(x, 0); octx.lineTo(x, viewH); octx.stroke();
    }
    for (let y = 0; y <= viewH; y += 44) {
      octx.beginPath(); octx.moveTo(0, y); octx.lineTo(viewW, y); octx.stroke();
    }

    bgCache = off;
    cachedThemeKey = `${activeThemeId}-${floor}`;
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const isMobile = window.matchMedia("(max-width: 720px)").matches;
    const dpr = Math.min(Math.max(window.devicePixelRatio || 1, isMobile ? 3.0 : 2.0), 3.0);
    viewW = Math.max(320, rect.width);
    viewH = Math.max(320, rect.height);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    player.y = viewH - 64;
    player.x = Math.min(Math.max(player.r + 12, player.x), viewW - player.r - 12);
    buildBgCache();
  }

  const stars = Array.from({ length: 76 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.1 + Math.random() * 2.5,
    speed: 0.04 + Math.random() * 0.1,
    hue: [190, 270, 330, 48, 155, 18][Math.floor(Math.random() * 6)]
  }));

  let beams = [];
  let lasers = [];
  let powerups = [];
  let coinDrops = [];
  let particles = [];
  let popups = [];
  const MAX_PARTICLES = 110;
  const MAX_POPUPS = 22;

  let gridOffset = 0;
  let timeSec = 0;
  let floorScore = 0;
  let totalScore = 0;
  let runCoins = 0;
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

  function resetPointerInput() {
    input.left = false;
    input.right = false;
    input.pointerActive = false;
    input.targetX = null;
  }

  function scheduleLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function getFloorTarget(f) { return f * 1000; }

  function getSpeedMultiplier(f) {
    const modeMult = getActiveMode().mult;
    if (f <= 1) return 1.35 * modeMult;
    if (f === 2) return 2.55 * modeMult;
    return (2.55 + (f - 2) * 0.48) * modeMult;
  }

  function getEffectiveSpeedMultiplier() {
    const base = getSpeedMultiplier(floor);
    return player.slowTimer > 0 ? base * 0.62 : base;
  }

  function getComboMultiplier() { return Math.min(5, 1 + Math.floor(combo / 3)); }
  function getLaserInterval(f) { return Math.max(18, 42 - (f - 1) * 5); }

  function addPopup(x, y, text, color = "#fde047") {
    if (popups.length >= MAX_POPUPS) popups.shift();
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

  function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      if (particles.length >= MAX_PARTICLES) particles.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * 220;
      particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 0.3 + Math.random() * 0.24, maxLife: 0.54, color });
    }
  }

  function firePlayerLaser() {
    if (!running || paused || playerLaser.active || energy < playerLaser.cost) return;
    energy = Math.max(0, energy - playerLaser.cost);
    playerLaser.active = true;
    playerLaser.timer = playerLaser.duration;
    sfx.playerShot();
    spawnParticles(player.x, player.y - player.r, getActiveSkin().glow, 14);
    syncHud();
  }

  function resetGame() {
    resizeCanvas();
    resetPointerInput();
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
    beamTimer = 0.25; laserTimer = getLaserInterval(1); powerupTimer = 7.5; coinTimer = 1.9;
    bannerTimer = 0; shakeTimer = 0; paused = false;
    buildBgCache();
    syncHud();
  }

  function openMenu(mode = "home") {
    resetPointerInput();
    if (mode === "pause") {
      if (!running) return;
      paused = true;
      if (rafId) cancelAnimationFrame(rafId);
    } else {
      running = false;
      paused = false;
      if (rafId) cancelAnimationFrame(rafId);
    }

    window.__dodgeMusic?.pause(true);
    appEl?.classList.add("in-menu");
    renderModes();
    renderTracks();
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
      menuMsg.textContent = "جرافيك Ultra 3x — اسحب للتحرك، ولمسة مزدوجة أو ⚡ لليزر، والقط الكوينات لفتح 16 شكل.";
      playBtn.textContent = "ابدأ اللعب";
      resumeBtn.classList.add("hidden");
      homeBtn.classList.add("hidden");
    }
    menuScreen.classList.remove("hidden");
    draw();
  }

  function startGame() {
    ensureAudio();
    resetGame();
    running = true;
    paused = false;
    appEl?.classList.remove("in-menu");
    menuScreen.classList.add("hidden");
    if (soundEnabled && window.__dodgeMusic?.hasTracks) window.__dodgeMusic.resume();
    lastTime = performance.now();
    scheduleLoop();
  }

  function resumeGame() {
    if (!running) return;
    resetPointerInput();
    paused = false;
    appEl?.classList.remove("in-menu");
    menuScreen.classList.add("hidden");
    resizeCanvas();
    if (soundEnabled && window.__dodgeMusic?.hasTracks) window.__dodgeMusic.resume();
    lastTime = performance.now();
    draw();
    scheduleLoop();
  }

  function gameOver() {
    running = false;
    paused = false;
    resetPointerInput();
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
      player.invulnTimer = 0.7;
      shakeTimer = 0.16;
      sfx.shieldBreak();
      spawnParticles(x, y, "#38bdf8", 16);
      addPopup(x, y - 16, "درع!", "#38bdf8");
      syncHud();
      return;
    }

    lives -= 1;
    energy = Math.max(0, energy - 16);
    player.invulnTimer = 1.0;
    shakeTimer = 0.28;
    sfx.hit();
    spawnParticles(x, y, "#fb7185", 16);
    syncHud();
    if (lives <= 0) gameOver();
  }

  function spawnCoinDrop(x = null, y = -18, value = null) {
    const isMega = value === null && Math.random() < 0.18;
    const val = value ?? (isMega ? 25 : 8);
    const r = isMega ? 15 : 12;
    const posX = x ?? (28 + Math.random() * Math.max(40, viewW - 56));
    coinDrops.push({ x: posX, y, r, value: val, mega: val >= 25, speed: 150 + Math.random() * 55, phase: Math.random() * Math.PI * 2 });
  }

  function spawnPowerup() {
    const types = ["shield", "slow", "energy"];
    const type = types[Math.floor(Math.random() * types.length)];
    const r = 16;
    const x = 28 + Math.random() * Math.max(40, viewW - 56);
    powerups.push({ type, x, y: -r, r, speed: 145 + Math.random() * 55 });
  }

  function applyPowerup(type) {
    sfx.powerup();
    if (type === "shield") { player.hasShield = true; addPopup(player.x, player.y - 20, "🛡️ درع", "#38bdf8"); }
    else if (type === "slow") { player.slowTimer = 2.4; addPopup(player.x, player.y - 20, "⏳ تباطؤ", "#c084fc"); }
    else { energy = Math.min(100, energy + 35); addPopup(player.x, player.y - 20, "🔋 +35%", "#34d399"); }
    syncHud();
  }

  function spawnBeam() {
    const mult = getEffectiveSpeedMultiplier();
    const w = 18 + Math.random() * 16;
    const h = 48 + Math.random() * 44;
    const x = 18 + Math.random() * Math.max(40, viewW - 36 - w);
    const speed = (175 + Math.random() * 105) * mult;
    const palette = ["#22d3ee", "#a78bfa", "#f472b6", "#fb923c", "#34d399", "#facc15", "#fb7185"];
    beams.push({ x, y: -h, w, h, speed, color: palette[Math.floor(Math.random() * palette.length)] });
  }

  function spawnLaserLane() {
    const isHorizontal = floor >= 1 && Math.random() < 0.42;
    if (isHorizontal) {
      const h = 20;
      const y = Math.max(110, Math.min(viewH - 130, player.y - 35 - Math.random() * 120));
      lasers.push({ mode: "h", x: 0, y, w: viewW, h, state: "warn", timer: 0.65, activeDuration: 0.5, dealtDamage: false });
    } else {
      const w = 34 + Math.random() * 20;
      const x = 24 + Math.random() * Math.max(40, viewW - 48 - w);
      lasers.push({ mode: "v", x, y: 0, w, h: viewH, state: "warn", timer: 0.7, activeDuration: 0.55, dealtDamage: false });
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
    if (!running || paused) return;
    timeSec += dt;
    const mult = getEffectiveSpeedMultiplier();
    gridOffset = (gridOffset + 170 * mult * dt) % 44;

    for (const s of stars) {
      s.y += s.speed * mult * dt;
      if (s.y > 1) { s.y = 0; s.x = Math.random(); }
    }

    const deltaScore = dt * (50 + Math.min(110, (floor - 1) * 20));
    floorScore += deltaScore; totalScore += deltaScore;

    if (floorScore >= getFloorTarget(floor)) {
      floorScore = 0; floor += 1; bannerTimer = 1.6;
      lives = Math.min(3, lives + 1); energy = 100;
      runCoins += 50; coins += 50; saveProgression();
      buildBgCache();
      addPopup(viewW / 2, viewH / 2 - 60, "+50 🪙", "#fde047");
      sfx.levelUp();
    }

    if (input.pointerActive && input.targetX !== null) {
      const diff = input.targetX - player.x;
      player.x += diff * Math.min(1, dt * 15);
    } else {
      let dir = 0;
      if (input.left) dir -= 1;
      if (input.right) dir += 1;
      const speed = player.baseSpeed * Math.min(1.9, 1 + (getSpeedMultiplier(floor) - 1) * 0.3);
      player.x += dir * speed * dt;
    }
    player.x = Math.max(player.r + 12, Math.min(viewW - player.r - 12, player.x));

    player.trail.unshift({ x: player.x, y: player.y });
    if (player.trail.length > 14) player.trail.pop();

    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.slowTimer > 0) player.slowTimer = Math.max(0, player.slowTimer - dt);
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);
    if (comboTimer > 0) { comboTimer = Math.max(0, comboTimer - dt); if (comboTimer === 0) combo = 0; }
    energy = Math.min(100, energy + dt * 14);

    if (playerLaser.active) {
      playerLaser.timer -= dt;
      const lx = player.x - playerLaser.width / 2;
      for (let i = beams.length - 1; i >= 0; i--) {
        const b = beams[i];
        if (b.x < lx + playerLaser.width && b.x + b.w > lx && b.y < player.y) {
          combo += 1; maxCombo = Math.max(maxCombo, combo); comboTimer = 2.0;
          const pts = 15 * getComboMultiplier();
          const bonusCoins = 4;
          runCoins += bonusCoins; coins += bonusCoins; saveProgression();
          floorScore += pts; totalScore += pts;
          spawnParticles(b.x + b.w / 2, b.y + b.h / 2, b.color, 10);
          addPopup(b.x + b.w / 2, b.y, `+${pts}  +${bonusCoins}🪙`, "#fde047");
          beams.splice(i, 1);
        }
      }
      if (playerLaser.timer <= 0) playerLaser.active = false;
    }

    beamTimer -= dt;
    if (beamTimer <= 0) { spawnBeam(); beamTimer = Math.max(0.16, 0.52 / Math.sqrt(mult)); }

    coinTimer -= dt;
    if (coinTimer <= 0) { spawnCoinDrop(); coinTimer = 1.8 + Math.random() * 1.4; }

    powerupTimer -= dt;
    if (powerupTimer <= 0) { spawnPowerup(); powerupTimer = 8.5 + Math.random() * 5.0; }

    laserTimer -= dt;
    if (laserTimer <= 0) { spawnLaserLane(); laserTimer = getLaserInterval(floor); }

    for (let i = coinDrops.length - 1; i >= 0; i--) {
      const c = coinDrops[i];
      c.y += c.speed * dt;
      c.x += Math.sin(timeSec * 3.5 + c.phase) * 24 * dt;
      const dx = player.x - c.x, dy = player.y - c.y;
      if (dx * dx + dy * dy < (player.r + c.r + 3) * (player.r + c.r + 3)) {
        runCoins += c.value; coins += c.value; saveProgression();
        sfx.coin();
        spawnParticles(c.x, c.y, "#fde047", 10);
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
      if (circleRectHit(player.x, player.y, player.r * 0.86, b.x, b.y, b.w, b.h)) { damagePlayer(player.x, player.y); beams.splice(i, 1); continue; }
      if (b.y > viewH + 80) beams.splice(i, 1);
    }

    for (let i = lasers.length - 1; i >= 0; i--) {
      const l = lasers[i]; l.timer -= dt;
      if (l.state === "warn" && l.timer <= 0) { l.state = "active"; l.timer = l.activeDuration; sfx.laserFire(); }
      else if (l.state === "active") {
        if (!l.dealtDamage && circleRectHit(player.x, player.y, player.r * 0.88, l.x, l.y, l.w, l.h)) { l.dealtDamage = true; damagePlayer(player.x, player.y); }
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
      const mag = shakeTimer * 20;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    const themeKey = `${activeThemeId}-${floor}`;
    if (!bgCache || cachedThemeKey !== themeKey) buildBgCache();
    ctx.drawImage(bgCache, 0, 0, viewW, viewH);

    const theme = getTheme();
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1.15;
    for (let y = -44 + gridOffset; y < viewH; y += 44) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(viewW, y); ctx.stroke();
    }

    for (const s of stars) {
      ctx.fillStyle = `hsla(${s.hue}, 96%, 78%, 0.78)`;
      ctx.beginPath(); ctx.arc(s.x * viewW, s.y * viewH, s.r, 0, Math.PI * 2); ctx.fill();
    }

    for (const c of coinDrops) {
      const pulse = 1 + Math.sin(timeSec * 8 + c.phase) * 0.1;
      const shine = Math.cos(timeSec * 4 + c.phase);
      const cg = ctx.createRadialGradient(c.x - 3, c.y - 3, 2, c.x, c.y, (c.r + 7) * pulse);
      cg.addColorStop(0, c.mega ? "rgba(251,146,60,0.55)" : "rgba(254,240,138,0.55)");
      cg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(c.x, c.y, (c.r + 7) * pulse, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = c.mega ? "#f97316" : "#eab308";
      ctx.strokeStyle = "#fef9c3";
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(c.x, c.y, c.r * pulse, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = `rgba(255,255,255,${0.35 + shine * 0.2})`;
      ctx.beginPath(); ctx.arc(c.x - c.r * 0.3, c.y - c.r * 0.32, c.r * 0.35, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = "#1e1b4b";
      ctx.font = "900 11px system-ui, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(c.mega ? "3x" : "¢", c.x, c.y + 0.5);
    }

    for (const p of powerups) {
      const color = p.type === "shield" ? "#38bdf8" : p.type === "slow" ? "#c084fc" : "#34d399";
      const icon = p.type === "shield" ? "🛡️" : p.type === "slow" ? "⏳" : "🔋";
      const pg = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.r * 1.8);
      pg.addColorStop(0, color + "66"); pg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 1.8, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = "rgba(15, 23, 42, 0.94)"; ctx.strokeStyle = color; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.font = "16px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(icon, p.x, p.y + 1);
    }

    for (const l of lasers) {
      if (l.state === "warn") {
        ctx.fillStyle = "rgba(244, 63, 94, 0.26)"; ctx.fillRect(l.x, l.y, l.w, l.h);
        ctx.strokeStyle = "#fda4af"; ctx.lineWidth = 2.4; ctx.strokeRect(l.x, l.y, l.w, l.h);
      } else {
        const grad = l.mode === "h"
          ? ctx.createLinearGradient(0, l.y, 0, l.y + l.h)
          : ctx.createLinearGradient(l.x, 0, l.x + l.w, 0);
        grad.addColorStop(0, "rgba(244, 63, 94, 0.15)");
        grad.addColorStop(0.25, "rgba(244, 63, 94, 0.85)");
        grad.addColorStop(0.5, "#ffffff");
        grad.addColorStop(0.75, "rgba(244, 63, 94, 0.85)");
        grad.addColorStop(1, "rgba(244, 63, 94, 0.15)");
        ctx.fillStyle = grad; ctx.fillRect(l.x, l.y, l.w, l.h);
      }
    }

    for (const b of beams) {
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 9); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath(); ctx.roundRect(b.x + 2, b.y + 2, Math.max(4, b.w - 4), 12, 6); ctx.fill();
    }

    const skin = getActiveSkin();
    const glowColor = skin.rainbow ? `hsl(${(timeSec * 180) % 360}, 95%, 62%)` : skin.glow;
    const ringColor = skin.rainbow ? `hsl(${(timeSec * 180 + 120) % 360}, 90%, 50%)` : skin.ring;

    if (playerLaser.active) {
      const lx = player.x - playerLaser.width / 2;
      const outer = ctx.createLinearGradient(0, player.y, 0, 0);
      outer.addColorStop(0, glowColor); outer.addColorStop(1, "rgba(56, 189, 248, 0.08)");
      ctx.fillStyle = outer;
      ctx.fillRect(lx - 8, 0, playerLaser.width + 16, player.y);

      const core = ctx.createLinearGradient(0, player.y, 0, 0);
      core.addColorStop(0, "#ffffff"); core.addColorStop(0.45, glowColor); core.addColorStop(1, "rgba(255,255,255,0.2)");
      ctx.fillStyle = core;
      ctx.fillRect(lx, 0, playerLaser.width, player.y);
    }

    for (let i = player.trail.length - 1; i >= 0; i--) {
      const t = player.trail[i];
      ctx.globalAlpha = (1 - i / player.trail.length) * 0.36;
      ctx.fillStyle = glowColor;
      ctx.beginPath(); ctx.arc(t.x, t.y, player.r * (0.9 - i * 0.045), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    const blink = player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0;
    if (!blink) {
      const halo = ctx.createRadialGradient(player.x, player.y, player.r * 0.4, player.x, player.y, player.r * 2.5);
      halo.addColorStop(0, glowColor + "77");
      halo.addColorStop(0.6, ringColor + "22");
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(player.x, player.y, player.r * 2.5, 0, Math.PI * 2); ctx.fill();

      const a1 = timeSec * 5.2;
      const a2 = -timeSec * 3.8;
      ctx.fillStyle = glowColor;
      ctx.beginPath(); ctx.arc(player.x + Math.cos(a1) * (player.r + 9), player.y + Math.sin(a1) * (player.r + 9), 4.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ringColor;
      ctx.beginPath(); ctx.arc(player.x + Math.cos(a2) * (player.r + 9), player.y + Math.sin(a2) * (player.r + 9), 3.6, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.arc(player.x, player.y, player.r + 4, 0, Math.PI * 2); ctx.stroke();

      const orb = ctx.createRadialGradient(player.x - 5, player.y - 5, 2, player.x, player.y, player.r);
      orb.addColorStop(0, skin.color);
      orb.addColorStop(1, ringColor);
      ctx.fillStyle = orb;
      ctx.beginPath(); ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2); ctx.fill();

      if (player.hasShield) {
        const pulseR = player.r + 12 + Math.sin(timeSec * 9) * 2.5;
        ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 3.6;
        ctx.beginPath(); ctx.arc(player.x, player.y, pulseR, 0, Math.PI * 2); ctx.stroke();
      }
    }

    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2); ctx.fill();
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
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)"; ctx.beginPath(); ctx.roundRect(viewW / 2 - 75, 26, 150, 26, 999); ctx.fill();
      ctx.fillStyle = "#e0f2fe"; ctx.font = "700 12px system-ui, sans-serif"; ctx.fillText(txt, viewW / 2, 39);
    }

    if (bannerTimer > 0) {
      ctx.fillStyle = "rgba(7, 12, 28, 0.92)"; ctx.beginPath(); ctx.roundRect(viewW / 2 - 150, viewH / 2 - 40, 300, 80, 16); ctx.fill();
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
    if (running && !paused) scheduleLoop();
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
    if (running && !paused && (e.key === " " || e.key === "f" || e.key === "F")) { e.preventDefault(); firePlayerLaser(); }
    if (e.key === "p" || e.key === "P") { if (running) (paused ? resumeGame() : openMenu("pause")); }
    if (e.key === "m" || e.key === "M") toggleSound();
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

  function runIntroSplash() {
    if (!introOverlay) return;
    const approxLevel = Math.max(1, Math.floor(bestScore / 1000) + 1);
    if (introStatusEl) introStatusEl.textContent = `المستوى ${approxLevel} • ${coins} 🪙`;

    let pct = 0;
    const timer = setInterval(() => {
      pct = Math.min(100, pct + Math.floor(14 + Math.random() * 18));
      if (introPercentEl) introPercentEl.textContent = `${pct}%`;
      if (pct >= 100) {
        clearInterval(timer);
        setTimeout(() => introOverlay.classList.add("hidden"), 220);
      }
    }, 150);

    introSkipBtn?.addEventListener("click", () => {
      clearInterval(timer);
      introOverlay.classList.add("hidden");
    }, { once: true });
  }

  resizeCanvas();
  syncHud();
  draw();
  openMenu("home");
  runIntroSplash();
})(); 
