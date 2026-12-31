import { useState, useEffect } from "react";
import { Button } from "./ui/button";

// Bump this string whenever new features ship that returning users should know about.
// Format: "YYYY-MM-DD" matching the deploy date.
const CURRENT_VERSION = "2026-12-31";

const WELCOME_KEY = "strumdle-welcome-seen";
const SEEN_KEY = "strumdle-whats-new-seen";

const UPDATES: { version: string; items: string[] }[] = [
  {
    version: "2026-12-31",
    items: [
      "Hints! Each wrong guess shows which Guitar Hero game it's from, and a strip crosses out the games you've ruled out. Don't want them? Untick Hints next to the lane instruments.",
      "Search finds songs by title, artist or game, like \"gh3\" or \"world tour\". Click the search box to see every song.",
      "The beat lines on the highway now follow each song's own tempo. Before, every song got lines at 120 BPM, so they drifted on faster and slower songs. Thick lines start a bar.",
    ],
  },
  {
    version: "2026-04-12",
    items: [
      "Fixed Chrome on desktop share button opening a share dialog instead of copying a shareable text.",
      "Fixed a bug that let you guess more than 6 times, such results are now treated as failures.",
    ],
  },
  {
    version: "2026-04-01",
    items: [
      "Added coloring to the past challenges menu to show how well you have solved each puzzle.",
    ],
  },
  {
    version: "2026-03-19",
    items: [
      "Added Guitar Hero: Aerosmith and Guitar Hero: Metallica to the song and challenge lists!",
      "Fixed a potential issue of the Guitar sounds not playing on IOS Safari due to no .ogg support",
    ],
  },
  {
    version: "2026-03-18",
    items: [
      "Today, and in the future, some songs will have a non-zero start time and start in middle of the song. So pay attention to the timer at top right of the highway, which shows the current position in the song!",
      "For songs starting at the beginning, the start time is chosen as the first part of the song with notes so noteless part will be skipped, the top right timer should be accurate to the real song."
    ],

  },
  {
    version: "2026-03-15",
    items: [
      "Past challenges are now playable. Visit any previous day via the grid in the results modal.",
      "Results modal shows a grid of all past challenges with your solve status"
    ],

  }
];

function getLastSeen(): string | null {
  try {
    const welcomeSeen = localStorage.getItem(WELCOME_KEY);
    if (!welcomeSeen) return null; // null = first-timer, don't show
    return localStorage.getItem(SEEN_KEY) ?? ""; // "" = returning, never seen whats-new
  } catch {
    return null;
  }
}

export default function WhatsNewModal() {
  const [visible, setVisible] = useState(false);
  const lastSeen = getLastSeen();
  // null = first-timer (don't show); "" = never seen (show all); version string = show newer only
  const [show, setShow] = useState(() => lastSeen !== null && lastSeen < CURRENT_VERSION);
  const newUpdates = UPDATES.filter((u) => lastSeen === "" || u.version > (lastSeen ?? ""));
  const oldUpdates = UPDATES.filter((u) => lastSeen !== "" && u.version <= (lastSeen ?? ""));
  const [oldOpen, setOldOpen] = useState(false);

  useEffect(() => {
    if (show) {
      requestAnimationFrame(() => setVisible(true));
    }
  }, [show]);

  const handleDismiss = () => {
    setVisible(false);
    setTimeout(() => setShow(false), 300);
    try {
      localStorage.setItem(SEEN_KEY, CURRENT_VERSION);
    } catch { /* ignore */ }
  };

  if (!show) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 transition-all duration-300 ${visible ? "bg-black/60 backdrop-blur-sm" : "bg-black/0"
        }`}
      onClick={handleDismiss}
    >
      <div
        className={`relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-sm overflow-y-auto max-h-[90vh] transition-all duration-500 ${visible ? "opacity-100" : "opacity-0"
          }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={handleDismiss}
          className="absolute top-3 right-3 text-muted-foreground hover:text-foreground transition-colors text-xl leading-none w-8 h-8 flex items-center justify-center rounded-full hover:bg-muted"
        >
          &times;
        </button>

        {/* Header */}
        <div className="px-6 pt-8 pb-4 text-center">
          <div className="text-4xl mb-2">🆕</div>
          <h2 className="text-xl font-bold tracking-tight">What&apos;s New</h2>
          <p className="text-xs text-muted-foreground mt-1">Updates have happened</p>
        </div>

        {/* New updates */}
        <div className="px-6 pb-4 space-y-4">
          {newUpdates.map((update) => (
            <div key={update.version}>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest mb-2">
                {update.version}
              </p>
              <ul className="space-y-2">
                {update.items.map((item, i) => (
                  <li key={i} className="flex gap-2 text-sm text-muted-foreground">
                    <span className="text-foreground mt-0.5">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Older updates — collapsible */}
        {oldUpdates.length > 0 && (
          <div className="px-6 pb-4 border-t border-border/50 pt-3">
            <button
              onClick={() => setOldOpen((o) => !o)}
              className="w-full flex items-center justify-between text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <span>Older updates</span>
              <span>{oldOpen ? "▲" : "▼"}</span>
            </button>
            {oldOpen && (
              <div className="mt-3 space-y-4">
                {oldUpdates.map((update) => (
                  <div key={update.version}>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest mb-2">
                      {update.version}
                    </p>
                    <ul className="space-y-2">
                      {update.items.map((item, i) => (
                        <li key={i} className="flex gap-2 text-sm text-muted-foreground">
                          <span className="text-foreground mt-0.5">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CTA */}
        <div className="px-6 pb-6 pt-2">
          <Button onClick={handleDismiss} className="w-full" size="lg">
            Got it
          </Button>
        </div>
      </div>
    </div>
  );
}
