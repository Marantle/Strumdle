import { shortGame } from "../lib/guess/games";
import type { GuessResult } from "../lib/guess/match";
import { cn } from "../lib/utils";

export type GuessEntry = { text: string } & Omit<GuessResult, "correct">;

interface GuessListProps {
  guesses: GuessEntry[];
  maxGuesses: number;
  solved: boolean;
  showGame: boolean;
}

export default function GuessList({ guesses, maxGuesses, solved, showGame }: GuessListProps) {
  if (guesses.length === 0) return null;

  return (
    <div className="w-full max-w-md mx-auto space-y-1">
      {guesses.map((guess, i) => {
        const isCorrect = solved && i === guesses.length - 1;
        return (
          <div
            key={i}
            data-testid="guess-entry"
            className={`flex items-center gap-2 text-sm px-3 py-1.5 rounded-md ${
              isCorrect ? "bg-green-500/15" : "bg-muted/30"
            }`}
          >
            <span className="text-muted-foreground text-xs font-mono w-4">
              {i + 1}.
            </span>
            <span className={isCorrect ? "text-green-500 font-medium" : "text-destructive"}>
              {guess.text}
            </span>
            {showGame && !isCorrect && guess.game && (
              <span
                data-testid="guess-game"
                className={cn(
                  "ml-auto text-xs px-1.5 py-0.5 rounded",
                  guess.gameMatch ? "text-blue-400 bg-blue-400/10" : "text-muted-foreground line-through",
                )}
                title={guess.gameMatch ? "Right Guitar Hero game" : "Wrong Guitar Hero game"}
              >
                {shortGame(guess.game)}
              </span>
            )}
          </div>
        );
      })}
      {guesses.length < maxGuesses && !solved && (
        <div className="text-xs text-muted-foreground text-center">
          {maxGuesses - guesses.length} guesses remaining
        </div>
      )}
    </div>
  );
}
