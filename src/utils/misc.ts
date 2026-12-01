const types = ["Album", "EP", "Single", "Compilation"];

export function extractHydrationJSON(scriptText: string | null): string | null {
  if (!scriptText) return null;

  const assignmentIndex = scriptText.indexOf("window.__sc_hydration");
  if (assignmentIndex < 0) return null;

  const valueStart = scriptText.indexOf(
    "=",
    assignmentIndex + "window.__sc_hydration".length,
  );
  if (valueStart < 0) return null;

  let start = valueStart + 1;
  while (/\s/.test(scriptText[start] || "")) start++;
  if (scriptText[start] !== "[" && scriptText[start] !== "{") return null;

  const closers: string[] = [];
  let inString = false;
  let escaped = false;

  for (let index = start; index < scriptText.length; index++) {
    const character = scriptText[index];

    if (inString) {
      if (escaped) escaped = false;
      else if (character === "\\") escaped = true;
      else if (character === '"') inString = false;
      continue;
    }

    if (character === '"') {
      inString = true;
    } else if (character === "[") {
      closers.push("]");
    } else if (character === "{") {
      closers.push("}");
    } else if (character === "]" || character === "}") {
      if (closers.pop() !== character) return null;
      if (!closers.length) return scriptText.slice(start, index + 1);
    }
  }

  return null;
}

export function extractReleaseInfoAM(
  html: string,
): Record<string, number> | null {
  const regex = /(\d+)\s+songs,\s+(\d+)\s+minutes/i;
  const match = html.match(regex);

  let songsCount = 0;
  let minutesCount = 0;

  if (match) {
    songsCount = parseInt(match[1], 10);
    minutesCount = parseInt(match[2], 10);
  } else {
    return null;
  }

  return { songsCount, minutesCount };
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function capitalize(str: string) {
  var splitStr = str.toLowerCase().split(" ");
  for (var i = 0; i < splitStr.length; i++) {
    splitStr[i] =
      splitStr[i].charAt(0).toUpperCase() + splitStr[i].substring(1);
  }
  return splitStr.join(" ");
}

export function normalizeType(
  typeStr: string | null | undefined,
): string | null {
  if (!typeStr || !types.includes(typeStr)) return null;
  if (typeStr === "Album") return "LP";
  return typeStr;
}

// removing parameters from urls
export function clearURL(inputUrl: string): string {
  try {
    const url = new URL(inputUrl);
    url.search = "";

    return url.toString();
  } catch (e) {
    return inputUrl;
  }
}
