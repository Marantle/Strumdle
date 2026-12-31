import { useState, useRef, useEffect, useMemo, useCallback, memo } from "react";
import Fuse from "fuse.js";
import { Search } from "lucide-react";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { useChallengeContext } from "../context/ChallengeContext";
import { gameFromQuery, shortGame } from "../lib/guess/games";
import { normalizeTitle } from "../lib/guess/normalize";
import type { SongListEntry } from "../types";
import { cn } from "../lib/utils";

interface GuessInputProps {
  onGuess: (guess: string) => void;
  onSkip: () => void;
  disabled: boolean;
  attemptsLeft: number;
  guessed: string[];
}

const MAX_RESULTS = 8;

// Memoised, so moving the selection through the full list only re-renders two rows
const SuggestionRow = memo(function SuggestionRow({
  song,
  index,
  selected,
  guessed,
  onPick,
  onHover,
}: {
  song: SongListEntry;
  index: number;
  selected: boolean;
  guessed: boolean;
  onPick: (index: number) => void;
  onHover: (index: number) => void;
}) {
  return (
    <li
      aria-disabled={guessed}
      aria-selected={selected}
      className={cn(
        "flex items-center gap-3 px-3 py-2",
        guessed ? "cursor-not-allowed opacity-40" : "cursor-pointer",
        selected && !guessed && "bg-white/10",
      )}
      onClick={() => onPick(index)}
      onMouseEnter={() => onHover(index)}
    >
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{song.title}</div>
        <div className="truncate text-xs text-muted-foreground">
          {song.artist}
          <span className="mx-1.5 opacity-50">·</span>
          {shortGame(song.game)}
        </div>
      </div>
      {guessed && <span className="shrink-0 text-[10px] uppercase tracking-wider text-muted-foreground">Guessed</span>}
    </li>
  );
});

export default function GuessInput({ onGuess, onSkip, disabled, attemptsLeft, guessed }: GuessInputProps) {
  const { songList } = useChallengeContext();
  const [value, setValue] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const fuse = useMemo(
    () =>
      new Fuse(songList, {
        keys: [
          { name: "title", weight: 3 },
          { name: "artist", weight: 2 },
          { name: "game", weight: 1 },
        ],
        threshold: 0.35,
        ignoreLocation: true,
      }),
    [songList],
  );

  const allSongs = useMemo(() => [...songList].sort((a, b) => a.title.localeCompare(b.title)), [songList]);

  const guessedSongs = useMemo(() => {
    const keys = new Set(guessed.map(normalizeTitle));
    return new Set(songList.filter((s) => keys.has(normalizeTitle(s.title))));
  }, [songList, guessed]);

  const suggestions = useMemo(() => {
    const query = value.trim().toLowerCase();
    if (!query) return allSongs;
    const game = gameFromQuery(query);
    if (game) return allSongs.filter((s) => s.game === game);
    // Fuse ranks "sad" inside a long title above a title that starts with it
    const rank = (s: SongListEntry) => (s.title.toLowerCase().startsWith(query) ? 0 : 1);
    return fuse
      .search(query, { limit: 40 })
      .map((r) => r.item)
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, MAX_RESULTS);
  }, [fuse, value, allSongs]);


  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const reset = useCallback(() => {
    setValue("");
    setShowSuggestions(false);
    setSelectedIndex(-1);
  }, []);

  const submit = useCallback(
    (song: SongListEntry) => {
      if (guessedSongs.has(song)) return;
      onGuess(song.title);
      reset();
    },
    [guessedSongs, onGuess, reset],
  );
  const pickAt = useCallback((i: number) => submit(suggestions[i]), [submit, suggestions]);

  const picked = selectedIndex >= 0 ? suggestions[selectedIndex] : suggestions.length === 1 ? suggestions[0] : undefined;
  const canGuess = picked !== undefined && !guessedSongs.has(picked);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (picked) {
      submit(picked);
      return;
    }
    reset();
    onSkip();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
      setSelectedIndex(-1);
    }
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder={disabled ? "Game over" : `Guess the song (${attemptsLeft} left)...`}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setShowSuggestions(true);
              setSelectedIndex(-1);
            }}
            onFocus={() => setShowSuggestions(true)}
            onClick={() => setShowSuggestions(true)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            autoComplete="off"
            className="h-11 pl-9 text-base md:text-sm"
          />
        </div>
        <Button
          type="submit"
          disabled={disabled || (picked !== undefined && !canGuess)}
          variant={canGuess ? "default" : "outline"}
          className="h-11 min-w-20 px-4"
        >
          {canGuess ? "Guess" : "Skip"}
        </Button>
      </form>

      {showSuggestions && !disabled && (
        <ul className="absolute bottom-full left-0 right-0 z-50 mb-2 max-h-80 md:bottom-auto md:top-full md:mb-0 md:mt-2 overflow-y-auto rounded-xl border border-white/10 bg-popover/95 py-1 shadow-2xl backdrop-blur">
          {suggestions.length === 0 && (
            <li className="px-3 py-3 text-sm text-muted-foreground" aria-disabled>
              No song matches "{value.trim()}"
            </li>
          )}
          {suggestions.map((song, i) => (
            <SuggestionRow
              key={`${song.title}-${song.artist}`}
              song={song}
              index={i}
              selected={i === selectedIndex}
              guessed={guessedSongs.has(song)}
              onPick={pickAt}
              onHover={setSelectedIndex}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
