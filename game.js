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
  static LOGICAL_WIDTH = 960;
  static LOGICAL_HEIGHT = 540;
  static GRID_SIZE = 48;

  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.input = new InputHandler();
    this.player = new Player(
      Game.LOGICAL_WIDTH / 2 - 16,
      Game.LOGICAL_HEIGHT / 2 - 16
    );
    this.lastTime = 0;
    this.fps = 0;

    this.setupCanvas();
    window.addEventListener("resize", () => this.setupCanvas());
  }

  setupCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Game.LOGICAL_WIDTH * dpr;
    this.canvas.height = Game.LOGICAL_HEIGHT * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
      width: Game.LOGICAL_WIDTH,
      height: Game.LOGICAL_HEIGHT,
    });
  }

  render() {
    const { ctx } = this;
    ctx.clearRect(0, 0, Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);

    this.renderEnvironment(ctx);
    this.player.render(ctx);
    this.renderHUD(ctx);
  }

  renderEnvironment(ctx) {
    const w = Game.LOGICAL_WIDTH;
    const h = Game.LOGICAL_HEIGHT;
    const step = Game.GRID_SIZE;

    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = step; x < w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = step; y < h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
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
