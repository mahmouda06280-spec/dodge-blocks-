const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const stageEl = document.getElementById("stage");
const stageNameEl = document.getElementById("stageName");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const livesEl = document.getElementById("lives");
const ammoEl = document.getElementById("ammo");

const BEST_KEY = "dodge_blocks_best_v1";
let bestScore = Number(localStorage.getItem(BEST_KEY) || 0);
bestEl.textContent = bestScore;

let audioCtx = null;
let muted = false;
function beep(freq = 440, duration = 0.08, type = "sine") {
  if (muted) return;
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = 0.06;
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

const STAGE_NAMES = ["إحماء", "مناورة", "عاصفة", "متاهة", "الزعيم"];

function getStageConfig(stageNum) {
  const idx = (stageNum - 1) % STAGE_NAMES.length;
  const cycle = Math.floor((stageNum - 1) / STAGE_NAMES.length);
  const isBoss = stageNum % 5 === 0;

  // الدور 1 هادي، ومن الدور 2 السرعة تقفز بقوة وتستمر في الزيادة
  const speedMult = stageNum === 1 ? 0.78 : 1.65 + (stageNum - 2) * 0.32;
  const spawnRate = stageNum === 1
    ? 1.05
    : Math.max(0.15, 0.48 - (stageNum - 2) * 0.065);

  return {
    name: cycle > 0 ? `${STAGE_NAMES[idx]} ×${cycle + 1}` : STAGE_NAMES[idx],
    cycle,
    isBoss,
    // كل دور = 1000 × رقم الدور (الدور 1: 1000، الدور 2: 2000، الدور 3: 3000...)
    goal: isBoss ? 0 : stageNum * 1000,
    spawnRate,
    speedMult,
    zigzagChance: Math.min(0.75, stageNum === 1 ? 0.12 : 0.38 + (stageNum - 2) * 0.07),
    powerupChance: 0.20,
    bossHp: 50 + stageNum * 12
  };
}

const keys = {};
let state = "stage_intro"; // stage_intro | playing | paused | gameover
let introTimer = 2.0;
let stage = 1;
let score = 0;
let stageScore = 0;
let spawnTimer = 0;
let shake = 0;
let doubleScoreTimer = 0;

const player = {
  x: canvas.width / 2 - 22,
  y: canvas.height - 64,
  w: 44,
  h: 24,
  speed: 430,
  lives: 3,
  invuln: 0,
  shield: false,
  dashCooldown: 0,
  dashTimer: 0,
  energy: 100,
  fireCooldown: 0
};

const blocks = [];
const bullets = [];
const powerups = [];
const particles = [];
let boss = null;

const stars = Array.from({ length: 45 }, () => ({
  x: Math.random() * canvas.width,
  y: Math.random() * canvas.height,
  r: Math.random() * 1.8 + 0.5,
  s: Math.random() * 35 + 18
}));

function addPoints(basePts) {
  const mult = doubleScoreTimer > 0 ? 2 : 1;
  const pts = basePts * mult;
  score += pts;
  stageScore += pts;
  if (score > bestScore) {
    bestScore = Math.floor(score);
    localStorage.setItem(BEST_KEY, String(bestScore));
  }
}

function startStage(stageNum, clearEntities = true) {
  stage = stageNum;
  stageScore = 0;
  const cfg = getStageConfig(stage);
  if (clearEntities) {
    blocks.length = 0;
    bullets.length = 0;
    powerups.length = 0;
  }
  player.energy = 100;
  spawnTimer = 0.55;
  introTimer = 2.0;
  state = "stage_intro";
  boss = cfg.isBoss
    ? {
        x: canvas.width / 2 - 72,
        y: 48,
        w: 144,
        h: 38,
        vx: (155 + (stage - 1) * 28) * (cfg.cycle % 2 === 0 ? 1 : -1),
        hp: cfg.bossHp,
        maxHp: cfg.bossHp,
        shotTimer: Math.max(0.35, 1.05 - (stage - 1) * 0.12)
      }
    : null;
  beep(cfg.isBoss ? 170 : 560, 0.22, cfg.isBoss ? "sawtooth" : "triangle");
  syncHud();
}

function resetGame() {
  score = 0;
  stageScore = 0;
  shake = 0;
  doubleScoreTimer = 0;
  particles.length = 0;
  player.x = canvas.width / 2 - player.w / 2;
  player.lives = 3;
  player.invuln = 0;
  player.shield = false;
  player.dashCooldown = 0;
  player.dashTimer = 0;
  player.fireCooldown = 0;
  startStage(1, true);
}

function syncHud() {
  const cfg = getStageConfig(stage);
  stageEl.textContent = stage;
  stageNameEl.textContent = cfg.name;
  scoreEl.textContent = `${Math.floor(stageScore)}/${cfg.goal || "BOSS"}`;
  bestEl.textContent = bestScore;
  livesEl.textContent = "♥".repeat(Math.max(0, player.lives)) || "0";
  ammoEl.textContent = `${Math.floor(player.energy)}%`;
}

function spawnParticles(x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 180 + 45;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.45 + Math.random() * 0.25,
      color
    });
  }
}

