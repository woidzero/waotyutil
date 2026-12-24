import { Logger } from "../utils/logger";
import { gmFetch } from "../utils/http";
import { fixEncoding } from "../utils/misc";

const log = new Logger("providers.spotify");
const parser = new DOMParser();

function readTrack(item: unknown): Spotify.Track | null {
  if (!item || typeof item !== "object") return null;
  const record = item as Spotify.Track;
  return record.track && typeof record.track === "object"
    ? record.track
    : record;
}

function findTracks(
  value: unknown,
  inTrackList = false,
  depth = 0,
): Spotify.Track[] | null {
  if (!value || typeof value !== "object" || depth > 12) return null;

  if (Array.isArray(value)) {
    if (inTrackList) {
      const tracks = value
        .map(readTrack)
        .filter(
          (track): track is Spotify.Track =>
            Boolean(track && (track.name || track.title)),
        );
      if (tracks.length) return tracks;
    }

    for (const item of value) {
      const tracks = findTracks(item, inTrackList, depth + 1);
      if (tracks) return tracks;
    }
    return null;
  }

  const record = value as Record<string, unknown>;
  for (const [key, nested] of Object.entries(record)) {
    if (/^(tracks?|tracklist)$/i.test(key)) {
      const tracks = findTracks(nested, true, depth + 1);
      if (tracks) return tracks;
    }
  }

  for (const nested of Object.values(record)) {
    const tracks = findTracks(nested, inTrackList, depth + 1);
    if (tracks) return tracks;
  }
  return null;
}

export class Spotify implements MusicProvider {
  url: string;
  pattern: RegExp = /https?:\/\/open\.spotify\.com\/(album)\/[a-zA-Z0-9]+/;

  constructor(url: string) {
    this.url = url;
  }

  canHandle(): boolean {
    return this.pattern.test(this.url);
  }

  async getAPIUrl(): Promise<string> {
    return `https://open.spotify.com/oembed?url=${encodeURIComponent(this.url)}`;
  }

  async parseData(): Promise<ReleaseData> {
    const url = await this.getAPIUrl();
    log.debug("parsing:", url);

    const res = await gmFetch(url);
    log.debug("response fetched:", res);

    if (!res) throw new Error("source returned an empty response");

    const data = JSON.parse(res);
    const rawTitle = fixEncoding(data.title?.trim() || "");
    if (!rawTitle) throw new Error("title not found in response");

    let type = null;
    let title = rawTitle;
    const suffix = title.match(/\s*-\s*(Single|EP)\s*$/i);
    if (suffix) {
      type = suffix[1].toLowerCase() === "ep" ? "EP" : "Single";
      title = title.slice(0, suffix.index).trim();
    }

    return {
      title,
      type,
      date: null,
      url: this.url,
    };
  }

  async parseTracklist(): Promise<ReleaseTracklist> {
    const albumId = this.url.match(/\/album\/([a-zA-Z0-9]+)/)?.[1];
    if (!albumId) throw new Error("Spotify album ID not found in URL");

    const response = await gmFetch(
      `https://open.spotify.com/embed/album/${albumId}`,
    );
    if (!response) throw new Error("Spotify returned an empty response");

    const doc = parser.parseFromString(response, "text/html");
    const rows = [...doc.querySelectorAll('[data-testid="tracklist-row"]')];
    const renderedTracks = rows.flatMap((row, index) => {
      const title =
        row.querySelector('a[href*="/track/"]')?.textContent?.trim() ||
        row.querySelector('[dir="auto"]')?.textContent?.trim();
      return title
        ? [{ position: index + 1, title: fixEncoding(title), features: [] }]
        : [];
    });
    if (renderedTracks.length) return { tracks: renderedTracks };

    const scripts = [
      ...doc.querySelectorAll(
        'script[type="application/json"], script#__NEXT_DATA__',
      ),
    ];
    for (const script of scripts) {
      try {
        const tracks = findTracks(JSON.parse(script.textContent || ""));
        if (tracks?.length) {
          const parsedTracks = tracks.flatMap((track, index) => {
            const title = fixEncoding(track.name || track.title || "");
            return title
              ? [
                {
                  position:
                    track.track_number ||
                    track.trackNumber ||
                    track.position ||
                    index + 1,
                  title,
                  features: [],
                },
              ]
              : [];
          });
          if (parsedTracks.length) return { tracks: parsedTracks };
        }
      } catch (error) {
        log.warn("unable to parse Spotify track data script", error);
      }
    }

    throw new Error("Spotify tracklist not found");
  }
}
