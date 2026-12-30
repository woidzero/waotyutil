import { formatDate } from "../utils/date";
import { gmFetch } from "../utils/http";
import { Logger } from "../utils/logger";
import { extractHydrationJSON } from "../utils/misc";

const log = new Logger("providers.soundcloud");
const dom = new DOMParser();
const WIDGET_API = "https://api-widget.soundcloud.com";
const WIDGET_CLIENT_ID = "gqKBMSuBw5rbN9rDRYPqKNvF17ovlObu";
const WIDGET_APP_VERSION = "1796804598";

export class SoundCloud implements MusicProvider {
  url: string;
  pattern: RegExp =
    /https?:\/\/(?:(?:m\.)?soundcloud\.com\/[^/]+(?:\/[^/]+)*|on\.soundcloud\.com\/[a-zA-Z0-9]+)/;

  constructor(url: string) {
    this.url = url;
  }

  canHandle(): boolean {
    return this.pattern.test(this.url);
  }

  async getAPIUrl(): Promise<string> {
    let url = this.url;

    if (url.includes("m.soundcloud.com"))
      url = url.replace("://m.soundcloud.com", "://soundcloud.com");

    if (url.includes("on.soundcloud.com")) {
      const res = await gmFetch(url);

      if (!res) throw new Error(`${url} returned empty response`);

      const doc = dom.parseFromString(res, "text/html");
      const canonicalEl =
        doc.querySelector('link[rel="canonical"]') ||
        doc.querySelector('meta[property="og:url"]');

      const resolved =
        canonicalEl?.getAttribute("href") ||
        canonicalEl?.getAttribute("content");

      if (resolved)
        url = resolved.replace(/:\/\/m\.soundcloud\.com/, "://soundcloud.com");
    }

    log.debug("fetching:", url);
    return url;
  }

  async parseData(): Promise<ReleaseData> {
    const url = await this.getAPIUrl();

    const res = await gmFetch(url);
    log.debug("response:", res);

    if (!res) throw new Error("source returned an empty response");

    const doc = dom.parseFromString(res, "text/html");
    log.debug("parsed document:", doc);

    const canonicalEl =
      doc.querySelector('link[rel="canonical"]') ||
      doc.querySelector('meta[property="og:url"]');
    const resolvedUrl =
      canonicalEl?.getAttribute("href") ||
      canonicalEl?.getAttribute("content") ||
      url;

    const titleEl =
      doc.querySelector(".soundTitle__titleHeroContainer h1 span") ||
      doc.querySelector("h1.soundTitle__title span") ||
      doc.querySelector('meta[property="og:title"]');

    let title = null;
    if (titleEl)
      title =
        titleEl.getAttribute("content") || titleEl.textContent?.trim() || null;

    if (!title) throw new Error("title element not found");

    if (title.includes(" by "))
      title = title.replace(/\s+by\s+.*$/i, "").trim();

    let rawDate = null;
    const releaseDataEl = doc.querySelector(
      ".l-about-row.l-listen__mainContent .listenInfo__releaseData",
    );

    if (releaseDataEl) rawDate = releaseDataEl.textContent?.trim() || "";

    if (!rawDate) {
      const timeEl =
        doc.querySelector("time.relativeTime") || doc.querySelector("time");
      if (timeEl) {
        rawDate =
          timeEl.getAttribute("datetime") || timeEl.textContent?.trim() || null;
      }
    }

    const formattedDate = rawDate ? formatDate(rawDate) : null;
    const type = resolvedUrl.includes("/sets/") ? "LP" : "Single";

    const data = {
      title,
      type,
      date: formattedDate || null,
      url: resolvedUrl,
    };

    return data;
  }

