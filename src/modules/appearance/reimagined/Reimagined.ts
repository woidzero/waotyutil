import styles from "@/styles/reimagined.css";

import { settings } from "@/settings";
import { Logger } from "@/utils/logger";

import { AlbumWorker } from "./workers/album";
import { ArtistWorker } from "./workers/artist";
import { GlobalWorker } from "./workers/global";

const log = new Logger("reimagined");

export class Reimagined {
  private static stylesheet: HTMLStyleElement | null = null;
  private static isEnabled = false;

  static init(): void {
    const stylesheet = document.createElement("style");
    stylesheet.id = "wau-stylesheet-reimagined";
    stylesheet.textContent = styles;
    this.stylesheet = stylesheet;

    this.isEnabled = settings.get<boolean>("reimagined.isEnabled");
    this.apply();

    window.addEventListener("wau-settings-saved", () => {
      const isEnabled = settings.get<boolean>("reimagined.isEnabled");
      if (isEnabled === this.isEnabled) return;

      this.isEnabled = isEnabled;
      window.location.reload();
    });
  }

  private static route(pathname: string): void {
    log.debug(pathname);
    new GlobalWorker().init();

    if (/^\/album\/\d+(?:-|\/|$)/.test(pathname)) {
      new AlbumWorker().init();
    } else if (/^\/artist(?:\/|$)/.test(pathname)) {
      new ArtistWorker().init();
    }
  }

  private static apply(): void {
    const stylesheet = this.stylesheet;
    if (!stylesheet) {
      log.error("stylesheet has not been initialized");
      return;
    }

    if (!settings.get<boolean>("reimagined.isEnabled")) {
      stylesheet.remove();
      return;
    }

    this.route(window.location.pathname);
    if (!stylesheet.isConnected) document.head.append(stylesheet);
  }
}
