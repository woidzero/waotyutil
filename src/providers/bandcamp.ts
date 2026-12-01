import { formatDate } from "../utils/date";
import { gmFetch } from "../utils/http";
import { Logger } from "../utils/logger";

const log = new Logger("providers.bandcamp");
const parser = new DOMParser();

export class Bandcamp implements MusicProvider {
  url: string;
  pattern: RegExp = /https?:\/\/[^/]+\.bandcamp\.com\/(album|track)\/[^/]+/;

  constructor(url: string) {
    this.url = url;
  }

  canHandle(): boolean {
    return this.pattern.test(this.url);
  }

  async getAPIUrl(): Promise<string> {
    let url = this.url;

    log.debug("fetching:", url);
    return url;
  }

  async parseData(): Promise<ReleaseData> {
    const url = await this.getAPIUrl();

    const res = await gmFetch(url);
    log.debug("response:", res);

    if (!res) throw new Error("source returned an empty response");

    const doc = parser.parseFromString(res, "text/html");
    log.debug("parsed document:", doc);

    let title = null;
    const trackTitleEl = doc.querySelector("h2.trackTitle");

    if (trackTitleEl?.textContent?.trim()) {
      title = trackTitleEl.textContent.trim();
    } else {
      const ogTitle = doc
        .querySelector('meta[property="og:title"]')
        ?.getAttribute("content");
      if (ogTitle) title = ogTitle.replace(/,\s*by\s+.*$/i, "").trim();
    }

    if (!title) throw new Error("title element not found");

    title = title.replace(/^["'“«]+|["'”»]+$/g, "").trim();

    let rawDate = null;
    const jsonLdScript = doc.querySelector(
      'script[type="application/ld+json"]',
    );

    if (jsonLdScript?.textContent) {
      const jsonLd = JSON.parse(
        jsonLdScript.textContent,
      ) as Bandcamp.JsonLdRelease;
      rawDate =
        jsonLd.datePublished || jsonLd.albumRelease?.[0]?.datePublished || null;
    }

    if (!rawDate) {
      const metaPublish = doc.querySelector('meta[itemprop="datePublished"]');

      if (metaPublish) rawDate = metaPublish.getAttribute("content") || null;
    }

    if (!rawDate) {
      const trdateEl =
        doc.querySelector(".trdate") || doc.querySelector(".album-credits");
      if (trdateEl?.textContent) {
        const dateMatch = trdateEl.textContent.match(
          /released\s+([A-Za-z]+\s+\d{1,2},\s*\d{4}|\d{1,2}\s+[A-Za-z]+\s+\d{4})/i,
        );
        if (dateMatch) {
          rawDate = dateMatch[1].trim();
        }
      }
    }

    // type finding
    let type = "LP";

    // ep suffix pattern
    const epReg = /\s+-\s+EP$|\s+EP$/i;

    if (url.includes("/track/")) {
      type = "Single";
    } else if (epReg.test(title)) {
      title = title.replace(epReg, "").trim();
      type = "EP";
    }

    const date = formatDate(rawDate);

    return { title, type, date, url };
  }

  async parseTracklist(): Promise<ReleaseTracklist> {
    const url = await this.getAPIUrl();
    const response = await gmFetch(url);
    if (!response) throw new Error("Bandcamp returned an empty response");

    const doc = parser.parseFromString(response, "text/html");
    const tracklistElement = doc.querySelector("[data-tralbum]");
    const rawTracklist = tracklistElement?.getAttribute("data-tralbum");
    if (!rawTracklist) throw new Error("Bandcamp tracklist not found");

    let data: Bandcamp.TracklistData;
    try {
      data = JSON.parse(rawTracklist) as Bandcamp.TracklistData;
    } catch (error) {
      log.error("unable to parse Bandcamp tracklist", error);
      throw new Error("Bandcamp tracklist data is invalid");
    }

    const tracks = data.trackinfo;
    if (!tracks?.length) throw new Error("Bandcamp tracklist not found");

    const parsedTracks = tracks.flatMap((track, index) =>
      typeof track.title === "string" && track.title.trim()
        ? [
          {
            position:
              typeof track.track_num === "number" && track.track_num > 0
                ? track.track_num
                : index + 1,
            title: track.title.trim(),
            features: [],
          },
        ]
        : [],
    );
    if (!parsedTracks.length) throw new Error("Bandcamp tracklist not found");

    return { tracks: parsedTracks };
  }
}
