namespace MusicBrainz {
  interface ArtistCredit {
    name?: string;
    artist?: { name?: string };
  }

  interface Track {
    number?: string;
    title?: string;
    recording?: { "artist-credit"?: ArtistCredit[] };
  }

  interface Release {
    id?: string;
    title?: string;
    date?: string;
    "artist-credit"?: ArtistCredit[];
    "release-group"?: {
      "primary-type"?: string;
      "secondary-types"?: string[];
    };
    media?: { tracks?: Track[] }[];
  }

  interface ReleaseGroup {
    releases?: { id?: string }[];
  }
}

namespace Deezer {
  interface Track {
    title?: string;
    track_position?: number;
    artist?: { name?: string };
    contributors?: { name?: string }[];
  }

  interface Album {
    title?: string;
    release_date?: string;
    record_type?: string;
    tracks?: { data?: Track[] };
  }

  interface TrackData extends Track {
    album?: { id?: number };
  }
}

namespace AppleMusic {
  interface LookupItem {
    wrapperType?: string;
    collectionName?: string;
    trackName?: string;
    artistName?: string;
    releaseDate?: string;
    collectionType?: string;
    trackCount?: number;
  }

  interface LookupResponse {
    results?: LookupItem[];
  }

}

namespace Bandcamp {
  interface JsonLdRelease {
    datePublished?: string;
    albumRelease?: { datePublished?: string }[];
    [key: string]: unknown;
  }

  interface Track {
    track_num?: number;
    title?: string;
  }

  interface TracklistData {
    trackinfo?: Track[];
  }
}

namespace Discogs {
  interface Track {
    type_?: string;
    title?: string;
    position?: string;
    artists?: { name?: string }[];
  }

  interface Release {
    title?: string;
    released?: string;
    formats?: { name?: string; descriptions?: string[] }[];
    tracklist?: Track[];
  }
}

namespace Qobuz {
  interface Track {
    title?: string;
    track_number?: number;
  }

  interface Album {
    title?: string;
    release_type?: string;
    release_date_original?: string;
    tracks?: { items?: Track[] };
    status?: string;
    message?: string;
  }
}

namespace SoundCloud {
  interface Track {
    id?: number;
    title?: string;
    position?: number;
    trackNumber?: number;
    track_number?: number;
  }

  interface Playlist {
    id?: number;
    secret_token?: string | null;
    track_count?: number;
    tracks?: Track[];
  }

  interface Hydration {
    hydratable?: string;
    data?: Playlist & Track;
  }
}

namespace Spotify {
  interface Track {
    name?: string;
    title?: string;
    uri?: string;
    track?: Track;
    track_number?: number;
    trackNumber?: number;
    position?: number;
  }
}

type MusicPageProvider = "Qobuz" | "TIDAL";

type ProviderKey =
  | "apple-music"
  | "bandcamp"
  | "deezer"
  | "discogs"
  | "metal-archives"
  | "musicbrainz"
  | "qobuz"
  | "soundcloud"
  | "spotify"
  | "tidal";

interface ProviderService {
  parse: (url: string, status: HTMLElement) => Promise<void> | void;
}

interface ProviderConfig {
  name: string;
  pattern: RegExp;
  service: ProviderService;
}

interface MusicPageData {
  title: string | null;
  date: string | null;
  tracks: ReleaseTrack[] | null;
}

interface MusicProvider {
  url: string;
  pattern: RegExp;

  canHandle(): boolean;
  getAPIUrl?(): Promise<string>;

  parseData(): Promise<ReleaseData>;
  parseTracklist(): Promise<ReleaseTracklist>;
}

interface ReleaseData {
  title: string;
  type: string | null;
  date: string | null;
  url: string;
}

interface ReleaseTrack {
  position: number;
  title: string;
  features: string[];
}

interface ReleaseTracklist {
  tracks: ReleaseTrack[];
}
