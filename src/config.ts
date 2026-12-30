interface BaseField {
  name: string;
  description: string;
  url?: string;
}

interface InputField extends BaseField {
  type: "input";
  dataType: "text" | "secret" | "resolution" | "number";
  value: string | number | null;
  min?: number;
  max?: number;
  step?: number;
}

interface SliderField extends BaseField {
  type: "slider";
  dataType: "percent" | "megabytes" | "number";
  value: number;
  min: number;
  max: number;
  step: number;
}

interface ToggleField extends BaseField {
  type: "toggle";
  value: boolean;
}

type ConfigField = InputField | SliderField | ToggleField;

interface ConfigOption {
  name: string;
  description: string;
  fields: Record<string, ConfigField>;
}

interface Module {
  name: string;
  description: string;
  open?: boolean;
  options: Record<string, ConfigOption>;
}

interface ConfigModel {
  storageKey: string;
  modules: Record<string, Module>;
}

export const Config: ConfigModel = {
  storageKey: "waotyutil.settings",
  modules: {
    general: {
      name: "General",
      description: "Various improvements for general aspects of website.",
      open: true,
      options: {
        reviews: {
          name: "Reviews",
          description:
            "Various improvements for reviews and review sections under albums.",
          fields: {
            filter: {
              name: "Filter",
              description: "Hide reviews using custom inline filter language.",
              url: "https://by.woid.im/waotyutil/docs/article/reviewFilter",
              type: "input",
              dataType: "text",
              value: null,
            },
          },
        },
      },
    },
    appearance: {
      name: "Appearance",
      description: "Various improvements for website appearance.",
      open: false,
      options: {
        reimagined: {
          name: "Reimagined",
          description: "",
          fields: {
            isEnabled: {
              name: "Reimagined UI (experimental)",
              description: "Toggle the Reimagined UI stylesheet. Experimental. Works only with BetterAOTY's 'Redesigned interface' feature.",
              type: "toggle",
              value: false,
            },
          },
        },
        snow: {
          name: "Snow",
          description: "Falling snow across the page.",
          fields: {
            snowEnabled: {
              name: "Enable Snow",
              description: "",
              type: "toggle",
              value: false,
            },
            snowSpeed: {
              name: "Snow Speed",
              description: "Snowfall speed multiplier.",
              type: "slider",
              dataType: "number",
              value: 1,
              min: 0.5,
              max: 3,
              step: 0.1,
            },
            snowAmount: {
              name: "Snowflakes Amount",
              description: "Number of snowflakes on screen.",
              type: "slider",
              dataType: "number",
              value: 30,
              min: 20,
              max: 300,
              step: 5,
            },
            snowSize: {
              name: "Snowflakes Size",
              description: "Snowflake size multiplier.",
              type: "slider",
              dataType: "number",
              value: 1,
              min: 0.5,
              max: 2.5,
              step: 0.1,
            },
          },
        },
        vibes: {
          name: "Vibes",
          description: "Apply visual effects based on album vibe tags.",
          fields: {
            vibesEnabled: {
              name: "Enable vibe effects",
              description: "Apply effects for supported album vibe tags.",
              type: "toggle",
              value: false,
            },
            vibesNoiseIntensity: {
              name: "Noise intensity (%)",
              description: "Opacity of the grain effect for the noisy tag.",
              type: "slider",
              dataType: "number",
              value: 8,
              min: 0,
              max: 30,
              step: 1,
            },
            vibesNoiseScale: {
              name: "Grain size",
              description: "Size of the repeating grain texture.",
              type: "slider",
              dataType: "number",
              value: 180,
              min: 80,
              max: 320,
              step: 20,
            },
          },
        },
      }
    },
    contributor: {
      name: "Contributor",
      description: "Enhancements and features for website contributors.",
      options: {
        betterCovers: {
          name: "Better Covers",
          description:
            "Improved cover add screen, add covers from direct link to image + auto compression and conversion.",
          fields: {
            quality: {
              name: "Compression Quality",
              description: "JPEG compression percent",
              type: "slider",
              dataType: "percent",
              value: 0.92,
              min: 10,
              max: 100,
              step: 1,
            },
            maxSize: {
              name: "Image Resolution",
              description: "Cover image output maximum size (in pixels)",
              type: "input",
              dataType: "resolution",
              value: 2000,
              min: 500,
              max: 5000,
              step: 50,
            },
            targetBytes: {
              name: "Target Max File Size",
              description: "Maximum file size in MB (from 50 KB to 2 MB)",
              type: "slider",
              dataType: "megabytes",
              value: 2,
              min: 0.05,
              max: 2,
              step: 0.05,
            },
          },
        },
      },
    },
    api: {
      name: "API",
      description: "no description",
      options: {
        discogsAPI: {
          name: "Discogs API",
          description: "Discogs API credentials.",
          fields: {
            discogs_consumer_key: {
              name: "Consumer Key",
              description: "Discogs application consumer key",
              type: "input",
              dataType: "secret",
              value: null,
            },
            discogs_consumer_secret: {
              name: "Consumer Secret",
              description: "Discogs application consumer secret",
              type: "input",
              dataType: "secret",
              value: null,
            },
            discogs_token: {
              name: "API Token",
              description: "Discogs API personal access token",
              url: "https://www.discogs.com/settings/developers",
              type: "input",
              dataType: "secret",
              value: null,
            },
          },
        },
        spotifyAPI: {
          name: "Spotify API",
          description: "Spotify API credentials.",
          fields: {
            spotify_client_id: {
              name: "Client ID",
              description: "Spotify API Client ID",
              type: "input",
              dataType: "secret",
              value: null,
            },
            spotify_client_secret: {
              name: "Client Secret",
              description: "Spotify API Client Secret",
              type: "input",
              dataType: "secret",
              value: null,
            },
          },
        },
      },
    },
  },
};
