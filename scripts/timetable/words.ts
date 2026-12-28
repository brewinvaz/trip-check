const WAYS: Record<string, string> = {
  north: "Northbound",
  south: "Southbound",
  east: "Eastbound",
  west: "Westbound",
};

/** Some names are all capitals: "RONCESVALLES AVE AT QUEEN ST WEST". */
export function calm(name: string): string {
  const tidy = name.replace(/\s+/g, " ").trim();
  if (/[a-z]/.test(tidy)) return tidy;
  return tidy
    .toLowerCase()
    .replace(/(?<=^|[\s\-/(])[a-z]/g, (letter) => letter.toUpperCase())
    .replaceAll(" At ", " at ");
}

/** "Yonge St at King St West - King Station" already belongs to its station. */
export const stopName = (name: string) => calm(name).replace(/ - .+ Station$/, "");

/** "West - 63A Ossington towards Cedarvale Stn via King" is Westbound, to Cedarvale Station. */
export function readSign(sign: string): { way: string; towards: string } {
  const way = /^(\w+) - /.exec(sign)?.[1] ?? "";
  const towards = /\btowards (.+?)(?: via .+)?$/i.exec(sign)?.[1] ?? "";
  return {
    way: WAYS[way.toLowerCase()] ?? "",
    towards: calm(towards.replace(/\bStn\b/gi, "Station")),
  };
}

export const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Where a platform is. Lines 1 and 2 meet at Bloor-Yonge, which each of them calls by one name. */
export function stationOf(platform: string): string {
  const name = platform.replace(/( Station\b| - \w+bound Platform).*$/, "").trim();
  return name === "Bloor" || name === "Yonge" ? "Bloor-Yonge" : name;
}
