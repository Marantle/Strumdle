/**
 * Convert tick-based raw parsed chart data into millisecond-based output,
 * and extract fixed-length clips for the game.
 */

import type {
  PublicClipData,
  BeatLine,
  TempoEvent,
  NoteEvent,
  Lane,
  TrackName,
} from '../../src/types.ts';
import type { RawParsedChart } from './chartParser.ts';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ParsedChart {
  song: { title: string; artist: string; charter?: string; year?: number };
  track: TrackName;
  durationMs: number;
  tempos: TempoEvent[];
  beats: BeatLine[];
  notes: NoteEvent[];
}

// ---------------------------------------------------------------------------
// Tick → millisecond conversion
// ---------------------------------------------------------------------------

/**
 * Convert a tick position to a millisecond timestamp by accumulating tempo
 * changes from the tempo map.
 *
 * @param tick        The target tick to convert.
 * @param tempoMap    Sorted array of tempo events (tick + bpm).
 * @param resolution  Ticks per quarter note (from the [Song] section).
 * @returns           The corresponding time in milliseconds (rounded).
 */
export function ticksToMs(
  tick: number,
  tempoMap: { tick: number; bpm: number }[],
  resolution: number,
): number {
  let ms = 0;
  let lastTick = 0;
  let lastBpm = 120;

  for (const event of tempoMap) {
    if (event.tick >= tick) break;
    ms += ((event.tick - lastTick) / resolution) * (60_000 / lastBpm);
    lastTick = event.tick;
    lastBpm = event.bpm;
  }

  ms += ((tick - lastTick) / resolution) * (60_000 / lastBpm);
  return Math.round(ms);
}

// ---------------------------------------------------------------------------
// Normalize: ticks → ms
// ---------------------------------------------------------------------------

/**
 * Convert a RawParsedChart (tick-based) into a ParsedChart (ms-based).
 *
 * @param raw    The tick-based intermediate representation from chartParser.
 * @param track  The track name to embed in the output.
 * @returns      A fully ms-based ParsedChart.
 */
export function normalize(raw: RawParsedChart, track: TrackName): ParsedChart {
  const { syncTrack, resolution } = raw;

  // Convert tempo events to ms
  const tempos: TempoEvent[] = syncTrack.map((t) => ({
    timeMs: ticksToMs(t.tick, syncTrack, resolution),
    bpm: t.bpm,
  }));

  // Convert note events to ms
  const notes: NoteEvent[] = raw.notes.map((n) => {
    const timeMs = ticksToMs(n.tick, syncTrack, resolution);
    const endMs = ticksToMs(n.tick + n.sustainTicks, syncTrack, resolution);
    return {
      timeMs,
      lane: n.lane as Lane,
      lengthMs: endMs - timeMs,
    };
  });

  let lastTick = 0;
  for (const n of raw.notes) lastTick = Math.max(lastTick, n.tick + n.sustainTicks);
  const beats = beatGrid(raw, lastTick + resolution * 8);

  // Duration is the latest note end or the last note start, whichever is greater
  let durationMs = 0;
  for (const n of notes) {
    const end = n.timeMs + n.lengthMs;
    if (end > durationMs) durationMs = end;
  }

  return {
    song: raw.song,
    track,
    durationMs,
    tempos,
    beats,
    notes,
  };
}

/**
 * One line per beat up to endTick. A beat is one denominator note, so 6/8
 * gets six lines a bar. Bars restart wherever the time signature changes.
 */
function beatGrid(raw: RawParsedChart, endTick: number): BeatLine[] {
  const { syncTrack, resolution } = raw;
  const sigs = raw.timeSignatures.length && raw.timeSignatures[0].tick === 0
    ? raw.timeSignatures
    : [{ tick: 0, numerator: 4, denominator: 4 }, ...raw.timeSignatures];

  const beats: BeatLine[] = [];
  sigs.forEach((sig, i) => {
    const segmentEnd = sigs[i + 1]?.tick ?? endTick;
    const beatTicks = (resolution * 4) / sig.denominator;
    for (let n = 0, tick = sig.tick; tick < segmentEnd; n++, tick = sig.tick + n * beatTicks) {
      beats.push({
        timeMs: ticksToMs(tick, syncTrack, resolution),
        downbeat: n % sig.numerator === 0,
      });
    }
  });
  return beats;
}

// ---------------------------------------------------------------------------
// Clip extraction
// ---------------------------------------------------------------------------

const CLIP_DURATION_MS = 15_000; // 15 seconds of content to support multiple guesses
const CLIP_OFFSET_MS = 1_000; // Add 1 second of empty space at the start

/**
 * Extract a 5-second clip from a parsed chart starting at the given offset.
 *
 * @param parsed   The full ms-based parsed chart.
 * @param startMs  The start time of the clip window (in ms).
 * @returns        A PublicClipData object with times relative to clip start.
 */
export function sliceClip(parsed: ParsedChart, startMs: number): PublicClipData {
  // Snap startMs forward to the first note in the window so there's no
  // silence beyond the CLIP_OFFSET_MS lead-in.
  const firstNote = parsed.notes.find((n) => n.timeMs >= startMs);
  if (firstNote && firstNote.timeMs > startMs) {
    startMs = firstNote.timeMs;
  }

  const endMs = startMs + CLIP_DURATION_MS;

  // --- Notes within the clip ---
  const clipNotes: NoteEvent[] = [];
  for (const n of parsed.notes) {
    if (n.timeMs >= startMs && n.timeMs < endMs) {
      const shiftedTime = n.timeMs - startMs + CLIP_OFFSET_MS;
      const truncatedLength = Math.min(n.lengthMs, endMs - n.timeMs);
      clipNotes.push({
        timeMs: shiftedTime,
        lane: n.lane,
        lengthMs: truncatedLength,
      });
    }
  }

  const clipBeats = parsed.beats
    .filter((b) => b.timeMs >= startMs - CLIP_OFFSET_MS && b.timeMs < endMs)
    .map((b) => ({ timeMs: b.timeMs - startMs + CLIP_OFFSET_MS, downbeat: b.downbeat }));

  return {
    track: parsed.track,
    clipStartMs: 0,
    clipEndMs: CLIP_DURATION_MS + CLIP_OFFSET_MS,
    beats: clipBeats,
    notes: clipNotes,
  };
}