function spawnBlock(fromBoss = false) {
  const cfg = getStageConfig(stage);
  const isZigzag = !fromBoss && Math.random() < cfg.zigzagChance;
  const w = fromBoss ? 34 : Math.random() * 54 + 30;
  const h = fromBoss ? 18 : Math.random() * 16 + 18;
  const x = fromBoss
    ? boss.x + Math.random() * Math.max(1, boss.w - w)
    : Math.random() * (canvas.width - w);
  const stageBoost = stage === 1 ? 0 : 75 + (stage - 2) * 26;
  blocks.push({
    x,
    y: fromBoss ? boss.y + boss.h : -h,
    w, h,
    vy: (fromBoss ? 225 : 130 + stageBoost) * cfg.speedMult + Math.random() * 55,
    vx: isZigzag ? (Math.random() < 0.5 ? -1 : 1) * (95 + (stage - 1) * 24) : 0,
    zigzag: isZigzag,
    color: fromBoss ? "#fb7185" : isZigzag ? "#f59e0b" : "#ef4444"
  });
}

function spawnPowerup() {
  const types = ["shield", "slow", "double", "heal"];
  const type = types[Math.floor(Math.random() * types.length)];
  powerups.push({
    x: Math.random() * (canvas.width - 26) + 13,
    y: -20,
    r: 12,
    vy: 125,
    type
  });
}

function fireLaser() {
  if (state !== "playing") return;
  if (player.fireCooldown > 0 || player.energy < 14) return;
  player.energy -= 14;
  player.fireCooldown = 0.16;
  bullets.push({
    x: player.x + player.w / 2 - 3,
    y: player.y - 10,
    w: 6,
    h: 16,
    vy: -620
  });
  beep(960, 0.05, "square");
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  keys[k] = true;

  if (k === "p" || e.key === "Escape") {
    if (state === "playing") state = "paused";
    else if (state === "paused") state = "playing";
  }
  if (k === "m") muted = !muted;
  if (k === "r" && state === "gameover") resetGame();
  if (e.code === "Space") {
    e.preventDefault();
    fireLaser();
  }
  if (e.key === "Shift" && state === "playing" && player.dashCooldown <= 0) {
    player.dashTimer = 0.16;
    player.dashCooldown = 1.2;
    beep(620, 0.07, "triangle");
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});

canvas.addEventListener("pointerdown", fireLaser);

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  update(dt);
  draw();
  requestAnimationFrame(loop);
}

function damagePlayer() {
  if (player.shield) {
    player.shield = false;
    player.invuln = 0.8;
    spawnParticles(player.x + player.w / 2, player.y, "#60a5fa", 16);
    beep(520, 0.1, "sine");
    return;
  }
  if (player.invuln <= 0) {
    player.lives -= 1;
    player.invuln = 1.2;
    shake = 12;
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, "#f87171", 22);
    beep(180, 0.2, "sawtooth");
    if (player.lives <= 0) {
      state = "gameover";
      syncHud();
    }
  }
}

