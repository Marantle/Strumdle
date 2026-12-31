// Release order, also the order of the game strip. aliases are what people
// type; "metallica" and "aerosmith" alone are left out, those searches are
// usually for the band.
const GAMES = [
  { name: "Guitar Hero", short: "GH1", aliases: ["gh1", "guitar hero 1"] },
  { name: "Guitar Hero II", short: "GH2", aliases: ["gh2", "guitar hero 2"] },
  { name: "Guitar Hero III", short: "GH3", aliases: ["gh3", "guitar hero 3", "legends of rock", "gh3 legends of rock"] },
  { name: "Guitar Hero: Aerosmith", short: "GH:A", aliases: ["gha", "gh aerosmith"] },
  { name: "Guitar Hero: World Tour", short: "GH:WT", aliases: ["ghwt", "gh4", "guitar hero 4", "world tour", "gh world tour"] },
  { name: "Guitar Hero: Metallica", short: "GH:M", aliases: ["ghm", "gh metallica"] },
  { name: "Guitar Hero 5", short: "GH5", aliases: ["gh5"] },
];

export const GAME_ORDER = GAMES.map((g) => g.name);

const SHORT_BY_NAME = new Map(GAMES.map((g) => [g.name, g.short]));

export function shortGame(game: string): string {
  return SHORT_BY_NAME.get(game) ?? game;
}

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

const GAME_BY_NAME = new Map(
  GAMES.flatMap((g) => [g.name, g.short, ...g.aliases].map((name) => [squash(name), g.name] as const)),
);

/** The game a search query names, like "gh3" or "world tour", if any. */
export function gameFromQuery(query: string): string | undefined {
  return GAME_BY_NAME.get(squash(query));
}

export interface GameHint {
  found?: string;
  ruledOut: Set<string>;
}

export function buildGameHint(guesses: { game?: string; gameMatch: boolean }[]): GameHint {
  const hint: GameHint = { ruledOut: new Set() };
  for (const { game, gameMatch } of guesses) {
    if (!game) continue;
    if (gameMatch) hint.found = game;
    else hint.ruledOut.add(game);
  }
  return hint;
}
