// ==UserScript==
// @name         waotyutil
// @namespace    woid.im
// @version      2.1.0
// @description  Quick add new release from Apple Music, SoundCloud, Spotify, and Bandcamp + other useful features for website contributors.
// @author       woidzero
// @match        https://*.albumoftheyear.org/*
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_info
// @grant        unsafeWindow
// @homepageURL  https://github.com/woidzero/waotyutil/
// @updateURL    https://github.com/woidzero/waotyutil/raw/refs/heads/master/dist/waotyutil.user.js
// @downloadURL  https://github.com/woidzero/waotyutil/raw/refs/heads/master/dist/waotyutil.user.js
// @icon         https://by.woid.im/waotyutil/favicon.ico
// @connect      *
// ==/UserScript==

(() => {
  "use strict";

  const DEV = false;
  const ENABLE_DYNAMIC_UPDATES = true;

  const SCRIPT_URL = DEV
    ? "https://by.woid.im/waotyutil/waotyutil/dist/dev/main.js" + (ENABLE_DYNAMIC_UPDATES ? `?ts=${Date.now()}` : "")
    : "https://raw.githubusercontent.com/woidzero/waotyutil/refs/heads/master/dist/main.js";

  if (typeof GM_xmlhttpRequest !== "undefined") {
    unsafeWindow.GM_xmlhttpRequest = GM_xmlhttpRequest;
  }

  if (typeof GM_getValue !== "undefined") {
    unsafeWindow.GM_getValue = GM_getValue;
  }

  if (typeof GM_setValue !== "undefined") {
    unsafeWindow.GM_setValue = GM_setValue;
  }

  if (
    typeof GM_info !== "undefined" &&
    typeof GM_info.script?.version === "string"
  ) {
    unsafeWindow.__WAOTYUTIL_LOADER_VERSION__ = GM_info.script.version;
  }

  function ready(cb) {
    if (document.head) return cb(document.head);

    const obs = new MutationObserver(() => {
      if (document.head) {
        obs.disconnect();
        cb(document.head);
      }
    });

    obs.observe(document.documentElement, { childList: true, subtree: true });
  }

  ready((head) => {
    if (typeof GM_xmlhttpRequest === "undefined") {
      console.error("[waotyutil] GM_xmlhttpRequest is unavailable");
      return;
    }

    function fetchAndExecute(url, label) {
      GM_xmlhttpRequest({
        method: "GET",
        url,
        onload: (response) => {
          if (response.status < 200 || response.status >= 300) {
            console.error(
              `[waotyutil] failed to fetch ${label}:`,
              response.status,
              response.statusText,
            );
            return;
          }

          if (!response.responseText) {
            console.error(`[waotyutil] fetched ${label} is empty:`, url);
            return;
          }

          const blobUrl = unsafeWindow.URL.createObjectURL(
            new Blob([response.responseText], { type: "text/javascript" }),
          );
          const script = document.createElement("script");
          script.src = blobUrl;
          script.addEventListener(
            "load",
            () => {
              unsafeWindow.URL.revokeObjectURL(blobUrl);
            },
            { once: true },
          );
          script.addEventListener(
            "error",
            () => {
              unsafeWindow.URL.revokeObjectURL(blobUrl);
              console.error(
                `[waotyutil] failed to execute ${label}; the page may block blob scripts`,
              );
            },
            { once: true },
          );
          head.appendChild(script);
        },
        onerror: (error) =>
          console.error(`[waotyutil] failed to fetch ${label}:`, error),
      });
    }

    fetchAndExecute(SCRIPT_URL, "main script");
  });
})();
