import { Logger } from "../../utils/logger";

const log = new Logger("details-persistence");
const STORAGE_KEY = "waotyutil.details";

export class DetailsPersistence {
  private static states: Record<string, boolean> = {};
  private static bound = new WeakSet<HTMLDetailsElement>();

  static init(): void {
    this.load();
    this.bind(document);

    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element) this.bind(node);
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  private static load(): void {
    let raw: string | null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      log.error("failed to read details state:", error);
      return;
    }

    if (!raw) return;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        !Array.isArray(parsed)
      ) {
        const states: Record<string, boolean> = {};
        for (const [key, value] of Object.entries(parsed)) {
          if (typeof value !== "boolean") {
            log.warn("stored details state is invalid; using defaults");
            return;
          }
          states[key] = value;
        }
        this.states = states;
      } else {
        log.warn("stored details state is invalid; using defaults");
      }
    } catch (error) {
      log.error("failed to parse details state:", error);
    }
  }

  private static bind(root: ParentNode): void {
    if (root instanceof HTMLDetailsElement) this.bindOne(root);
    root.querySelectorAll<HTMLDetailsElement>("details").forEach((details) => {
      this.bindOne(details);
    });
  }

  private static bindOne(details: HTMLDetailsElement): void {
    if (this.bound.has(details)) return;
    this.bound.add(details);

    const key = this.getKey(details);
    const savedState = this.states[key];
    if (savedState !== undefined) details.open = savedState;

    details.addEventListener("toggle", () => {
      this.states[key] = details.open;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.states));
      } catch (error) {
        log.error("failed to save details state:", error);
      }
    });
  }

  private static getKey(details: HTMLDetailsElement): string {
    const title =
      details.querySelector(":scope > .facetTitle") ??
      details.querySelector(":scope > summary");
    const label = title?.textContent?.trim().replace(/\s+/g, " ") ?? "";
    return `facetTitle:${label}`;
  }
}
