"use strict";

/**
 * Procedural Web Audio API sound engine for ambient music and SFX.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicPlaying = false;
    this.musicTimer = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  startMusic() {
    this.init();
    if (!this.ctx || this.musicPlaying || this.muted) return;
    this.musicPlaying = true;
    const notes = [220, 261.63, 329.63, 392.0]; // A3, C4, E4, G4
    let step = 0;

    const playPad = () => {
      if (!this.musicPlaying || this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(notes[step % notes.length], now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.035, now + 0.6);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 2.3);
      step += 1;
    };

    playPad();
    this.musicTimer = setInterval(playPad, 2200);
  }

  playTone(freq, duration = 0.15, type = "triangle", volume = 0.08) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playPulse() {
    this.playTone(523.25, 0.12, "sine", 0.06);
  }

  playShardAlign() {
    this.playTone(659.25, 0.18, "triangle", 0.08);
    setTimeout(() => this.playTone(880, 0.25, "sine", 0.08), 70);
  }

  playCircuitNode() {
    this.playTone(440, 0.1, "square", 0.04);
  }

  playLatchSuccess() {
    this.playTone(523.25, 0.2, "triangle", 0.09);
    setTimeout(() => this.playTone(659.25, 0.2, "triangle", 0.09), 90);
    setTimeout(() => this.playTone(783.99, 0.35, "sine", 0.1), 180);
  }

  playLatchFailure() {
    this.playTone(150, 0.25, "sawtooth", 0.07);
  }
}

/**
 * Lightweight particle system for crystal sparkles and circuit bursts.
 */
class ParticleSystem {
  constructor() {
    this.particles = [];
  }

  emit(x, y, count = 12, color = "#fbbf24") {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 40 + Math.random() * 90;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 2.5,
        life: 1,
        color,
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-3 * dt);
      p.vy *= Math.exp(-3 * dt);
      p.life -= 1.4 * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  render(ctx) {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

/**
 * Tracks chamber temperature, exact heat thresholds, activation events,
 * and heat-based visual effects (shimmer & rising embers).
 */
class HeatSystem {
  static THRESHOLDS = {
    COLD: 0,
    OPTIMAL: 30,
    CRITICAL: 70,
    OVERHEAT: 90,
  };

  constructor(initialTemp = 24) {
    this.temperature = initialTemp;
    this.state = this.computeState(initialTemp);
    this.embers = [];
    this.flashTimer = 0;
  }

  computeState(temp) {
    if (temp >= HeatSystem.THRESHOLDS.OVERHEAT) return "OVERHEAT";
    if (temp >= HeatSystem.THRESHOLDS.CRITICAL) return "CRITICAL";
    if (temp >= HeatSystem.THRESHOLDS.OPTIMAL) return "OPTIMAL";
    return "COLD";
  }

  update(dt, input, width, height, onThresholdChange) {
    if (input.isDown("KeyH")) {
      this.temperature = Math.min(100, this.temperature + 35 * dt);
    } else if (input.isDown("KeyC")) {
      this.temperature = Math.max(0, this.temperature - 35 * dt);
    } else {
      // Gentle ambient drift toward 24°
      this.temperature += (24 - this.temperature) * 0.15 * dt;
    }

    const nextState = this.computeState(this.temperature);
    if (nextState !== this.state) {
      const prev = this.state;
      this.state = nextState;
      this.flashTimer = 0.45;
      if (onThresholdChange) onThresholdChange(prev, nextState);
    }

    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - dt);
    }

    // Spawn rising embers when CRITICAL or OVERHEAT
    if (this.state === "CRITICAL" || this.state === "OVERHEAT") {
      const spawnRate = this.state === "OVERHEAT" ? 0.35 : 0.14;
      if (Math.random() < spawnRate) {
        this.embers.push({
          x: Math.random() * width,
          y: height + 6,
          vy: -(40 + Math.random() * 70),
          vx: (Math.random() - 0.5) * 24,
          size: 1.5 + Math.random() * 2.5,
          life: 1,
        });
      }
    }

    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.life -= 0.45 * dt;
      if (e.life <= 0 || e.y < -10) {
        this.embers.splice(i, 1);
      }
    }
  }

  render(ctx, width, height) {
    // Heat-based screen tint
    if (this.state === "OVERHEAT") {
      ctx.fillStyle = "rgba(239, 68, 68, 0.12)";
      ctx.fillRect(0, 0, width, height);
    } else if (this.state === "CRITICAL") {
      ctx.fillStyle = "rgba(245, 158, 11, 0.08)";
      ctx.fillRect(0, 0, width, height);
    } else if (this.state === "COLD") {
      ctx.fillStyle = "rgba(106, 44, 145, 0.06)";
      ctx.fillRect(0, 0, width, height);
    }

    // Threshold activation flash
    if (this.flashTimer > 0) {
      ctx.strokeStyle =
        this.state === "OVERHEAT"
          ? `rgba(239, 68, 68, ${this.flashTimer})`
          : `rgba(251, 191, 36, ${this.flashTimer})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, width - 20, height - 20);
    }

    // Rising embers
    for (const e of this.embers) {
      ctx.fillStyle = `rgba(251, 191, 36, ${e.life * 0.85})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
/**
 * Organizes and loads image/sprite assets with loading state tracking
 * and graceful fallback handling for missing assets.
 */
class AssetManager {
  constructor() {
    this.assets = new Map();
    this.errors = new Map();
    this.state = "idle"; // "idle" | "loading" | "ready" | "error"
    this.loadedCount = 0;
    this.totalCount = 0;
  }

  get progress() {
    return this.totalCount === 0 ? 1 : this.loadedCount / this.totalCount;
  }

  async loadManifest(manifest = {}) {
    const entries = Object.entries(manifest);
    this.totalCount = entries.length;
    this.loadedCount = 0;

    if (this.totalCount === 0) {
      this.state = "ready";
      return;
    }

    this.state = "loading";

    await Promise.all(
      entries.map(([key, config]) => this.loadImage(key, config))
    );

    this.state = this.errors.size > 0 ? "error" : "ready";
  }

  loadImage(key, config) {
    const src = typeof config === "string" ? config : config.src;
    const meta = typeof config === "object" ? config : {};

    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        this.assets.set(key, { img, ...meta });
        this.loadedCount += 1;
        resolve();
      };
      img.onerror = () => {
        const msg = `Missing or failed asset: "${key}" (${src})`;
        console.warn(msg);
        this.errors.set(key, msg);
        this.loadedCount += 1;
        resolve();
      };
      img.src = src;
    });
  }

  has(key) {
    return this.assets.has(key);
  }

  get(key) {
    return this.assets.get(key) || null;
  }

  drawSprite(ctx, key, x, y, w, h, frameIndex = 0) {
    const entry = this.get(key);
    if (!entry) return false;

    const { img, frameWidth, frameHeight } = entry;
    if (frameWidth && frameHeight) {
      const cols = Math.max(1, Math.floor(img.width / frameWidth));
      const sx = (frameIndex % cols) * frameWidth;
      const sy = Math.floor(frameIndex / cols) * frameHeight;
      ctx.drawImage(img, sx, sy, frameWidth, frameHeight, x, y, w, h);
    } else {
      ctx.drawImage(img, x, y, w, h);
    }
    return true;
  }
}

/**
 * Tracks keyboard and mouse input state.
 */
