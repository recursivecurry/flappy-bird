"use strict";
// ─── Constants ───────────────────────────────────────────────
const CANVAS_W = 400;
const CANVAS_H = 600;
const GRAVITY = 0.45;
const FLAP_FORCE = -7.5;
const PIPE_WIDTH = 60;
const PIPE_GAP = 155;
const PIPE_SPEED = 2.5;
const PIPE_SPAWN_INTERVAL = 100; // frames
const BIRD_SIZE = 28;
const BIRD_X = 80;
const GROUND_H = 60;
// ─── Canvas Setup ────────────────────────────────────────────
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
// ─── Game Variables ──────────────────────────────────────────
let bird;
let pipes;
let score;
let bestScore = parseInt(localStorage.getItem("flappy-best") || "0", 10);
let state;
let frameCount;
let groundOffset;
let flashAlpha;
function resetGame() {
    bird = { y: CANVAS_H / 2 - 40, vy: 0, rotation: 0, flapFrame: 0 };
    pipes = [];
    score = 0;
    frameCount = 0;
    groundOffset = 0;
    flashAlpha = 0;
    state = "menu";
}
resetGame();
// ─── Input ───────────────────────────────────────────────────
function flap() {
    if (state === "menu") {
        state = "playing";
        bird.vy = FLAP_FORCE;
        bird.flapFrame = 8;
    }
    else if (state === "playing") {
        bird.vy = FLAP_FORCE;
        bird.flapFrame = 8;
    }
    else if (state === "dead") {
        resetGame();
    }
}
canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    flap();
});
document.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        flap();
    }
});
// ─── Collision ────────────────────────────────────────────────
function checkCollision() {
    const bx = BIRD_X;
    const by = bird.y;
    const r = BIRD_SIZE / 2 - 2;
    // Ground / ceiling
    if (by + r > CANVAS_H - GROUND_H || by - r < 0)
        return true;
    for (const p of pipes) {
        if (bx + r > p.x && bx - r < p.x + PIPE_WIDTH) {
            if (by - r < p.topH || by + r > p.topH + PIPE_GAP) {
                return true;
            }
        }
    }
    return false;
}
// ─── Drawing Helpers ─────────────────────────────────────────
function drawSky() {
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H - GROUND_H);
    grad.addColorStop(0, "#4ec0ca");
    grad.addColorStop(1, "#bee6f0");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H - GROUND_H);
}
function drawClouds() {
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    const offset = (frameCount * 0.3) % (CANVAS_W + 200);
    for (let i = 0; i < 3; i++) {
        const cx = ((i * 180 + 50 - offset) % (CANVAS_W + 200) + CANVAS_W + 200) % (CANVAS_W + 200) - 100;
        const cy = 60 + i * 55;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 50, 20, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + 30, cy - 8, 35, 18, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - 25, cy + 3, 30, 15, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}
function drawGround() {
    const gy = CANVAS_H - GROUND_H;
    ctx.fillStyle = "#ded895";
    ctx.fillRect(0, gy, CANVAS_W, GROUND_H);
    ctx.fillStyle = "#54b948";
    ctx.fillRect(0, gy, CANVAS_W, 15);
    // Ground pattern
    ctx.strokeStyle = "#4a9e3f";
    ctx.lineWidth = 1;
    for (let x = -groundOffset % 24; x < CANVAS_W; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, gy + 15);
        ctx.lineTo(x + 12, gy + 8);
        ctx.lineTo(x + 24, gy + 15);
        ctx.stroke();
    }
}
function drawPipe(p) {
    const topH = p.topH;
    const bottomY = topH + PIPE_GAP;
    const bottomH = CANVAS_H - GROUND_H - bottomY;
    // Top pipe body
    const tGrad = ctx.createLinearGradient(p.x, 0, p.x + PIPE_WIDTH, 0);
    tGrad.addColorStop(0, "#5a9e2f");
    tGrad.addColorStop(0.3, "#73c83e");
    tGrad.addColorStop(0.7, "#73c83e");
    tGrad.addColorStop(1, "#4a8726");
    ctx.fillStyle = tGrad;
    ctx.fillRect(p.x, 0, PIPE_WIDTH, topH);
    // Top pipe cap
    ctx.fillStyle = tGrad;
    ctx.fillRect(p.x - 5, topH - 28, PIPE_WIDTH + 10, 28);
    ctx.strokeStyle = "#3b6d1e";
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x - 5, topH - 28, PIPE_WIDTH + 10, 28);
    ctx.strokeRect(p.x, 0, PIPE_WIDTH, topH - 28);
    // Bottom pipe body
    ctx.fillStyle = tGrad;
    ctx.fillRect(p.x, bottomY, PIPE_WIDTH, bottomH);
    // Bottom pipe cap
    ctx.fillRect(p.x - 5, bottomY, PIPE_WIDTH + 10, 28);
    ctx.strokeStyle = "#3b6d1e";
    ctx.strokeRect(p.x - 5, bottomY, PIPE_WIDTH + 10, 28);
    ctx.strokeRect(p.x, bottomY + 28, PIPE_WIDTH, bottomH - 28);
}
function drawBird() {
    ctx.save();
    ctx.translate(BIRD_X, bird.y);
    ctx.rotate(bird.rotation);
    // Body
    ctx.fillStyle = "#f7c948";
    ctx.beginPath();
    ctx.ellipse(0, 0, BIRD_SIZE / 2 + 2, BIRD_SIZE / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d4a017";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Wing
    ctx.fillStyle = bird.flapFrame > 0 ? "#f0e68c" : "#e6b800";
    ctx.beginPath();
    const wingY = bird.flapFrame > 0 ? -6 : 2;
    ctx.ellipse(-4, wingY, 10, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c89e00";
    ctx.lineWidth = 1;
    ctx.stroke();
    // Eye (white)
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(8, -6, 7, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 1;
    ctx.stroke();
    // Pupil
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.ellipse(10, -5, 3.5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Beak
    ctx.fillStyle = "#e85d3a";
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(22, 2);
    ctx.lineTo(12, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}
function drawScore() {
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 4;
    ctx.font = "bold 48px 'Arial', sans-serif";
    ctx.textAlign = "center";
    ctx.strokeText(score.toString(), CANVAS_W / 2, 70);
    ctx.fillText(score.toString(), CANVAS_W / 2, 70);
}
function drawMenu() {
    // Title
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 5;
    ctx.font = "bold 52px 'Arial', sans-serif";
    ctx.textAlign = "center";
    ctx.strokeText("Flappy Bird", CANVAS_W / 2, 180);
    ctx.fillText("Flappy Bird", CANVAS_W / 2, 180);
    // Subtitle
    ctx.font = "22px 'Arial', sans-serif";
    ctx.lineWidth = 3;
    ctx.strokeText("Tap or press Space to play", CANVAS_W / 2, 340);
    ctx.fillText("Tap or press Space to play", CANVAS_W / 2, 340);
    if (bestScore > 0) {
        ctx.font = "18px 'Arial', sans-serif";
        ctx.lineWidth = 2;
        ctx.strokeText(`Best: ${bestScore}`, CANVAS_W / 2, 380);
        ctx.fillText(`Best: ${bestScore}`, CANVAS_W / 2, 380);
    }
}
function drawDeadScreen() {
    // Flash
    if (flashAlpha > 0) {
        ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
    // Panel
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 5;
    ctx.font = "bold 44px 'Arial', sans-serif";
    ctx.textAlign = "center";
    ctx.strokeText("Game Over", CANVAS_W / 2, 200);
    ctx.fillText("Game Over", CANVAS_W / 2, 200);
    ctx.font = "28px 'Arial', sans-serif";
    ctx.lineWidth = 3;
    ctx.strokeText(`Score: ${score}`, CANVAS_W / 2, 270);
    ctx.fillText(`Score: ${score}`, CANVAS_W / 2, 270);
    ctx.strokeText(`Best: ${bestScore}`, CANVAS_W / 2, 315);
    ctx.fillText(`Best: ${bestScore}`, CANVAS_W / 2, 315);
    ctx.font = "20px 'Arial', sans-serif";
    ctx.lineWidth = 2;
    ctx.strokeText("Tap or press Space to restart", CANVAS_W / 2, 400);
    ctx.fillText("Tap or press Space to restart", CANVAS_W / 2, 400);
}
// ─── Update ──────────────────────────────────────────────────
function update() {
    frameCount++;
    if (state === "menu") {
        // Bob the bird
        bird.y = CANVAS_H / 2 - 40 + Math.sin(frameCount * 0.06) * 12;
        groundOffset = (groundOffset + PIPE_SPEED) % CANVAS_W;
        return;
    }
    if (state === "dead") {
        if (flashAlpha > 0)
            flashAlpha -= 0.05;
        // Bird falls to ground
        if (bird.y < CANVAS_H - GROUND_H - BIRD_SIZE / 2) {
            bird.vy += GRAVITY;
            bird.y += bird.vy;
            bird.rotation = Math.min(bird.rotation + 0.08, Math.PI / 2);
        }
        return;
    }
    // Playing
    bird.vy += GRAVITY;
    bird.y += bird.vy;
    if (bird.flapFrame > 0)
        bird.flapFrame--;
    // Rotation
    if (bird.vy < 0) {
        bird.rotation = Math.max(-0.5, bird.rotation - 0.12);
    }
    else {
        bird.rotation = Math.min(Math.PI / 2, bird.rotation + 0.04);
    }
    // Scroll ground
    groundOffset = (groundOffset + PIPE_SPEED) % CANVAS_W;
    // Spawn pipes
    if (frameCount % PIPE_SPAWN_INTERVAL === 0) {
        const minTop = 60;
        const maxTop = CANVAS_H - GROUND_H - PIPE_GAP - 60;
        const topH = minTop + Math.random() * (maxTop - minTop);
        pipes.push({ x: CANVAS_W, topH, scored: false });
    }
    // Move pipes & score
    for (const p of pipes) {
        p.x -= PIPE_SPEED;
        if (!p.scored && p.x + PIPE_WIDTH < BIRD_X) {
            p.scored = true;
            score++;
        }
    }
    // Remove off-screen pipes
    pipes = pipes.filter((p) => p.x + PIPE_WIDTH > -10);
    // Check collision
    if (checkCollision()) {
        state = "dead";
        flashAlpha = 1;
        if (score > bestScore) {
            bestScore = score;
            localStorage.setItem("flappy-best", bestScore.toString());
        }
    }
}
// ─── Render ──────────────────────────────────────────────────
function render() {
    drawSky();
    drawClouds();
    for (const p of pipes)
        drawPipe(p);
    drawGround();
    drawBird();
    if (state === "playing" || state === "dead")
        drawScore();
    if (state === "menu")
        drawMenu();
    if (state === "dead")
        drawDeadScreen();
}
// ─── Game Loop ───────────────────────────────────────────────
function gameLoop() {
    update();
    render();
    requestAnimationFrame(gameLoop);
}
gameLoop();