function update(dt) {
  for (const s of stars) {
    s.y += s.s * dt;
    if (s.y > canvas.height) { s.y = 0; s.x = Math.random() * canvas.width; }
  }

  if (state === "stage_intro") {
    introTimer -= dt;
    if (introTimer <= 0) state = "playing";
    return;
  }

  if (state !== "playing") return;

  const cfg = getStageConfig(stage);

  if (!cfg.isBoss && stageScore >= cfg.goal) {
    startStage(stage + 1, true);
    return;
  }

  if (player.invuln > 0) player.invuln -= dt;
  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (player.fireCooldown > 0) player.fireCooldown -= dt;
  if (doubleScoreTimer > 0) doubleScoreTimer -= dt;
  if (shake > 0) shake = Math.max(0, shake - dt * 28);
  player.energy = Math.min(100, player.energy + dt * 24);

  let dir = 0;
  if (keys["arrowleft"] || keys["a"]) dir -= 1;
  if (keys["arrowright"] || keys["d"]) dir += 1;

  let speed = player.speed;
  if (player.dashTimer > 0) {
    player.dashTimer -= dt;
    speed *= 2.5;
  }

  player.x += dir * speed * dt;
  player.x = Math.max(0, Math.min(canvas.width - player.w, player.x));

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnBlock(false);
    if (Math.random() < cfg.powerupChance) spawnPowerup();
    spawnTimer = cfg.spawnRate;
  }

  if (boss) {
    boss.x += boss.vx * dt;
    if (boss.x <= 12 || boss.x + boss.w >= canvas.width - 12) boss.vx *= -1;
    boss.shotTimer -= dt;
    if (boss.shotTimer <= 0) {
      spawnBlock(true);
      boss.shotTimer = Math.max(0.35, 1.05 - (stage - 1) * 0.12);
    }
    if (rectsOverlap(player, boss) && player.dashTimer <= 0) {
      damagePlayer();
    }
  }

  for (let i = bullets.length - 1; i >= 0; i--) {
    const bl = bullets[i];
    bl.y += bl.vy * dt;
    if (bl.y < -20) { bullets.splice(i, 1); continue; }

    if (boss && rectsOverlap(bl, boss)) {
      bullets.splice(i, 1);
      boss.hp -= 2;
      addPoints(15);
      spawnParticles(bl.x, bl.y, "#fde047", 6);
      if (boss.hp <= 0) {
        addPoints(400);
        spawnParticles(boss.x + boss.w / 2, boss.y + boss.h / 2, "#fb7185", 36);
        shake = 16;
        beep(320, 0.3, "triangle");
        boss = null;
        startStage(stage + 1, true);
        return;
      }
      continue;
    }

    let hitBlock = false;
    for (let j = blocks.length - 1; j >= 0; j--) {
      if (rectsOverlap(bl, blocks[j])) {
        const b = blocks[j];
        blocks.splice(j, 1);
        addPoints(45);
        spawnParticles(b.x + b.w / 2, b.y + b.h / 2, b.color, 10);
        hitBlock = true;
        break;
      }
    }
    if (hitBlock) bullets.splice(i, 1);
  }

  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i];
    b.y += b.vy * dt;
    if (b.zigzag) {
      b.x += b.vx * dt;
      if (b.x <= 0 || b.x + b.w >= canvas.width) b.vx *= -1;
    }

    if (rectsOverlap(player, b)) {
      blocks.splice(i, 1);
      if (player.dashTimer > 0) {
        addPoints(60);
        spawnParticles(b.x + b.w / 2, b.y + b.h / 2, "#38bdf8", 12);
        beep(780, 0.06, "square");
        continue;
      }
      damagePlayer();
      if (state === "gameover") return;
      continue;
    }

    if (b.y > canvas.height + 40) {
      blocks.splice(i, 1);
      addPoints(15);
    }
  }

  for (let i = powerups.length - 1; i >= 0; i--) {
    const p = powerups[i];
    p.y += p.vy * dt;
    const hit = p.x + p.r > player.x && p.x - p.r < player.x + player.w &&
                p.y + p.r > player.y && p.y - p.r < player.y + player.h;
    if (hit) {
      if (p.type === "shield") player.shield = true;
      if (p.type === "heal") player.lives = Math.min(5, player.lives + 1);
      if (p.type === "double") doubleScoreTimer = 8;
      if (p.type === "slow") blocks.forEach((b) => (b.vy *= 0.65));
      addPoints(40);
      spawnParticles(p.x, p.y, "#34d399", 14);
      beep(880, 0.12, "triangle");
      powerups.splice(i, 1);
      continue;
    }
    if (p.y > canvas.height + 30) powerups.splice(i, 1);
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) particles.splice(i, 1);
  }

  syncHud();
}