  async parseTracklist(): Promise<ReleaseTracklist> {
    const url = await this.getAPIUrl();
    const response = await gmFetch(url);
    if (!response) throw new Error("SoundCloud returned an empty response");

    const doc = dom.parseFromString(response, "text/html");
    const hydrationScript = [...doc.querySelectorAll("script")].find((script) =>
      script.textContent?.includes("window.__sc_hydration"),
    );
    const hydrationText = extractHydrationJSON(
      hydrationScript?.textContent || null,
    );
    if (!hydrationText) throw new Error("SoundCloud tracklist not found");

    let hydration: SoundCloud.Hydration[];
    try {
      hydration = JSON.parse(hydrationText) as SoundCloud.Hydration[];
    } catch (error) {
      log.error("unable to parse SoundCloud tracklist", error);
      throw new Error("SoundCloud tracklist data is invalid", { cause: error });
    }

    const playlist = hydration.find(
      (item) => item.hydratable === "playlist",
    )?.data;
    const sound = hydration.find((item) => item.hydratable === "sound")?.data;

    let rawTracks: SoundCloud.Track[];

    if (playlist) {
      if (!playlist.id) throw new Error("SoundCloud playlist ID not found");

      const playlistUrl = new URL(`/playlists/${playlist.id}`, WIDGET_API);
      playlistUrl.searchParams.set("client_id", WIDGET_CLIENT_ID);
      playlistUrl.searchParams.set("app_version", WIDGET_APP_VERSION);
      playlistUrl.searchParams.set("format", "json");
      if (playlist.secret_token)
        playlistUrl.searchParams.set("secret_token", playlist.secret_token);

      const playlistResponse = await gmFetch(playlistUrl);
      if (!playlistResponse)
        throw new Error("SoundCloud playlist API returned an empty response");

      let fullPlaylist: SoundCloud.Playlist;
      try {
        fullPlaylist = JSON.parse(playlistResponse) as SoundCloud.Playlist;
      } catch (error) {
        log.error("unable to parse SoundCloud playlist API response", error);
        throw new Error("SoundCloud playlist data is invalid", { cause: error });
      }

      const playlistTracks = fullPlaylist.tracks || [];
      const trackIds = playlistTracks
        .map((track) => track.id)
        .filter((id): id is number => Number.isSafeInteger(id));
      if (!trackIds.length) throw new Error("SoundCloud playlist is empty");
      if (
        fullPlaylist.track_count !== undefined &&
        trackIds.length !== fullPlaylist.track_count
      )
        throw new Error(
          `SoundCloud playlist API returned ${trackIds.length} of ${fullPlaylist.track_count} tracks`,
        );

      const tracksUrl = new URL("/tracks", WIDGET_API);
      tracksUrl.searchParams.set("ids", trackIds.join(","));
      tracksUrl.searchParams.set("playlistId", String(playlist.id));
      tracksUrl.searchParams.set(
        "playlistSecretToken",
        playlist.secret_token || "",
      );
      tracksUrl.searchParams.set("format", "json");
      tracksUrl.searchParams.set("client_id", WIDGET_CLIENT_ID);
      tracksUrl.searchParams.set("app_version", WIDGET_APP_VERSION);

      const tracksResponse = await gmFetch(tracksUrl);
      if (!tracksResponse)
        throw new Error("SoundCloud tracks API returned an empty response");

      let widgetTracks: SoundCloud.Track[];
      try {
        widgetTracks = JSON.parse(tracksResponse) as SoundCloud.Track[];
      } catch (error) {
        log.error("unable to parse SoundCloud tracks API response", error);
        throw new Error("SoundCloud track data is invalid", { cause: error });
      }
      if (!Array.isArray(widgetTracks))
        throw new Error("SoundCloud tracks API returned invalid data");

      const tracksById = new Map<number, SoundCloud.Track>();
      for (const track of widgetTracks)
        if (typeof track.id === "number" && Number.isSafeInteger(track.id))
          tracksById.set(track.id, track);

      const missingIds = trackIds.filter((id) => !tracksById.has(id));
      if (missingIds.length)
        throw new Error(
          `SoundCloud tracks API omitted ${missingIds.length} playlist track(s)`,
        );

      rawTracks = trackIds.map((id, index) => {
        const track = tracksById.get(id);
        if (!track) throw new Error("SoundCloud track data is missing");
        return { ...track, position: index + 1 };
      });
    } else {
      rawTracks = sound?.title ? [sound] : [];
    }

    const tracks = rawTracks.flatMap((track, index) =>
      typeof track.title === "string" && track.title.trim()
        ? [
          {
            position:
              track.position ||
              track.trackNumber ||
              track.track_number ||
              index + 1,
            title: track.title.trim(),
            features: [],
          },
        ]
        : [],
    );
    if (!tracks.length) throw new Error("SoundCloud tracklist not found");

    return { tracks };
  }
}
