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
    this.color = "#e09f7d";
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
    ctx.save();
    // Soft drop shadow
    ctx.fillStyle = "rgba(18, 9, 24, 0.55)";
    ctx.fillRect(this.x + 4, this.y + 6, this.size, this.size);

    // Bimetallic body with rose gold & amber trim
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, this.size, this.size);
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2;
    ctx.strokeRect(this.x + 1, this.y + 1, this.size - 2, this.size - 2);
    ctx.restore();
  }
}

/**
 * Renders the stained glass rose windows, geometric patterns,
 * mechanical gears, and lighting/shadows.
 */
class Environment {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;
    this.palette = {
      darkPlum: "#1c0f24",
      deepPlum: "#120918",
      royalAmethyst: "#6a2c91",
      brightAmethyst: "#9b59b6",
      amber: "#f59e0b",
      warmAmber: "#fbbf24",
      roseGold: "#e09f7d",
      copperRose: "#c97b63",
    };
  }

  update(dt) {
    this.time += dt;
  }

  render(ctx) {
    this.renderBackdrop(ctx);
    this.renderGeometricPattern(ctx);
    this.renderRoseWindow(ctx, this.width / 2, this.height / 2, 190, 12, 0.08);
    this.renderRoseWindow(ctx, 130, 110, 75, 8, -0.14);
    this.renderRoseWindow(ctx, this.width - 130, 110, 75, 8, 0.14);
    this.renderMechanicalDecorations(ctx);
    this.renderLightingAndShadows(ctx);
  }

  renderBackdrop(ctx) {
    const grad = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      40,
      this.width / 2,
      this.height / 2,
      this.width * 0.65
    );
    grad.addColorStop(0, "#2b1638");
    grad.addColorStop(0.55, this.palette.darkPlum);
    grad.addColorStop(1, this.palette.deepPlum);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  renderGeometricPattern(ctx) {
    const step = 48;
    ctx.save();
    ctx.strokeStyle = "rgba(224, 159, 125, 0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = 0; x <= this.width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = 0; y <= this.height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    // Subtle diamond lattice
    for (let x = -this.height; x < this.width + this.height; x += step * 2) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x + this.height, this.height);
      ctx.moveTo(x + this.height, 0);
      ctx.lineTo(x, this.height);
    }
    ctx.stroke();
    ctx.restore();
  }

  renderRoseWindow(ctx, cx, cy, radius, petals, rotSpeed) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.time * rotSpeed);

    // Outer stained-glass glow
    const glow = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 1.15);
    glow.addColorStop(0, "rgba(245, 158, 11, 0.16)");
    glow.addColorStop(0.5, "rgba(106, 44, 145, 0.18)");
    glow.addColorStop(1, "rgba(18, 9, 24, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Petals
    for (let i = 0; i < petals; i++) {
      const angle = (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.rotate(angle);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(radius * 0.35, -radius * 0.24, radius * 0.92, 0);
      ctx.quadraticCurveTo(radius * 0.35, radius * 0.24, 0, 0);

      ctx.fillStyle =
        i % 2 === 0
          ? "rgba(106, 44, 145, 0.35)"
          : "rgba(245, 158, 11, 0.22)";
      ctx.fill();

      ctx.strokeStyle = "rgba(224, 159, 125, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Concentric tracery rings
    const rings = [0.35, 0.65, 0.95];
    for (const r of rings) {
      ctx.beginPath();
      ctx.arc(0, 0, radius * r, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(201, 123, 99, 0.5)";
      ctx.lineWidth = r === 0.95 ? 3 : 1.5;
      ctx.stroke();
    }

    // Center amber jewel
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.14, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(251, 191, 36, 0.45)";
    ctx.fill();
    ctx.strokeStyle = this.palette.roseGold;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  renderMechanicalDecorations(ctx) {
    this.renderGear(ctx, 56, this.height - 56, 44, 10, this.time * 0.35, this.palette.copperRose);
    this.renderGear(ctx, 122, this.height - 34, 26, 8, -this.time * 0.58, this.palette.amber);
    this.renderGear(ctx, this.width - 56, this.height - 56, 44, 10, -this.time * 0.35, this.palette.copperRose);
    this.renderGear(ctx, this.width - 122, this.height - 34, 26, 8, this.time * 0.58, this.palette.amber);
  }

  renderGear(ctx, cx, cy, radius, teeth, angle, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = color;
    ctx.fillStyle = "rgba(28, 15, 36, 0.7)";
    ctx.lineWidth = 2;

    const innerR = radius * 0.78;
    const outerR = radius;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.35) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.85) / teeth) * Math.PI * 2;

      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);

      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner hub
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  renderLightingAndShadows(ctx) {
    // Vignette shadow around edges
    const vignette = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      this.height * 0.32,
      this.width / 2,
      this.height / 2,
      this.width * 0.68
    );
    vignette.addColorStop(0, "rgba(18, 9, 24, 0)");
    vignette.addColorStop(1, "rgba(12, 5, 16, 0.72)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle rose-gold inner frame
    ctx.strokeStyle = "rgba(224, 159, 125, 0.25)";
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, this.width - 16, this.height - 16);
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
    this.environment = new Environment(Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);
    this.player = new Player(
      Game.LOGICAL_WIDTH / 2 - 16,
      Game.LOGICAL_HEIGHT / 2 - 16
    );
    this.lastTime = 0;
    this.fps = 0;
    this.state = "menu"; // "menu" | "playing"
    this.animateBackground = true;
    this.showHUD = true;

    // Gameplay HUD state
    this.level = 1;
    this.score = 0;
    this.elapsedTime = 0;
    this.heat = 24;
    this.crystalStability = 100;
    this.objective = "Stabilize the rose core & collect bimetallic shards";

    this.setupCanvas();
    this.setupMenu();
    this.setupHUD();
    window.addEventListener("resize", () => this.setupCanvas());
    window.addEventListener("keydown", (e) => {
      if (e.code === "Escape" && this.state === "playing") {
        this.showMenu();
      }
    });
  }

  setupMenu() {
    const mainMenu = document.getElementById("mainMenu");
    const menuButtons = document.getElementById("menuButtons");
    const instructionsPanel = document.getElementById("instructionsPanel");
    const settingsPanel = document.getElementById("settingsPanel");
    const playBtn = document.getElementById("playBtn");
    const instructionsBtn = document.getElementById("instructionsBtn");
    const settingsBtn = document.getElementById("settingsBtn");
    const animToggle = document.getElementById("animToggle");
    const hudToggle = document.getElementById("hudToggle");

    this.menuOverlay = mainMenu;

    playBtn.addEventListener("click", () => {
      this.state = "playing";
      mainMenu.classList.add("hidden");
      this.updateHUDVisibility();
    });

    instructionsBtn.addEventListener("click", () => {
      menuButtons.classList.add("hidden");
      instructionsPanel.classList.remove("hidden");
    });

    settingsBtn.addEventListener("click", () => {
      menuButtons.classList.add("hidden");
      settingsPanel.classList.remove("hidden");
    });

    document.querySelectorAll("[data-back]").forEach((btn) => {
      btn.addEventListener("click", () => {
        instructionsPanel.classList.add("hidden");
        settingsPanel.classList.add("hidden");
        menuButtons.classList.remove("hidden");
      });
    });

    animToggle.addEventListener("change", (e) => {
      this.animateBackground = e.target.checked;
    });

    hudToggle.addEventListener("change", (e) => {
      this.showHUD = e.target.checked;
      this.updateHUDVisibility();
    });
  }

  setupHUD() {
    this.hud = {
      root: document.getElementById("gameHud"),
      level: document.getElementById("hudLevel"),
      score: document.getElementById("hudScore"),
      timer: document.getElementById("hudTimer"),
      heatText: document.getElementById("hudHeatText"),
      heatBar: document.getElementById("hudHeatBar"),
      stabilityText: document.getElementById("hudStabilityText"),
      stabilityBar: document.getElementById("hudStabilityBar"),
      objective: document.getElementById("hudObjective"),
    };
    this.updateHUD();
  }

  updateHUDVisibility() {
    if (!this.hud) return;
    const visible = this.state === "playing" && this.showHUD;
    this.hud.root.classList.toggle("hidden", !visible);
  }

  updateHUD() {
    if (!this.hud) return;
    const mins = String(Math.floor(this.elapsedTime / 60)).padStart(2, "0");
    const secs = String(Math.floor(this.elapsedTime % 60)).padStart(2, "0");

    this.hud.level.textContent = String(this.level).padStart(2, "0");
    this.hud.score.textContent = String(this.score).padStart(5, "0");
    this.hud.timer.textContent = `${mins}:${secs}`;

    const heatVal = Math.max(0, Math.min(100, Math.round(this.heat)));
    this.hud.heatText.textContent = `${heatVal}%`;
    this.hud.heatBar.style.width = `${heatVal}%`;

    const stabVal = Math.max(0, Math.min(100, Math.round(this.crystalStability)));
    this.hud.stabilityText.textContent = `${stabVal}%`;
    this.hud.stabilityBar.style.width = `${stabVal}%`;

    this.hud.objective.textContent = this.objective;
  }

  showMenu() {
    this.state = "menu";
    this.menuOverlay.classList.remove("hidden");
    this.updateHUDVisibility();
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
    if (this.animateBackground) {
      this.environment.update(dt);
    }
    if (this.state === "playing") {
      this.elapsedTime += dt;
      this.player.update(dt, this.input, {
        width: Game.LOGICAL_WIDTH,
        height: Game.LOGICAL_HEIGHT,
      });
      this.updateHUD();
    }
  }

  render() {
    const { ctx } = this;
    ctx.clearRect(0, 0, Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);

    this.renderEnvironment(ctx);
    if (this.state === "playing") {
      this.player.render(ctx);
      if (this.showHUD) {
        this.renderHUD(ctx);
      }
    }
  }

  renderEnvironment(ctx) {
    this.environment.render(ctx);
  }

  renderHUD(ctx) {
    ctx.fillStyle = "rgba(243, 193, 166, 0.7)";
    ctx.font = "12px monospace";
    ctx.fillText(`FPS: ${this.fps}`, 18, Game.LOGICAL_HEIGHT - 16);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("gameCanvas");
  const game = new Game(canvas);
  game.start();
});
