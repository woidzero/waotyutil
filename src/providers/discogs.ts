import { formatDate } from "../utils/date";
import { settings } from "../settings";
import {
  gmFetch,
  MIN_REQUEST_INTERVAL_MS,
  waitForRequestSlot,
} from "../utils/http";
import { Logger } from "../utils/logger";
import { sleep } from "../utils/misc";

const log = new Logger("providers.discogs");

export class Discogs implements MusicProvider {
  url: string;
  pattern: RegExp =
    /https?:\/\/(?:www\.)?discogs\.com\/(?:release|master)\/\d+(?:-[^/?#]*)?/i;

  constructor(url: string) {
    this.url = url;
  }

  canHandle(): boolean {
    return this.pattern.test(this.url);
  }

  async getAPIUrl(): Promise<string> {
    const match = this.url.match(/\/(release|master)\/(\d+)/i);
    if (!match)
      throw new Error("Discogs release or master ID not found in URL");

    const entity = match[1].toLowerCase() === "master" ? "masters" : "releases";
    return `https://api.discogs.com/${entity}/${match[2]}`;
  }

  private async fetchRelease(): Promise<Discogs.Release> {
    const url = await this.getAPIUrl();
    log.debug("fetching:", url);

    const token = settings.get<string>("discogs_token")?.trim();
    const consumerKey = settings
      .get<string>("discogs_consumer_key")
      ?.trim();
    const consumerSecret = settings
      .get<string>("discogs_consumer_secret")
      ?.trim();

    let authorization: string | undefined;
    if (token) {
      authorization = `Discogs token=${token}`;
    } else if (consumerKey && consumerSecret) {
      authorization = `Discogs key=${consumerKey}, secret=${consumerSecret}`;
    } else {
      throw new Error(
        "Discogs credentials are required. Add an API token or consumer key and secret in waotyutil settings under API > Discogs API.",
      );
    }

    let response: string;
    for (let attempt = 0; ; attempt++) {
      await waitForRequestSlot();
      try {
        response = await gmFetch(url, {
          headers: {
            Accept: "application/vnd.discogs.v2.discogs+json",
            Authorization: authorization,
            "User-Agent": "waotyutil/1.2.3",
          },
        });
        break;
      } catch (error) {
        const isRetryable =
          error instanceof Error &&
          /HTTP Error (?:429|503)\b/.test(error.message);
        if (!isRetryable || attempt >= 2) {
          if (error instanceof Error && /HTTP Error (?:401|403)\b/.test(error.message)) {
            throw new Error(
              "Discogs rejected the credentials. Check the API token or consumer key and secret in waotyutil settings under API > Discogs API.",
            );
          }
          throw error;
        }

        const retryDelay = MIN_REQUEST_INTERVAL_MS * (attempt + 1);
        log.warn(
          `returned a temporary error; retrying in ${retryDelay}ms`,
          error,
        );
        await sleep(retryDelay);
      }
    }
    if (!response) throw new Error("Discogs returned an empty response");

    return JSON.parse(response) as Discogs.Release;
  }

  private getType(release: Discogs.Release): string {
    const formatInfo = (release.formats || [])
      .flatMap((format) => [format.name, ...(format.descriptions || [])])
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    if (/\bcompilation\b/.test(formatInfo)) return "Compilation";
    if (/\bsingle\b/.test(formatInfo)) return "Single";
    if (/\bep\b/.test(formatInfo)) return "EP";
    return "LP";
  }

  async parseData(): Promise<ReleaseData> {
    const release = await this.fetchRelease();
    if (!release.title) throw new Error("Discogs release title not found");

    return {
      title: release.title,
      type: this.getType(release),
      date: release.released ? formatDate(release.released) || null : null,
      url: this.url,
    };
  }

  async parseTracklist(): Promise<ReleaseTracklist> {
    const release = await this.fetchRelease();
    const rawTracks = release.tracklist?.filter(
      (track) => track.type_ !== "heading",
    );
    if (!rawTracks?.length) throw new Error("Discogs tracklist not found");

    return {
      tracks: rawTracks.map((track, index) => {
        const position = Number.parseInt(track.position || "", 10);
        const artists = (track.artists || [])
          .map((artist) => artist.name?.replace(/\s+\(\d+\)$/, "").trim())
          .filter((name): name is string => Boolean(name));

        return {
          position: Number.isFinite(position) ? position : index + 1,
          title: track.title || "[untitled]",
          features: artists.slice(1),
        };
      }),
    };
  }
}