function draw() {
  ctx.save();
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }

  ctx.fillStyle = "#0c1220";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(255,255,255,0.45)";
  for (const s of stars) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const cfg = getStageConfig(stage);
  if (!cfg.isBoss && cfg.goal > 0) {
    const pct = Math.max(0, Math.min(1, stageScore / cfg.goal));
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(14, 12, canvas.width - 28, 7);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(14, 12, (canvas.width - 28) * pct, 7);
  }

  for (const bl of bullets) {
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(bl.x, bl.y, bl.w, bl.h);
  }

  for (const p of powerups) {
    const colors = { shield: "#38bdf8", heal: "#f43f5e", double: "#facc15", slow: "#a78bfa" };
    ctx.fillStyle = colors[p.type] || "#34d399";
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const b of blocks) {
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, 6);
    ctx.fill();
  }

  if (boss) {
    ctx.fillStyle = "#e11d48";
    ctx.beginPath();
    ctx.roundRect(boss.x, boss.y, boss.w, boss.h, 8);
    ctx.fill();

    const ratio = Math.max(0, boss.hp / boss.maxHp);
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(boss.x, boss.y - 12, boss.w, 7);
    ctx.fillStyle = "#fb7185";
    ctx.fillRect(boss.x, boss.y - 12, boss.w * ratio, 7);
  }

  const blink = player.invuln > 0 && Math.floor(player.invuln * 16) % 2 === 0;
  if (!blink) {
    ctx.fillStyle = player.dashTimer > 0 ? "#38bdf8" : "#22c55e";
    ctx.beginPath();
    ctx.roundRect(player.x, player.y, player.w, player.h, 7);
    ctx.fill();

    if (player.shield) {
      ctx.strokeStyle = "#7dd3fc";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(player.x - 4, player.y - 4, player.w + 8, player.h + 8);
    }
  }

  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life * 1.8);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, 4, 4);
  }
  ctx.globalAlpha = 1;

  if (doubleScoreTimer > 0) {
    ctx.fillStyle = "#facc15";
    ctx.font = "bold 14px system-ui";
    ctx.fillText(`2X SCORE (${doubleScoreTimer.toFixed(1)}s)`, 14, 38);
  }

  if (state === "stage_intro") {
    ctx.fillStyle = "rgba(9, 13, 22, 0.72)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.font = "bold 32px system-ui";
    ctx.fillText(`الدور ${stage}: ${cfg.name}`, canvas.width / 2, canvas.height / 2 - 14);
    ctx.font = "16px system-ui";
    ctx.fillText(
      cfg.isBoss ? "اهزم الزعيم للانتقال للدور التالي!" : `الهدف: ${cfg.goal} نقطة`,
      canvas.width / 2,
      canvas.height / 2 + 22
    );
    ctx.textAlign = "start";
  }

  if (state === "paused" || state === "gameover") {
    ctx.fillStyle = "rgba(9, 13, 22, 0.76)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.font = "bold 34px system-ui";
    ctx.fillText(state === "paused" ? "إيقاف مؤقت" : "انتهت اللعبة", canvas.width / 2, canvas.height / 2 - 22);
    ctx.font = "16px system-ui";
    ctx.fillText(
      state === "paused" ? "اضغط P للعودة" : `وصلت للدور ${stage} (إجمالي ${Math.floor(score)}) — اضغط R`,
      canvas.width / 2,
      canvas.height / 2 + 18
    );
    ctx.textAlign = "start";
  }

  ctx.restore();
}

function bindHoldButton(id, onDown, onUp) {
  const el = document.getElementById(id);
  if (!el) return;

  const press = (e) => {
    e.preventDefault();
    el.classList.add("active");
    onDown();
  };
  const release = (e) => {
    if (e) e.preventDefault();
    el.classList.remove("active");
    if (onUp) onUp();
  };

  el.addEventListener("pointerdown", press);
  el.addEventListener("pointerup", release);
  el.addEventListener("pointercancel", release);
  el.addEventListener("pointerleave", release);
}

bindHoldButton(
  "btnLeft",
  () => { keys["arrowleft"] = true; },
  () => { keys["arrowleft"] = false; }
);

bindHoldButton(
  "btnRight",
  () => { keys["arrowright"] = true; },
  () => { keys["arrowright"] = false; }
);

bindHoldButton("btnFire", () => {
  if (state === "gameover") { resetGame(); return; }
  fireLaser();
});

bindHoldButton("btnDash", () => {
  if (state === "playing" && player.dashCooldown <= 0) {
    player.dashTimer = 0.16;
    player.dashCooldown = 1.2;
    beep(620, 0.07, "triangle");
  }
});

startStage(1, true);
requestAnimationFrame(loop); 