class InputHandler {
  constructor(canvas, logicalWidth, logicalHeight) {
    this.canvas = canvas;
    this.logicalWidth = logicalWidth;
    this.logicalHeight = logicalHeight;
    this.keys = new Set();
    this.mouse = {
      x: logicalWidth / 2,
      y: logicalHeight / 2,
      moved: false,
      clicked: false,
      wheelDelta: 0,
    };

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
      this.mouse.clicked = false;
    });

    canvas.addEventListener("mousemove", (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - rect.left) / rect.width) * this.logicalWidth;
      this.mouse.y = ((e.clientY - rect.top) / rect.height) * this.logicalHeight;
      this.mouse.moved = true;
    });

    canvas.addEventListener("mousedown", (e) => {
      if (e.button === 0) {
        this.mouse.clicked = true;
      }
    });

    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      this.mouse.wheelDelta += Math.sign(e.deltaY);
    }, { passive: false });
  }

  isDown(code) {
    return this.keys.has(code);
  }

  consumeClick() {
    const clicked = this.mouse.clicked;
    this.mouse.clicked = false;
    return clicked;
  }

  consumeWheel() {
    const delta = this.mouse.wheelDelta;
    this.mouse.wheelDelta = 0;
    return delta;
  }
}

/**
 * Represents the player-controlled 2D bimetallic shard.
 */
class Player {
  constructor(x, y, size = 32) {
    this.x = x;
    this.y = y;
    this.size = size;
    this.vx = 0;
    this.vy = 0;
    this.accel = 1800;
    this.maxSpeed = 280;
    this.friction = 10;
    this.angle = 0;
    this.rotSpeed = 3.2; // radians per second
    this.color = "#e09f7d";
    this.pulseTimer = 0;
  }

  update(dt, input, bounds) {
    let ax = 0;
    let ay = 0;

    if (input.isDown("ArrowLeft") || input.isDown("KeyA")) ax -= 1;
    if (input.isDown("ArrowRight") || input.isDown("KeyD")) ax += 1;
    if (input.isDown("ArrowUp") || input.isDown("KeyW")) ay -= 1;
    if (input.isDown("ArrowDown") || input.isDown("KeyS")) ay += 1;

    if (ax !== 0 && ay !== 0) {
      const inv = 1 / Math.SQRT2;
      ax *= inv;
      ay *= inv;
    }

    // Smooth acceleration & damping
    this.vx += ax * this.accel * dt;
    this.vy += ay * this.accel * dt;

    const damping = Math.exp(-this.friction * dt);
    if (ax === 0) this.vx *= damping;
    if (ay === 0) this.vy *= damping;

    const speed = Math.hypot(this.vx, this.vy);
    if (speed > this.maxSpeed) {
      this.vx = (this.vx / speed) * this.maxSpeed;
      this.vy = (this.vy / speed) * this.maxSpeed;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Clamp to canvas bounds
    const half = this.size / 2;
    this.x = Math.max(half + 12, Math.min(bounds.width - half - 12, this.x));
    this.y = Math.max(half + 12, Math.min(bounds.height - half - 12, this.y));

    // Shard rotation: keyboard Q/E + mouse wheel + mouse aim
    if (input.isDown("KeyQ")) this.angle -= this.rotSpeed * dt;
    if (input.isDown("KeyE")) this.angle += this.rotSpeed * dt;

    const wheel = input.consumeWheel();
    if (wheel !== 0) {
      this.angle += wheel * 0.25;
    } else if (input.mouse.moved && !input.isDown("KeyQ") && !input.isDown("KeyE")) {
      this.angle = Math.atan2(input.mouse.y - this.y, input.mouse.x - this.x);
    }

    if (this.pulseTimer > 0) {
      this.pulseTimer = Math.max(0, this.pulseTimer - dt);
    }
  }

  triggerPulse() {
    this.pulseTimer = 0.35;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Interaction pulse ring
    if (this.pulseTimer > 0) {
      const progress = 1 - this.pulseTimer / 0.35;
      const radius = this.size * (0.8 + progress * 1.6);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(251, 191, 36, ${1 - progress})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.rotate(this.angle);

    // Soft drop shadow
    ctx.fillStyle = "rgba(18, 9, 24, 0.55)";
    ctx.beginPath();
    ctx.moveTo(this.size * 0.65 + 3, 4);
    ctx.lineTo(-this.size * 0.45 + 3, -this.size * 0.42 + 4);
    ctx.lineTo(-this.size * 0.25 + 3, 4);
    ctx.lineTo(-this.size * 0.45 + 3, this.size * 0.42 + 4);
    ctx.closePath();
    ctx.fill();

    // Bimetallic diamond shard body
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.moveTo(this.size * 0.65, 0);
    ctx.lineTo(-this.size * 0.45, -this.size * 0.42);
    ctx.lineTo(-this.size * 0.25, 0);
    ctx.lineTo(-this.size * 0.45, this.size * 0.42);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Geometric shard with rotational symmetry axes and alignment detection.
 */
class SymmetryShard {
  constructor(x, y, symmetryAxes = 4, targetAngle = 0) {
    this.x = x;
    this.y = y;
    this.radius = 26;
    this.symmetryAxes = symmetryAxes;
    this.targetAngle = targetAngle;
    // Start offset from target so player must align it
    const step = (Math.PI * 2) / (symmetryAxes * 2);
    this.angle = targetAngle + step * (1 + Math.floor(Math.random() * 2));
    this.aligned = false;
    this.flashTimer = 0;
  }

  getAlignmentError() {
    const period = (Math.PI * 2) / this.symmetryAxes;
    let diff = ((this.angle - this.targetAngle) % period + period) % period;
    if (diff > period / 2) diff -= period;
    return Math.abs(diff);
  }

  rotateStep(dir = 1) {
    if (this.aligned) return false;
    const step = (Math.PI * 2) / (this.symmetryAxes * 4);
    this.angle += step * dir;
    this.flashTimer = 0.2;

    if (this.getAlignmentError() < 0.16) {
      this.angle = this.targetAngle;
      this.aligned = true;
      this.flashTimer = 0.5;
      return true; // newly aligned
    }
    return false;
  }

  update(dt) {
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - dt);
    }
  }

  render(ctx, isHighlighted) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Target symmetry axis guide
    ctx.save();
    ctx.rotate(this.targetAngle);
    ctx.strokeStyle = this.aligned
      ? "rgba(251, 191, 36, 0.35)"
      : "rgba(224, 159, 125, 0.22)";
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    for (let i = 0; i < this.symmetryAxes; i++) {
      const a = (i / this.symmetryAxes) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (this.radius + 14), Math.sin(a) * (this.radius + 14));
      ctx.stroke();
    }
    ctx.restore();

    // Highlight ring when player is in interaction range
    if (isHighlighted && !this.aligned) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(251, 191, 36, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Alignment flash burst
    if (this.flashTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + (1 - this.flashTimer) * 18, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(251, 191, 36, ${this.flashTimer})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Geometric polygon with `symmetryAxes` vertices
    ctx.rotate(this.angle);
    ctx.beginPath();
    for (let i = 0; i < this.symmetryAxes; i++) {
      const a = (i / this.symmetryAxes) * Math.PI * 2;
      const r = this.radius;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();

    ctx.fillStyle = this.aligned
      ? "rgba(245, 158, 11, 0.38)"
      : "rgba(106, 44, 145, 0.45)";
    ctx.fill();

    ctx.strokeStyle = this.aligned ? "#fbbf24" : "#e09f7d";
    ctx.lineWidth = this.aligned ? 2.5 : 1.75;
    ctx.stroke();

    // Inner symmetry core
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = this.aligned ? "#fbbf24" : "#9b59b6";
    ctx.fill();

    ctx.restore();
  }
}

/**
 * Simulates a bimetallic strip that bends with temperature using spring-damper
 * physics, driving a connected mechanical linkage and pivot gear.
 */
class BimetallicMechanism {
  constructor(x, y, length = 110) {
    this.anchorX = x;
    this.anchorY = y;
    this.length = length;
    this.segments = 14;
    this.bend = 0; // current curvature
    this.bendVelocity = 0;
    this.stiffness = 38;
    this.damping = 5.5;
    this.tipX = x + length;
    this.tipY = y;
    this.gearAngle = 0;
  }

  update(dt, temperature) {
    // Map temperature (0..100) to target curvature (-0.45..0.95 rad)
    const normalized = (temperature - 25) / 75;
    const targetBend = normalized * 0.85;

    // Spring-damper physics for realistic mechanical flex
    const force = (targetBend - this.bend) * this.stiffness;
    this.bendVelocity += (force - this.bendVelocity * this.damping) * dt;
    this.bend += this.bendVelocity * dt;

    // Drive connected gear proportionally to tip deflection
    this.gearAngle = this.bend * 2.4;
  }

  render(ctx) {
    const segLen = this.length / this.segments;
    const points = [{ x: this.anchorX, y: this.anchorY }];
    let cx = this.anchorX;
    let cy = this.anchorY;
    let angle = -Math.PI / 2; // pointing upward from anchor

    for (let i = 1; i <= this.segments; i++) {
      angle += (this.bend / this.segments) * 1.4;
      cx += Math.cos(angle) * segLen;
      cy += Math.sin(angle) * segLen;
      points.push({ x: cx, y: cy });
    }

    this.tipX = cx;
    this.tipY = cy;

    ctx.save();

    // Connected mechanical linkage rod from tip to pivot gear
    const gearX = this.anchorX + 95;
    const gearY = this.anchorY - 65;
    const crankX = gearX + Math.cos(this.gearAngle) * 20;
    const crankY = gearY + Math.sin(this.gearAngle) * 20;

    ctx.strokeStyle = "rgba(224, 159, 125, 0.65)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.tipX, this.tipY);
    ctx.lineTo(crankX, crankY);
    ctx.stroke();

    // Connected pivot gear
    this.renderPivotGear(ctx, gearX, gearY, 24, 8, this.gearAngle);

    // Outer high-expansion layer (Rose Gold)
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#e09f7d";
    ctx.lineWidth = 9;
    ctx.beginPath();
    points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Inner low-expansion layer (Amethyst Steel)
    ctx.strokeStyle = "#6a2c91";
    ctx.lineWidth = 4;
    ctx.beginPath();
    points.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x + 2, p.y) : ctx.lineTo(p.x + 2, p.y)));
    ctx.stroke();

    // Anchor mount & tip rivet
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(this.anchorX, this.anchorY, 6, 0, Math.PI * 2);
    ctx.arc(this.tipX, this.tipY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  renderPivotGear(ctx, cx, cy, radius, teeth, angle) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.strokeStyle = "#fbbf24";
    ctx.fillStyle = "rgba(28, 15, 36, 0.85)";
    ctx.lineWidth = 2;

    const innerR = radius * 0.75;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.4) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.6) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.9) / teeth) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
      ctx.lineTo(Math.cos(a2) * radius, Math.sin(a2) * radius);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#e09f7d";
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Manages circuit connection points, paths, valid connection detection,
 * latch activation, and success/failure animations.
 */
