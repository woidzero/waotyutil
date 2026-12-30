import { Logger } from "@/utils/logger";

const log = new Logger("reimagined.worker.global")

/**
 * global worker
 */
export class GlobalWorker {
  private UI = new UI();

  init(): void {
    this.handle();
  }

  private handle(): void {
    this.applyNav();
  }

  private applyNav(): void {
    const nav = this.UI.nav.get(0);
    if (!nav) {
      log.error("couldn't find #nav element");
      return;
    }

    window.addEventListener("scroll", () => {
      if (window.scrollY > 50) {
        nav.classList.add("is-scrolled");
      } else {
        nav.classList.remove("is-scrolled");
      }
    });
  }
}

class UI {
  readonly nav = $("#nav");
}
