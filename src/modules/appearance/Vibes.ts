import { settings } from "../../settings";
import { Logger } from "../../utils/logger";

const log = new Logger("vibes");
const NOISE_ID = "wau-vibes-noise";
const NOISE_TEXTURE = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .8"/></feComponentTransfer></filter><rect width="100%" height="100%" filter="url(#grain)"/></svg>`;
const NOISE_IMAGE = `url("data:image/svg+xml,${encodeURIComponent(NOISE_TEXTURE)}")`;

export class Vibes {
  private static overlay: HTMLDivElement | null = null;
  private static observer: MutationObserver | null = null;
  private static updateFrame: number | null = null;

  static init(): void {
    this.apply();
    window.addEventListener("wau-settings-saved", () => this.apply());
    window.addEventListener("popstate", () => this.apply());

    this.observer = new MutationObserver((records) => {
      if (!records.some((record) => this.affectsVibeTags(record))) return;
      if (this.updateFrame !== null) return;

      this.updateFrame = requestAnimationFrame(() => {
        this.updateFrame = null;
        this.apply();
      });
    });
    this.observer.observe(document.body, { childList: true, subtree: true });
  }

  private static affectsVibeTags(record: MutationRecord): boolean {
    if (
      record.target instanceof Element &&
      record.target.closest(".vibe")
    ) {
      return true;
    }

    return [...record.addedNodes, ...record.removedNodes].some(
      (node) =>
        node instanceof Element &&
        (node.matches(".vibe") || node.querySelector(".vibe") !== null),
    );
  }

  private static apply(): void {
    const shouldShowNoise =
      settings.get<boolean>("vibesEnabled") && this.hasNoisyTag();
    if (!shouldShowNoise) {
      this.overlay?.remove();
      this.overlay = null;
      return;
    }

    if (!this.overlay) {
      const overlay = document.createElement("div");
      overlay.id = NOISE_ID;
      overlay.setAttribute("aria-hidden", "true");
      Object.assign(overlay.style, {
        position: "fixed",
        inset: "0",
        pointerEvents: "none",
        zIndex: "2147483646",
        mixBlendMode: "soft-light",
        backgroundImage: NOISE_IMAGE,
      });
      this.overlay = overlay;
      document.body.append(overlay);
      log.info("enabled noisy vibe effect");
    }

    const intensity = this.getSetting("vibesNoiseIntensity", 8, 0, 30);
    const grainSize = this.getSetting("vibesNoiseScale", 180, 80, 320);
    this.overlay.style.opacity = String(intensity / 100);
    this.overlay.style.backgroundSize = `${grainSize}px ${grainSize}px`;
  }

  private static hasNoisyTag(): boolean {
    if (!window.location.pathname.includes("/album/")) return false;

    return Array.from(
      document.querySelectorAll<HTMLAnchorElement>(".vibe a[href]"),
    ).some((link) => {
      const path = link
        .getAttribute("href")
        ?.split(/[?#]/, 1)[0]
        .replace(/\/+$/, "");
      return path?.split("/").slice(-2).join("/") === "vibe/noisy";
    });
  }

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