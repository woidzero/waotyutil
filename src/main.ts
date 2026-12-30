import "../styles/main.css";

// import { Composer } from "./modules/core";
import { DetailsPersistence } from "./modules/general/DetailsPersistence";

import { Reimagined } from "./modules/appearance/reimagined/Reimagined";
import { Snowy } from "./modules/appearance/Snowy";
import { Vibes } from "./modules/appearance/Vibes";

import { AutofillRelease } from "./modules/contributor/autofill/AutoFillRelease";
import { AutofillTracklist } from "./modules/contributor/autofill/AutoFillTracklist";
import { BetterCovers } from "./modules/contributor/BetterCovers";
// import { ReviewFilter } from "./modules/general/ReviewFilter";

import { settings } from "./settings";
import { log } from "./utils/logger";

function main() {
  log.info(`version: ${VERSION}`);
  settings.init();

  DetailsPersistence.init();

  Reimagined.init();
  Snowy.init();
  Vibes.init();

  AutofillRelease.init();
  AutofillTracklist.init();
  BetterCovers.init();

  // ReviewFilter.init();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", main);
} else {
  main();
}