class CircuitLatchSystem {
  constructor(width, height) {
    this.latchX = width / 2;
    this.latchY = height - 68;
    this.nodes = [
      { x: 180, y: height - 90, connected: false },
      { x: width - 180, y: height - 90, connected: false },
    ];
    this.latched = false;
    this.animState = "idle"; // "idle" | "success" | "failure"
    this.animTimer = 0;
  }

  getNearestNode(px, py, maxDist = 56) {
    let nearest = null;
    let best = maxDist;
    for (const node of this.nodes) {
      if (node.connected) continue;
      const d = Math.hypot(node.x - px, node.y - py);
      if (d < best) {
        best = d;
        nearest = node;
      }
    }
    return nearest;
  }

  tryInteract(px, py, heatState) {
    if (this.latched) return null;

    const node = this.getNearestNode(px, py);
    if (node) {
      node.connected = true;
      return { type: "node" };
    }

    // Check if player is near the central latch
    const distToLatch = Math.hypot(this.latchX - px, this.latchY - py);
    if (distToLatch < 64) {
      const allConnected = this.nodes.every((n) => n.connected);
      const validTemp = heatState !== "OVERHEAT";
      if (allConnected && validTemp) {
        this.latched = true;
        this.animState = "success";
        this.animTimer = 0.9;
        return { type: "latch_success" };
      } else {
        this.animState = "failure";
        this.animTimer = 0.6;
        return { type: "latch_failure" };
      }
    }
    return null;
  }

  update(dt) {
    if (this.animTimer > 0) {
      this.animTimer = Math.max(0, this.animTimer - dt);
      if (this.animTimer === 0 && this.animState === "failure") {
        this.animState = "idle";
      }
    }
  }

