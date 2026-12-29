"use strict";

/**
 * Tracks keyboard input state.
 */
class InputHandler {
  constructor() {
    this.keys = new Set();

    window.addEventListener("keydown", (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);
    });

    window.addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener("blur", () => {
      this.keys.clear();
    });
  }

  isDown(code) {
    return this.keys.has(code);
  }
}

/**
 * Represents the player-controlled 2D entity.
 */
class Player {
  constructor(x, y, size = 32) {
    this.x = x;
    this.y = y;
    this.size = size;
    this.speed = 260; // pixels per second
    this.color = "#58a6ff";
  }

  update(dt, input, bounds) {
    let dx = 0;
    let dy = 0;

    if (input.isDown("ArrowLeft") || input.isDown("KeyA")) dx -= 1;
    if (input.isDown("ArrowRight") || input.isDown("KeyD")) dx += 1;
    if (input.isDown("ArrowUp") || input.isDown("KeyW")) dy -= 1;
    if (input.isDown("ArrowDown") || input.isDown("KeyS")) dy += 1;

    // Normalize diagonal movement
    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    this.x += dx * this.speed * dt;
    this.y += dy * this.speed * dt;

    // Clamp to canvas bounds
    this.x = Math.max(0, Math.min(bounds.width - this.size, this.x));
    this.y = Math.max(0, Math.min(bounds.height - this.size, this.y));
  }

  render(ctx) {
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.size, this.size);
  }
}

/**
 * Main game controller managing the loop, state, and rendering.
 */
class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.input = new InputHandler();
    this.player = new Player(
      canvas.width / 2 - 16,
      canvas.height / 2 - 16
    );
    this.lastTime = 0;
    this.fps = 0;
  }

  start() {
    this.lastTime = performance.now();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  loop(timestamp) {
    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.1);
    this.lastTime = timestamp;

    if (dt > 0) {
      this.fps = Math.round(1 / dt);
    }

    this.update(dt);
    this.render();

    requestAnimationFrame((ts) => this.loop(ts));
  }

  update(dt) {
    this.player.update(dt, this.input, {
      width: this.canvas.width,
      height: this.canvas.height,
    });
  }

  render() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    this.player.render(ctx);
    this.renderHUD(ctx);
  }

  renderHUD(ctx) {
    ctx.fillStyle = "#8b949e";
    ctx.font = "14px monospace";
    ctx.fillText(`FPS: ${this.fps}`, 14, 24);
    ctx.fillText("Move: WASD / Arrow Keys", 14, 44);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("gameCanvas");
  const game = new Game(canvas);
  game.start();
});
