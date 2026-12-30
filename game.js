const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const restartBtn = document.getElementById("restart");

let keys = {};
let player, blocks, score, gameOver, spawnTimer, animId;

function resetGame() {
  player = { x: canvas.width / 2 - 22, y: canvas.height - 50, w: 44, h: 24, speed: 6 };
  blocks = [];
  score = 0;
  gameOver = false;
  spawnTimer = 0;
  scoreEl.textContent = "0";
  restartBtn.hidden = true;
  cancelAnimationFrame(animId);
  loop();
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function loop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!gameOver) {
    if (keys["ArrowLeft"] || keys["a"] || keys["A"]) player.x -= player.speed;
    if (keys["ArrowRight"] || keys["d"] || keys["D"]) player.x += player.speed;
    player.x = Math.max(0, Math.min(canvas.width - player.w, player.x));

    spawnTimer++;
    if (spawnTimer % 32 === 0) {
      const w = 36 + Math.random() * 54;
      blocks.push({
        x: Math.random() * (canvas.width - w),
        y: -24,
        w,
        h: 22,
        speed: 3 + Math.min(6, score * 0.08),
      });
    }

    for (let i = blocks.length - 1; i >= 0; i--) {
      const b = blocks[i];
      b.y += b.speed;

      if (rectsOverlap(player, b)) {
        gameOver = true;
        restartBtn.hidden = false;
      }

      if (b.y > canvas.height) {
        blocks.splice(i, 1);
        score++;
        scoreEl.textContent = String(score);
      }
    }
  }

  ctx.fillStyle = "#22c55e";
  ctx.fillRect(player.x, player.y, player.w, player.h);

  ctx.fillStyle = "#f43f5e";
  for (const b of blocks) {
    ctx.fillRect(b.x, b.y, b.w, b.h);
  }

  if (gameOver) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 28px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Game Over", canvas.width / 2, canvas.height / 2 - 10);
    ctx.font = "18px sans-serif";
    ctx.fillText(`النتيجة: ${score}`, canvas.width / 2, canvas.height / 2 + 24);
  }

  if (!gameOver) animId = requestAnimationFrame(loop);
}

window.addEventListener("keydown", (e) => (keys[e.key] = true));
window.addEventListener("keyup", (e) => (keys[e.key] = false));
restartBtn.addEventListener("click", resetGame);

resetGame();
