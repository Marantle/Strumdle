import { GAME_ORDER, shortGame, type GameHint } from "../lib/guess/games";
import { cn } from "../lib/utils";

const STATE_CLASS = {
  found: "bg-blue-400/20 text-blue-400",
  out: "bg-muted/20 text-muted-foreground/40 line-through",
  open: "bg-muted/40 text-foreground",
};

export default function GameStrip({ hint }: { hint: GameHint }) {
  if (!hint.found && hint.ruledOut.size === 0) return null;
  return (
    <div data-testid="game-strip" className="flex w-full gap-1">
      {GAME_ORDER.map((game) => {
        const state = hint.found === game ? "found" : hint.found || hint.ruledOut.has(game) ? "out" : "open";
        return (
          <span
            key={game}
            data-state={state}
            title={game}
            className={cn("flex-1 rounded py-1 text-center text-[10px] font-semibold tracking-tight", STATE_CLASS[state])}
          >
            {shortGame(game)}
          </span>
        );
      })}
    </div>
  );
}
