import { formatDate } from "../utils/date";
import { gmFetch } from "../utils/http";
import { Logger } from "../utils/logger";

const log = new Logger("providers.metal-archives");
const parser = new DOMParser();

export class MetalArchives implements MusicProvider {
  url: string;
  pattern: RegExp =
    /^https?:\/\/(?:www\.)?metal-archives\.com\/albums\/[^/?#]+\/[^/?#]+\/\d+\/?(?:[?#].*)?$/i;

  constructor(url: string) {
    this.url = url;
  }

  canHandle(): boolean {
    return this.pattern.test(this.url);
  }

  async getAPIUrl(): Promise<string> {
    return this.url;
  }

  private async fetchAlbumPage(): Promise<Document> {
    const url = await this.getAPIUrl();
    log.debug("fetching:", url);

    const response = await gmFetch(url);
    if (!response) throw new Error("Metal Archives returned an empty response");

    return parser.parseFromString(response, "text/html");
  }

  private getMetadata(doc: Document, label: string): string | null {
    for (const term of doc.querySelectorAll("dt")) {
      if (term.textContent?.trim().replace(/:$/, "").toLowerCase() !== label) {
        continue;
      }

      const value = term.nextElementSibling?.textContent?.trim();
      if (value) return value;
    }

    return null;
  }

  async parseData(): Promise<ReleaseData> {
    const doc = await this.fetchAlbumPage();
    const title =
      doc.querySelector("#album_info h1.album_name, h1.album_name")
        ?.textContent?.trim() ||
      doc
        .querySelector('meta[property="og:title"]')
        ?.getAttribute("content")
        ?.replace(/\s*-\s*Encyclopaedia Metallum.*$/i, "")
        .trim();

    if (!title) throw new Error("Metal Archives release title not found");

    const rawType = this.getMetadata(doc, "type")?.toLowerCase();
    let type: string | null = null;

    if (rawType?.includes("compilation")) type = "Compilation";
    else if (rawType === "single") type = "Single";
    else if (rawType === "ep") type = "EP";
    else if (rawType?.includes("full-length")) type = "LP";
    else if (rawType?.includes("demo")) type = "Demo";

    const rawDate = this.getMetadata(doc, "release date")?.replace(
      /(\d)(st|nd|rd|th)\b/gi,
      "$1",
    );

    return {
      title,
      type,
      date: rawDate ? formatDate(rawDate) || null : null,
      url: this.url,
    };
  }

  async parseTracklist(): Promise<ReleaseTracklist> {
    const doc = await this.fetchAlbumPage();
    const rows = doc.querySelectorAll<HTMLTableRowElement>(
      "#tracklist tr, table.table_lyrics tr",
    );
    const tracks = [...rows].flatMap((row, index) => {
      const cells = [...row.querySelectorAll("td")];
      if (cells.length < 2) return [];

      const title =
        cells[1].querySelector("a")?.textContent?.trim() ||
        cells[1].textContent?.trim();
      if (!title) return [];

      const position = Number.parseInt(cells[0].textContent || "", 10);
      return [
        {
          position: Number.isFinite(position) ? position : index + 1,
          title,
          features: [],
        },
      ];
    });

    if (!tracks.length) throw new Error("Metal Archives tracklist not found");
    return { tracks };
  }
}
