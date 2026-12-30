import { settings } from "../../settings";
import { Logger } from "../../utils/logger";

const log = new Logger("snowy");
const CANVAS_ID = "wau-snow-overlay";

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  phase: number;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
}

export class Snowy {
  private static canvas: HTMLCanvasElement | null = null;
  private static context: CanvasRenderingContext2D | null = null;
  private static flakes: Snowflake[] = [];
  private static animationFrame: number | null = null;
  private static resizeHandler: (() => void) | null = null;
  private static width = 0;
  private static height = 0;
  private static previousFrameTime = 0;

  static init(): void {
    this.apply();
    window.addEventListener("wau-settings-saved", () => this.apply());
  }

  private static apply(): void {
    if (settings.get<boolean>("snowEnabled")) {
      this.start();
    } else {
      this.stop();
    }
  }

  private static start(): void {
    if (this.canvas) {
      this.syncFlakeCount();
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.id = CANVAS_ID;
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.position = "fixed";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "2147483647";

    const context = canvas.getContext("2d");
    if (!context) {
      log.error("unable to create snow canvas context");
      return;
    }

    this.canvas = canvas;
    this.context = context;
    document.body.append(canvas);

    this.resizeHandler = () => this.resize();
    window.addEventListener("resize", this.resizeHandler);
    this.resize();
    this.animationFrame = requestAnimationFrame(this.animate);
  }

  private static stop(): void {
    if (this.animationFrame !== null) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }

    if (this.resizeHandler) {
      window.removeEventListener("resize", this.resizeHandler);
      this.resizeHandler = null;
    }

    this.canvas?.remove();
    this.canvas = null;
    this.context = null;
    this.flakes = [];
  }

  private static resize(): void {
    const canvas = this.canvas;
    const context = this.context;
    if (!canvas || !context) return;

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    canvas.width = Math.round(this.width * pixelRatio);
    canvas.height = Math.round(this.height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    this.syncFlakeCount(true);
  }

  private static syncFlakeCount(randomY = false): void {
    const count = Math.round(this.getSetting("snowAmount", 120, 20, 300));
    if (this.flakes.length > count) {
      this.flakes.length = count;
      return;
    }

    while (this.flakes.length < count) {
      this.flakes.push(this.createFlake(randomY));
    }
  }

  private static createFlake(randomY = false): Snowflake {
    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : -4,
      radius: 2 + Math.random() * 2.5,
      speed: 0.35 + Math.random() * 0.8,
      drift: 0.3 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.012,
      opacity: 0.35 + Math.random() * 0.6,
    };
  }

  private static animate = (time: number): void => {
    const context = this.context;
    if (!context) return;

    const frameScale = this.previousFrameTime
      ? Math.min((time - this.previousFrameTime) / 16.67, 3)
      : 1;
    this.previousFrameTime = time;
    const speed = this.getSetting("snowSpeed", 1, 0.5, 3);
    const size = this.getSetting("snowSize", 1, 0.5, 2.5);

    context.clearRect(0, 0, this.width, this.height);
    for (let index = 0; index < this.flakes.length; index += 1) {
      const flake = this.flakes[index];
      flake.y += flake.speed * speed * frameScale;
      flake.x +=
        Math.sin(time / 1000 + flake.phase) * flake.drift * speed * frameScale;
      flake.rotation += flake.rotationSpeed * speed * frameScale;
      const radius = flake.radius * size;

      if (flake.y > this.height + radius) {
        this.flakes[index] = this.createFlake();
        continue;
      }
      if (flake.x < -radius) flake.x = this.width + radius;
      if (flake.x > this.width + radius) flake.x = -radius;

      context.globalAlpha = flake.opacity;
      context.save();
      context.translate(flake.x, flake.y);
      context.rotate(flake.rotation);
      context.beginPath();
      for (let arm = 0; arm < 6; arm += 1) {
        context.save();
        context.rotate((arm * Math.PI) / 3);
        context.moveTo(0, 0);
        context.lineTo(0, -radius);
        for (const branch of [0.4, 0.68]) {
          const branchStart = -radius * branch;
          const branchSize = radius * (branch === 0.4 ? 0.2 : 0.16);
          context.moveTo(0, branchStart);
          context.lineTo(-branchSize, branchStart - branchSize);
          context.moveTo(0, branchStart);
          context.lineTo(branchSize, branchStart - branchSize);
        }
        context.restore();
      }
      context.strokeStyle = "#fff";
      context.lineWidth = Math.max(0.7, radius * 0.12);
      context.lineCap = "round";
      context.stroke();
      context.restore();
    }
    context.globalAlpha = 1;
    this.animationFrame = requestAnimationFrame(this.animate);
  };

  private static getSetting(
    key: string,
    fallback: number,
    min: number,
    max: number,
  ): number {
    const value = settings.get<unknown>(key);
    if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
    return Math.min(max, Math.max(min, value));
  }
}