  render(ctx, px, py) {
    ctx.save();

    // Draw circuit paths from each node to the central latch
    for (const node of this.nodes) {
      ctx.beginPath();
      ctx.moveTo(node.x, node.y);
      ctx.lineTo((node.x + this.latchX) / 2, this.latchY);
      ctx.lineTo(this.latchX, this.latchY);

      if (this.animState === "failure" && this.animTimer > 0) {
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 + this.animTimer * 0.6})`;
        ctx.lineWidth = 3;
      } else if (node.connected) {
        ctx.strokeStyle = this.latched ? "#fbbf24" : "rgba(251, 191, 36, 0.75)";
        ctx.lineWidth = this.latched ? 3.5 : 2.5;
      } else {
        ctx.strokeStyle = "rgba(201, 123, 99, 0.35)";
        ctx.lineWidth = 2;
      }
      ctx.stroke();

      // Connection point terminal
      const near = !node.connected && Math.hypot(node.x - px, node.y - py) < 56;
      ctx.beginPath();
      ctx.arc(node.x, node.y, 12, 0, Math.PI * 2);
      ctx.fillStyle = node.connected ? "rgba(245, 158, 11, 0.45)" : "rgba(43, 22, 56, 0.85)";
      ctx.fill();
      ctx.strokeStyle = node.connected ? "#fbbf24" : near ? "#fbbf24" : "#e09f7d";
      ctx.lineWidth = near ? 2.5 : 1.75;
      ctx.stroke();
    }

    // Central Latch Core
    const nearLatch = !this.latched && Math.hypot(this.latchX - px, this.latchY - py) < 64;
    const shakeX =
      this.animState === "failure" && this.animTimer > 0
        ? Math.sin(this.animTimer * 50) * 4
        : 0;

    ctx.translate(this.latchX + shakeX, this.latchY);

    if (this.animState === "success" && this.animTimer > 0) {
      const progress = 1 - this.animTimer / 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, 18 + progress * 42, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(251, 191, 36, ${1 - progress})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fillStyle = this.latched
      ? "rgba(251, 191, 36, 0.5)"
      : this.animState === "failure"
      ? "rgba(239, 68, 68, 0.45)"
      : "rgba(106, 44, 145, 0.65)";
    ctx.fill();
    ctx.strokeStyle = this.latched ? "#fbbf24" : nearLatch ? "#fbbf24" : "#e09f7d";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Crystal payload with gravity, movement/impact detection,
 * stability tracking, and player-activated damage prevention.
 */
class CrystalPayload {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = 20;
    this.gravity = 140; // pixels/s^2
    this.pedestalY = y + 48;
    this.shieldTimer = 0;
    this.damageFlash = 0;
  }

  activateShield() {
    this.shieldTimer = 1.6;
    this.vy = Math.min(this.vy, -45); // gentle upward cushion
  }

  update(dt, bounds, isCircuitLatched, onDamage) {
    if (this.shieldTimer > 0) {
      this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    }
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt);
    }

    // Apply gravity (reduced when shielded or circuit latched)
    const gravScale = this.shieldTimer > 0 || isCircuitLatched ? 0.25 : 1;
    this.vy += this.gravity * gravScale * dt;

    // Air damping when shielded
    if (this.shieldTimer > 0) {
      this.vx *= Math.exp(-4 * dt);
      this.vy *= Math.exp(-3 * dt);
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Pedestal / floor collision & impact detection
    const floorY = Math.min(this.pedestalY, bounds.height - this.radius - 20);
    if (this.y >= floorY) {
      const impactSpeed = Math.abs(this.vy);
      this.y = floorY;
      this.vy = 0;

      // Damage prevention: no damage if shielded or impact is gentle
      if (impactSpeed > 135 && this.shieldTimer <= 0 && !isCircuitLatched) {
        this.damageFlash = 0.4;
        if (onDamage) onDamage(Math.round((impactSpeed - 135) * 0.12));
      }
    }
  }

  render(ctx, px, py) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Damage prevention stasis shield
    if (this.shieldTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 10, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(155, 89, 182, 0.2)";
      ctx.fill();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.8)";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (Math.hypot(this.x - px, this.y - py) < 70) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(224, 159, 125, 0.55)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Crystal octahedron body
    ctx.beginPath();
    ctx.moveTo(0, -this.radius);
    ctx.lineTo(this.radius * 0.72, 0);
    ctx.lineTo(0, this.radius);
    ctx.lineTo(-this.radius * 0.72, 0);
    ctx.closePath();

    ctx.fillStyle =
      this.damageFlash > 0
        ? "rgba(239, 68, 68, 0.65)"
        : "rgba(155, 89, 182, 0.65)";
    ctx.fill();
    ctx.strokeStyle = this.damageFlash > 0 ? "#ef4444" : "#f3c1a6";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Rotating balance beam with torque/weight calculation, angle detection,
 * crystal balancing feedback, and smooth mechanical animations.
 */
class TiltingBeam {
  constructor(x, y, width = 260) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.angle = 0.14; // slight initial tilt
    this.angularVelocity = 0;
    this.maxAngle = 0.42;
    this.isBalanced = false;
  }

  update(dt, playerX, playerY) {
    const halfW = this.width / 2;
    let torque = 0;

    // Player weight contribution when near the beam
    const dx = playerX - this.x;
    const dy = Math.abs(playerY - this.y);
    if (Math.abs(dx) <= halfW + 16 && dy < 48) {
      torque += (dx / halfW) * 1.6;
    }

    // Subtle restoring spring toward level + angular damping
    const restoring = -this.angle * 1.8;
    this.angularVelocity += (torque + restoring) * dt;
    this.angularVelocity *= Math.exp(-3.2 * dt);
    this.angle += this.angularVelocity * dt;

    // Clamp to mechanical stops
    if (this.angle > this.maxAngle) {
      this.angle = this.maxAngle;
      this.angularVelocity = 0;
    } else if (this.angle < -this.maxAngle) {
      this.angle = -this.maxAngle;
      this.angularVelocity = 0;
    }

    this.isBalanced = Math.abs(this.angle) < 0.06;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Fulcrum base
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-16, 28);
    ctx.lineTo(16, 28);
    ctx.closePath();
    ctx.fillStyle = "rgba(43, 22, 56, 0.9)";
    ctx.fill();
    ctx.strokeStyle = "#c97b63";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Rotating beam
    ctx.save();
    ctx.rotate(this.angle);

    const halfW = this.width / 2;
    ctx.fillStyle = this.isBalanced
      ? "rgba(245, 158, 11, 0.35)"
      : "rgba(106, 44, 145, 0.45)";
    ctx.strokeStyle = this.isBalanced ? "#fbbf24" : "#e09f7d";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-halfW, -6, this.width, 12, 6);
    ctx.fill();
    ctx.stroke();

    // End-cap weight pans
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * (halfW - 10), 0, 7, 0, Math.PI * 2);
      ctx.fillStyle = this.isBalanced ? "#fbbf24" : "#c97b63";
      ctx.fill();
    }

    ctx.restore();

    // Center pivot jewel
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fillStyle = this.isBalanced ? "#fbbf24" : "#9b59b6";
    ctx.fill();
    ctx.strokeStyle = "#f3c1a6";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Handles collision detection and responses between player, shards,
 * crystal payload, tilting beam, obstacles, and chamber boundaries.
 */
class CollisionSystem {
  static resolveCircleCircle(a, rA, b, rB, pushB = false) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    const minDist = rA + rB;
    if (dist === 0 || dist >= minDist) return false;

    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = minDist - dist;

    if (pushB) {
      a.x -= nx * overlap * 0.5;
      a.y -= ny * overlap * 0.5;
      b.x += nx * overlap * 0.5;
      b.y += ny * overlap * 0.5;
      if (typeof b.vx === "number" && typeof b.vy === "number") {
        b.vx += nx * 45;
        b.vy += ny * 45;
      }
    } else {
      a.x -= nx * overlap;
      a.y -= ny * overlap;
    }
    return true;
  }

  static resolveCircleRotatedBeam(entity, radius, beam) {
    const cos = Math.cos(-beam.angle);
    const sin = Math.sin(-beam.angle);
    const dx = entity.x - beam.x;
    const dy = entity.y - beam.y;

    // Transform into beam-local space
    const localX = dx * cos - dy * sin;
    const localY = dx * sin + dy * cos;

    const halfW = beam.width / 2;
    const halfH = 6;
    const closestX = Math.max(-halfW, Math.min(halfW, localX));
    const closestY = Math.max(-halfH, Math.min(halfH, localY));

    const distX = localX - closestX;
    const distY = localY - closestY;
    const distSq = distX * distX + distY * distY;

    if (distSq >= radius * radius || distSq === 0) return false;

    const dist = Math.sqrt(distSq);
    const overlap = radius - dist;
    const lnx = distX / dist;
    const lny = distY / dist;

    // Transform normal back to world space
    const wCos = Math.cos(beam.angle);
    const wSin = Math.sin(beam.angle);
    const nx = lnx * wCos - lny * wSin;
    const ny = lnx * wSin + lny * wCos;

    entity.x += nx * overlap;
    entity.y += ny * overlap;

    if (typeof entity.vy === "number" && ny < -0.5 && entity.vy > 0) {
      entity.vy *= -0.25;
    }
    return true;
  }

  static clampBounds(entity, radius, width, height, margin = 12) {
    entity.x = Math.max(margin + radius, Math.min(width - margin - radius, entity.x));
    entity.y = Math.max(margin + radius, Math.min(height - margin - radius, entity.y));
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
    this.input = new InputHandler(canvas, Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);
    this.assets = new AssetManager();
    this.sound = new SoundEngine();
    this.particles = new ParticleSystem();
    this.environment = new Environment(Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);
    this.bimetallic = new BimetallicMechanism(84, Game.LOGICAL_HEIGHT - 120);
    this.circuit = new CircuitLatchSystem(Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);
    this.crystal = new CrystalPayload(Game.LOGICAL_WIDTH / 2, 135);
    this.beam = new TiltingBeam(Game.LOGICAL_WIDTH / 2, 340);
    this.obstacles = [
      { x: 160, y: Game.LOGICAL_HEIGHT / 2, radius: 18 },
      { x: Game.LOGICAL_WIDTH - 160, y: Game.LOGICAL_HEIGHT / 2, radius: 18 },
    ];
    this.player = new Player(
      Game.LOGICAL_WIDTH / 2,
      Game.LOGICAL_HEIGHT / 2
    );
    this.interactLatch = false;
    this.shards = [];
    this.spawnShards();
    this.lastTime = 0;
    this.fps = 0;
    this.state = "menu"; // "menu" | "playing"
    this.animateBackground = true;
    this.showHUD = true;

    // Gameplay HUD state
    this.level = 1;
    this.levelName = "Tutorial Vault";
    this.score = 0;
    this.elapsedTime = 0;
    this.heatSystem = new HeatSystem(24);
    this.crystalStability = 100;
    this.tutorialStep = 0;
    this.vaultComplete = false;
    this.levelTransitionTimer = 0;
    this.objective = "Step 1/4: Align all symmetry shards (Space / Click)";

    this.setupCanvas();
    this.loadProgression();
    this.setupMenu();
    this.setupStateOverlays();
    this.setupHUD();
    window.addEventListener("resize", () => this.setupCanvas());
    window.addEventListener("keydown", (e) => {
      if (e.code === "Escape" || e.code === "KeyP") {
        if (this.state === "playing") {
          this.setState("paused");
        } else if (this.state === "paused") {
          this.setState("playing");
        }
      }
    });
  }

  setupMenu() {
    const mainMenu = document.getElementById("mainMenu");
    const menuButtons = document.getElementById("menuButtons");
    const instructionsPanel = document.getElementById("instructionsPanel");
    const settingsPanel = document.getElementById("settingsPanel");
    const levelsPanel = document.getElementById("levelsPanel");
    const playBtn = document.getElementById("playBtn");
    const levelsBtn = document.getElementById("levelsBtn");
    const instructionsBtn = document.getElementById("instructionsBtn");
    const settingsBtn = document.getElementById("settingsBtn");
    const animToggle = document.getElementById("animToggle");
    const hudToggle = document.getElementById("hudToggle");

    this.menuOverlay = mainMenu;

    playBtn.addEventListener("click", () => {
      this.loadLevel(this.progression.unlockedLevel);
      this.setState("playing");
      this.sound.startMusic();
    });

    levelsBtn.addEventListener("click", () => {
      this.renderLevelList();
      menuButtons.classList.add("hidden");
      levelsPanel.classList.remove("hidden");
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
        levelsPanel.classList.add("hidden");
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

    const heatVal = Math.max(0, Math.min(100, Math.round(this.heatSystem.temperature)));
    this.hud.heatText.textContent = `${heatVal}% (${this.heatSystem.state})`;
    this.hud.heatBar.style.width = `${heatVal}%`;

    const stabVal = Math.max(0, Math.min(100, Math.round(this.crystalStability)));
    this.hud.stabilityText.textContent = `${stabVal}%`;
    this.hud.stabilityBar.style.width = `${stabVal}%`;

    this.hud.objective.textContent = this.objective;
  }

  setupStateOverlays() {
    this.overlays = {
      menu: document.getElementById("mainMenu"),
      paused: document.getElementById("pauseOverlay"),
      victory: document.getElementById("victoryOverlay"),
      gameover: document.getElementById("gameOverOverlay"),
    };
    this.victoryStats = document.getElementById("victoryStats");
    this.gameOverStats = document.getElementById("gameOverStats");
    this.nextLevelBtn = document.getElementById("nextLevelBtn");

    document.getElementById("resumeBtn").addEventListener("click", () => this.setState("playing"));
    document.getElementById("pauseRestartBtn").addEventListener("click", () => {
      this.loadLevel(this.level);
      this.setState("playing");
    });
    document.getElementById("pauseMenuBtn").addEventListener("click", () => this.setState("menu"));

    this.nextLevelBtn.addEventListener("click", () => {
      this.loadLevel(this.level + 1);
      this.setState("playing");
    });
    document.getElementById("victoryRestartBtn").addEventListener("click", () => {
      this.loadLevel(this.level);
      this.setState("playing");
    });
    document.getElementById("victoryMenuBtn").addEventListener("click", () => this.setState("menu"));

    document.getElementById("gameOverRestartBtn").addEventListener("click", () => {
      this.loadLevel(this.level);
      this.setState("playing");
    });
    document.getElementById("gameOverMenuBtn").addEventListener("click", () => this.setState("menu"));
  }

  setState(nextState) {
    this.state = nextState;
    if (this.overlays) {
      Object.entries(this.overlays).forEach(([key, el]) => {
        if (el) el.classList.toggle("hidden", key !== nextState);
      });
    }
    if (nextState === "victory" && this.victoryStats) {
      this.markLevelComplete(this.level, this.score);
      const titleEl = this.overlays.victory.querySelector(".menu-title");
      if (this.level === 5) {
        if (titleEl) titleEl.textContent = "Grand Victory!";
        this.victoryStats.textContent = `All 5 Vaults Mastered — Final Score: ${this.score}`;
      } else {
        if (titleEl) titleEl.textContent = "Victory!";
        this.victoryStats.textContent = `Level ${this.level} Cleared — Score: ${this.score}`;
      }
      if (this.nextLevelBtn) {
        this.nextLevelBtn.classList.toggle("hidden", this.level >= 5);
      }
    }
    if (nextState === "gameover" && this.gameOverStats) {
      this.gameOverStats.textContent = `Final Score: ${this.score}`;
    }
    this.updateHUDVisibility();
  }

  loadProgression() {
    const defaults = { unlockedLevel: 1, completed: [], bestScores: {} };
    try {
      const saved = localStorage.getItem("kaleido_bimetallic_progress");
      this.progression = saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
    } catch {
      this.progression = defaults;
    }
  }

  saveProgression() {
    try {
      localStorage.setItem("kaleido_bimetallic_progress", JSON.stringify(this.progression));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }

  markLevelComplete(levelNum, score) {
    if (!this.progression.completed.includes(levelNum)) {
      this.progression.completed.push(levelNum);
    }
    if (levelNum >= this.progression.unlockedLevel && levelNum < 5) {
      this.progression.unlockedLevel = levelNum + 1;
    }
    const prevBest = this.progression.bestScores[levelNum] || 0;
    if (score > prevBest) {
      this.progression.bestScores[levelNum] = score;
    }
    this.saveProgression();
  }

  renderLevelList() {
    const container = document.getElementById("levelList");
    if (!container) return;
    const names = [
      "1. Tutorial Vault",
      "2. Dual Target Vault",
      "3. Fractured Symmetry",
      "4. Bimetallic Labyrinth",
      "5. Kaleido Master Vault",
    ];
    container.innerHTML = "";
    names.forEach((name, idx) => {
      const lvl = idx + 1;
      const unlocked = lvl <= this.progression.unlockedLevel;
      const cleared = this.progression.completed.includes(lvl);
      const best = this.progression.bestScores[lvl];

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "level-item";
      btn.disabled = !unlocked;
      btn.innerHTML = `<span>${name}</span><span class="level-status">${
        cleared ? `✓ Cleared (${best || 0})` : unlocked ? "Unlocked" : "Locked"
      }</span>`;
      btn.addEventListener("click", () => {
        this.loadLevel(lvl);
        this.setState("playing");
        this.sound.startMusic();
      });
      container.appendChild(btn);
    });
  }

  showMenu() {
    this.setState("menu");
  }

  setupCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Game.LOGICAL_WIDTH * dpr;
    this.canvas.height = Game.LOGICAL_HEIGHT * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  async start() {
    await this.assets.loadManifest({
      // Register optional external sprites/images here, e.g.:
      // playerShard: { src: "assets/sprites/shard.png", frameWidth: 32, frameHeight: 32 }
    });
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

  spawnShards() {
    const cx = Game.LOGICAL_WIDTH / 2;
    const cy = Game.LOGICAL_HEIGHT / 2;
    const configs = [
      { x: cx - 220, y: cy - 110, axes: 4, target: 0 },
      { x: cx + 220, y: cy - 110, axes: 4, target: Math.PI / 4 },
      { x: cx - 220, y: cy + 110, axes: 3, target: Math.PI / 6 },
      { x: cx + 220, y: cy + 110, axes: 6, target: 0 },
    ];
    this.shards = configs.map(
      (c) => new SymmetryShard(c.x, c.y, c.axes, c.target)
    );
  }

  getNearestShard(maxDist = 68) {
    let nearest = null;
    let best = maxDist;
    for (const shard of this.shards) {
      const d = Math.hypot(shard.x - this.player.x, shard.y - this.player.y);
      if (d < best) {
        best = d;
        nearest = shard;
      }
    }
    return nearest;
  }

  update(dt) {
    if (this.animateBackground) {
      this.environment.update(dt);
    }
    if (this.state === "playing") {
      this.elapsedTime += dt;

      this.heatSystem.update(
        dt,
        this.input,
        Game.LOGICAL_WIDTH,
        Game.LOGICAL_HEIGHT,
        (_prev, next) => {
          if (next === "OVERHEAT") {
            this.objective = "WARNING: Overheat! Press C to cool the chamber.";
          } else if (next === "OPTIMAL") {
            this.objective = "Optimal thermal resonance! Align symmetry shards.";
          }
        }
      );

      if (this.heatSystem.state === "OVERHEAT") {
        this.crystalStability = Math.max(0, this.crystalStability - 6 * dt);
      }

      this.bimetallic.update(dt, this.heatSystem.temperature);
      this.circuit.update(dt);
      this.particles.update(dt);
      this.beam.update(dt, this.player.x, this.player.y);
      this.crystal.update(
        dt,
        { width: Game.LOGICAL_WIDTH, height: Game.LOGICAL_HEIGHT },
        this.circuit.latched,
        (dmg) => {
          this.crystalStability = Math.max(0, this.crystalStability - dmg);
        }
      );

      this.player.update(dt, this.input, {
        width: Game.LOGICAL_WIDTH,
        height: Game.LOGICAL_HEIGHT,
      });

      // Update moving obstacles
      for (const obs of this.obstacles) {
        if (obs.speed) {
          obs.x = obs.baseX + Math.sin(this.elapsedTime * obs.speed) * (obs.ampX || 0);
          obs.y = obs.baseY + Math.sin(this.elapsedTime * obs.speed) * (obs.ampY || 0);
        }
      }

      // Collision detection & responses
      const playerRadius = this.player.size * 0.45;
      for (const shard of this.shards) {
        CollisionSystem.resolveCircleCircle(this.player, playerRadius, shard, shard.radius * 0.85, false);
      }
      for (const obs of this.obstacles) {
        CollisionSystem.resolveCircleCircle(this.player, playerRadius, obs, obs.radius, false);
        CollisionSystem.resolveCircleCircle(this.crystal, this.crystal.radius, obs, obs.radius, false);
      }
      CollisionSystem.resolveCircleCircle(this.player, playerRadius, this.crystal, this.crystal.radius, true);
      CollisionSystem.resolveCircleRotatedBeam(this.player, playerRadius, this.beam);
      CollisionSystem.resolveCircleRotatedBeam(this.crystal, this.crystal.radius, this.beam);
      CollisionSystem.clampBounds(this.player, playerRadius, Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);
      CollisionSystem.clampBounds(this.crystal, this.crystal.radius, Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);

      for (const shard of this.shards) {
        shard.update(dt);
      }

      const interactKey = this.input.isDown("Space") || this.input.isDown("KeyF");
      const clicked = this.input.consumeClick();
      if (clicked || (interactKey && !this.interactLatch)) {
        this.player.triggerPulse();
        this.sound.playPulse();
        if (Math.hypot(this.crystal.x - this.player.x, this.crystal.y - this.player.y) < 70) {
          this.crystal.activateShield();
          this.crystalStability = Math.min(100, this.crystalStability + 4);
          this.particles.emit(this.crystal.x, this.crystal.y, 14, "#f3c1a6");
        }
        const circuitResult = this.circuit.tryInteract(
          this.player.x,
          this.player.y,
          this.heatSystem.state
        );
        if (circuitResult?.type === "node") {
          this.score += 100;
          this.sound.playCircuitNode();
          this.particles.emit(this.player.x, this.player.y, 10, "#fbbf24");
        } else if (circuitResult?.type === "latch_success") {
          this.score += 500;
          this.crystalStability = Math.min(100, this.crystalStability + 15);
          this.sound.playLatchSuccess();
          this.particles.emit(this.circuit.latchX, this.circuit.latchY, 24, "#fbbf24");
          this.objective = "Circuit latched! Chamber power restored.";
        } else if (circuitResult?.type === "latch_failure") {
          this.sound.playLatchFailure();
          this.particles.emit(this.circuit.latchX, this.circuit.latchY, 14, "#ef4444");
          this.objective = "Latch failed! Connect both nodes & avoid Overheat.";
        }

        const nearest = this.getNearestShard();
        if (nearest && !nearest.aligned) {
          const newlyAligned = nearest.rotateStep(1);
          if (newlyAligned) {
            this.score += 250;
            this.crystalStability = Math.min(100, this.crystalStability + 5);
            this.sound.playShardAlign();
            this.particles.emit(nearest.x, nearest.y, 18, "#fbbf24");
            const remaining = this.shards.filter((s) => !s.aligned).length;
            this.objective =
              remaining === 0
                ? "All shards aligned! Rose core stabilized."
                : `Align remaining symmetry shards (${remaining} left)`;
          }
        }
      }
      this.interactLatch = interactKey;

      this.updateTutorialVault();
      if (this.crystalStability <= 0) {
        this.setState("gameover");
      } else if (this.vaultComplete) {
        this.setState("victory");
      }
      this.updateHUD();
    }
  }

  loadLevel(levelNum) {
    this.level = levelNum;
    this.vaultComplete = false;
    this.levelTransitionTimer = 0;
    this.elapsedTime = 0;
    this.crystalStability = 100;
    this.player.x = Game.LOGICAL_WIDTH / 2;
    this.player.y = Game.LOGICAL_HEIGHT / 2;

    if (levelNum === 1) {
      this.levelName = "Tutorial Vault";
      this.spawnShards();
      this.circuit = new CircuitLatchSystem(Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);
      this.beam = new TiltingBeam(Game.LOGICAL_WIDTH / 2, 340);
      this.obstacles = [
        { x: 160, y: Game.LOGICAL_HEIGHT / 2, radius: 18 },
        { x: Game.LOGICAL_WIDTH - 160, y: Game.LOGICAL_HEIGHT / 2, radius: 18 },
      ];
      this.objective = "Step 1/4: Align all symmetry shards (Space / Click)";
    } else if (levelNum === 2) {
      this.levelName = "Dual Target Vault";
      const cx = Game.LOGICAL_WIDTH / 2;
      const cy = Game.LOGICAL_HEIGHT / 2;
      // 6 shards across split left/right lanes
      this.shards = [
        new SymmetryShard(170, 140, 4, 0),
        new SymmetryShard(170, 270, 3, Math.PI / 6),
        new SymmetryShard(170, 400, 6, 0),
        new SymmetryShard(Game.LOGICAL_WIDTH - 170, 140, 4, Math.PI / 4),
        new SymmetryShard(Game.LOGICAL_WIDTH - 170, 270, 3, 0),
        new SymmetryShard(Game.LOGICAL_WIDTH - 170, 400, 6, Math.PI / 6),
      ];
      // Dual circuit targets (left & right lane latches)
      this.circuit = new CircuitLatchSystem(Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);
      this.circuit.nodes = [
        { x: 140, y: Game.LOGICAL_HEIGHT - 85, connected: false },
        { x: 320, y: Game.LOGICAL_HEIGHT - 85, connected: false },
        { x: Game.LOGICAL_WIDTH - 320, y: Game.LOGICAL_HEIGHT - 85, connected: false },
        { x: Game.LOGICAL_WIDTH - 140, y: Game.LOGICAL_HEIGHT - 85, connected: false },
      ];
      // Split-lane central divider pillars
      this.obstacles = [
        { x: cx, y: cy - 95, radius: 20 },
        { x: cx, y: cy + 95, radius: 20 },
      ];
      this.beam = new TiltingBeam(cx, 340, 240);
      this.objective = "Level 2 (Dual Target): Align 6 split-lane shards & dual circuits";
    } else if (levelNum === 3) {
      this.levelName = "Fractured Symmetry";
      const cx = Game.LOGICAL_WIDTH / 2;
      const cy = Game.LOGICAL_HEIGHT / 2;
      // 8 shards with complex symmetry axes (3, 4, 5, 6, 8)
      this.shards = [
        new SymmetryShard(130, 120, 5, 0),
        new SymmetryShard(230, 210, 8, Math.PI / 8),
        new SymmetryShard(130, 320, 3, Math.PI / 6),
        new SymmetryShard(230, 420, 6, 0),
        new SymmetryShard(Game.LOGICAL_WIDTH - 130, 120, 5, Math.PI / 5),
        new SymmetryShard(Game.LOGICAL_WIDTH - 230, 210, 8, 0),
        new SymmetryShard(Game.LOGICAL_WIDTH - 130, 320, 3, 0),
        new SymmetryShard(Game.LOGICAL_WIDTH - 230, 420, 6, Math.PI / 6),
      ];
      // Multiple circuit latches (6 terminal nodes)
      this.circuit = new CircuitLatchSystem(Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);
      this.circuit.nodes = [
        { x: 120, y: Game.LOGICAL_HEIGHT - 85, connected: false },
        { x: 240, y: Game.LOGICAL_HEIGHT - 85, connected: false },
        { x: 360, y: Game.LOGICAL_HEIGHT - 85, connected: false },
        { x: Game.LOGICAL_WIDTH - 360, y: Game.LOGICAL_HEIGHT - 85, connected: false },
        { x: Game.LOGICAL_WIDTH - 240, y: Game.LOGICAL_HEIGHT - 85, connected: false },
        { x: Game.LOGICAL_WIDTH - 120, y: Game.LOGICAL_HEIGHT - 85, connected: false },
      ];
      // Split-lane divider obstacles
      this.obstacles = [
        { x: cx, y: cy - 130, radius: 18 },
        { x: cx, y: cy, radius: 22 },
        { x: cx, y: cy + 130, radius: 18 },
      ];
      this.beam = new TiltingBeam(cx, 355, 220);
      this.crystal = new CrystalPayload(cx, 115);
      this.objective = "Level 3 (Fractured Symmetry): Align 8 shards, 6 circuits & balance";
    } else if (levelNum === 4) {
      this.levelName = "Bimetallic Labyrinth";
      const cx = Game.LOGICAL_WIDTH / 2;
      const cy = Game.LOGICAL_HEIGHT / 2;
      this.shards = [
        new SymmetryShard(115, 115, 6, 0),
        new SymmetryShard(250, 175, 5, Math.PI / 5),
        new SymmetryShard(115, 340, 8, Math.PI / 8),
        new SymmetryShard(260, 415, 4, Math.PI / 4),
        new SymmetryShard(Game.LOGICAL_WIDTH - 115, 115, 6, Math.PI / 6),
        new SymmetryShard(Game.LOGICAL_WIDTH - 250, 175, 5, 0),
        new SymmetryShard(Game.LOGICAL_WIDTH - 115, 340, 8, 0),
        new SymmetryShard(Game.LOGICAL_WIDTH - 260, 415, 4, 0),
      ];
      this.circuit = new CircuitLatchSystem(Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);
      this.circuit.nodes = [
        { x: 110, y: Game.LOGICAL_HEIGHT - 80, connected: false },
        { x: 230, y: Game.LOGICAL_HEIGHT - 80, connected: false },
        { x: 350, y: Game.LOGICAL_HEIGHT - 80, connected: false },
        { x: Game.LOGICAL_WIDTH - 350, y: Game.LOGICAL_HEIGHT - 80, connected: false },
        { x: Game.LOGICAL_WIDTH - 230, y: Game.LOGICAL_HEIGHT - 80, connected: false },
        { x: Game.LOGICAL_WIDTH - 110, y: Game.LOGICAL_HEIGHT - 80, connected: false },
      ];
      // Moving mechanical labyrinth obstacles
      this.obstacles = [
        { x: cx - 120, y: cy - 80, baseX: cx - 120, baseY: cy - 80, ampX: 0, ampY: 65, speed: 1.8, radius: 18 },
        { x: cx + 120, y: cy - 80, baseX: cx + 120, baseY: cy - 80, ampX: 0, ampY: 65, speed: -1.8, radius: 18 },
        { x: cx, y: cy + 10, baseX: cx, baseY: cy + 10, ampX: 90, ampY: 0, speed: 1.4, radius: 20 },
      ];
      this.beam = new TiltingBeam(cx, 360, 190);
      this.crystal = new CrystalPayload(cx, 110);
      this.objective = "Level 4 (Bimetallic Labyrinth): Dodge moving pillars, align & latch";
    } else if (levelNum === 5) {
      this.levelName = "Kaleido Master Vault";
      const cx = Game.LOGICAL_WIDTH / 2;
      const cy = Game.LOGICAL_HEIGHT / 2;
      this.heatSystem = new HeatSystem(55);
      this.shards = [
        new SymmetryShard(105, 110, 8, 0),
        new SymmetryShard(220, 150, 5, Math.PI / 5),
        new SymmetryShard(105, 250, 10, Math.PI / 10),
        new SymmetryShard(220, 340, 6, 0),
        new SymmetryShard(105, 420, 3, Math.PI / 6),
        new SymmetryShard(Game.LOGICAL_WIDTH - 105, 110, 8, Math.PI / 8),
        new SymmetryShard(Game.LOGICAL_WIDTH - 220, 150, 5, 0),
        new SymmetryShard(Game.LOGICAL_WIDTH - 105, 250, 10, 0),
        new SymmetryShard(Game.LOGICAL_WIDTH - 220, 340, 6, Math.PI / 6),
        new SymmetryShard(Game.LOGICAL_WIDTH - 105, 420, 3, 0),
      ];
      this.circuit = new CircuitLatchSystem(Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);
      this.circuit.nodes = [
        { x: 100, y: Game.LOGICAL_HEIGHT - 80, connected: false },
        { x: 200, y: Game.LOGICAL_HEIGHT - 80, connected: false },
        { x: 300, y: Game.LOGICAL_HEIGHT - 80, connected: false },
        { x: 390, y: Game.LOGICAL_HEIGHT - 80, connected: false },
        { x: Game.LOGICAL_WIDTH - 390, y: Game.LOGICAL_HEIGHT - 80, connected: false },
        { x: Game.LOGICAL_WIDTH - 300, y: Game.LOGICAL_HEIGHT - 80, connected: false },
        { x: Game.LOGICAL_WIDTH - 200, y: Game.LOGICAL_HEIGHT - 80, connected: false },
        { x: Game.LOGICAL_WIDTH - 100, y: Game.LOGICAL_HEIGHT - 80, connected: false },
      ];
      this.obstacles = [
        { x: cx - 140, y: cy - 90, baseX: cx - 140, baseY: cy - 90, ampX: 0, ampY: 75, speed: 2.1, radius: 18 },
        { x: cx + 140, y: cy - 90, baseX: cx + 140, baseY: cy - 90, ampX: 0, ampY: 75, speed: -2.1, radius: 18 },
        { x: cx - 70, y: cy + 20, baseX: cx - 70, baseY: cy + 20, ampX: 60, ampY: 0, speed: 1.7, radius: 18 },
        { x: cx + 70, y: cy + 20, baseX: cx + 70, baseY: cy + 20, ampX: 60, ampY: 0, speed: -1.7, radius: 18 },
      ];
      this.beam = new TiltingBeam(cx, 365, 170);
      this.crystal = new CrystalPayload(cx, 105);
      this.objective = "FINAL: Kaleido Master Vault — Align 10 shards, 8 circuits & balance!";
    }
  }

  updateTutorialVault() {
    if (this.vaultComplete) return;

    const shardsDone = this.shards.every((s) => s.aligned);
    const heatOptimal = this.heatSystem.state === "OPTIMAL";
    const circuitDone = this.circuit.latched;
    const beamBalanced = this.beam.isBalanced;

    if (this.level === 1) {
      if (!shardsDone) {
        const left = this.shards.filter((s) => !s.aligned).length;
        this.objective = `Step 1/4: Align symmetry shards (${left} left) — Space / Click`;
      } else if (!heatOptimal && !circuitDone) {
        this.objective = "Step 2/4: Reach OPTIMAL heat (30–69%) — Hold H / C";
      } else if (!circuitDone) {
        this.objective = "Step 3/4: Connect circuit nodes & activate the Latch";
      } else if (!beamBalanced) {
        this.objective = "Step 4/4: Balance the Tilting Beam in the center";
      } else {
        this.vaultComplete = true;
        this.levelTransitionTimer = 2.5;
        this.score += 1000;
        this.objective = "Tutorial Vault Complete! Advancing to Dual Target Vault...";
      }
    } else if (this.level === 2) {
      if (shardsDone && circuitDone && beamBalanced) {
        this.vaultComplete = true;
        this.score += 2000;
        this.objective = "Dual Target Vault Complete! +2000 pts!";
      }
    } else if (this.level === 3) {
      if (shardsDone && circuitDone && beamBalanced) {
        this.vaultComplete = true;
        this.score += 3000;
        this.objective = "Fractured Symmetry Complete! +3000 pts!";
      }
    } else if (this.level === 4) {
      if (shardsDone && circuitDone && beamBalanced) {
        this.vaultComplete = true;
        this.score += 4000;
        this.objective = "Bimetallic Labyrinth Complete! +4000 pts!";
      }
    } else if (this.level === 5) {
      if (shardsDone && circuitDone && beamBalanced) {
        this.vaultComplete = true;
        this.score += 5000;
        this.objective = "Kaleido Master Vault Complete! +5000 pts — Mastered!";
      }
    }
  }

  render() {
    const { ctx } = this;
    ctx.clearRect(0, 0, Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);

    this.renderEnvironment(ctx);
    if (this.state === "playing") {
      this.heatSystem.render(ctx, Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);
      this.circuit.render(ctx, this.player.x, this.player.y);
      this.renderObstacles(ctx);
      this.beam.render(ctx);
      this.crystal.render(ctx, this.player.x, this.player.y);
      this.bimetallic.render(ctx);
      const nearest = this.getNearestShard();
      for (const shard of this.shards) {
        shard.render(ctx, shard === nearest);
      }
      this.player.render(ctx);
      this.particles.render(ctx);
      if (this.levelTransitionTimer > 0) {
        const alpha = Math.min(0.65, (2.5 - this.levelTransitionTimer) * 0.35);
        ctx.fillStyle = `rgba(18, 9, 24, ${alpha})`;
        ctx.fillRect(0, 0, Game.LOGICAL_WIDTH, Game.LOGICAL_HEIGHT);
      }
      if (this.showHUD) {
        this.renderHUD(ctx);
      }
    }
  }

  renderEnvironment(ctx) {
    this.environment.render(ctx);
  }

  renderObstacles(ctx) {
    for (const obs of this.obstacles) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(43, 22, 56, 0.9)";
      ctx.fill();
      ctx.strokeStyle = "#c97b63";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(obs.x, obs.y, obs.radius * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = "#6a2c91";
      ctx.fill();
      ctx.restore();
    }
  }

  renderHUD(ctx) {
    ctx.fillStyle = "rgba(243, 193, 166, 0.7)";
    ctx.font = "12px monospace";
    ctx.fillText(`FPS: ${this.fps}`, 18, Game.LOGICAL_HEIGHT - 16);
    if (this.assets.errors.size > 0) {
      ctx.fillStyle = "rgba(245, 158, 11, 0.8)";
      ctx.fillText(
        `Assets: ${this.assets.errors.size} fallback(s)`,
        100,
        Game.LOGICAL_HEIGHT - 16
      );
    }
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("gameCanvas");
  const game = new Game(canvas);
  game.start();
});
