import gameStats from "@/data/gameStats.json";

export type MatchVideo = {
  label: string;
  url: string;
};

/** Successful back-to-goal duels where the striker held the ball up. */
export type BackToGoalDuels = {
  heldOff: number;
  /** Detailed breakdown (Fest matches): all duels, split into won (heldOff), neutral and lost. */
  total?: number;
  neutral?: number;
  lost?: number;
  /** Duels that led to a vertical pass / key pass. */
  verticalPasses?: number;
  keyPasses?: number;
  videoLink?: string;
  /** Clips per duel outcome. */
  wonVideoLink?: string;
  neutralVideoLink?: string;
  lostVideoLink?: string;
};

/** "Ações ofensivas" — passing and 1v1 duels in one card. */
export type OffensiveActions = {
  passes: {
    completed: number;
    incomplete: number;
    finalThirdCompleted: number;
    finalThirdIncomplete: number;
    videoLink?: string;
  };
  duels1v1: {
    won: number;
    lost: number;
    /** 1v1 duels that generated a shot. */
    shots: number;
    videoLink?: string;
  };
  videoLink?: string;
};

export type BackToGoalPlay = {
  verticalPasses: number;
  keyPasses: number;
  completed: number;
  incomplete: number;
  /** Optional direction note, e.g. "Only 1 forward — rest backwards". */
  note?: string;
  videoLink?: string;
};

/** 1v1 situations that turned into shots. */
export type OneVoneFinishing = {
  shots: number;
  duelsWon: number;
  /** Total 1v1 duels attempted. */
  total?: number;
  goals: number;
  videoLink?: string;
};

/** 1v1 offensive duels judged by play outcome. */
export type Duels1v1 = {
  total: number;
  positive: number;
  negative: number;
  /** Duels that ended in a goal. */
  goals: number;
  /** Positive plays where the duel progressed the attack and ended in a goal. */
  progressedToGoal?: number;
  /** Positive plays won but without progression afterwards. */
  wonNoProgression?: number;
  videoLink?: string;
};

/** "Movimentos de ruptura" — off-ball runs in behind the defensive line. */
export type RunsInBehind = {
  runs: number;
  received: number;
  shots: number;
  goals: number;
  videoLink?: string;
};

export type Passing = {
  finalThird: number;
  intoBox: number;
  videoLink?: string;
};

export type Finishing = {
  shots: number;
  onTarget: number;
  goals?: number;
  offTarget: number;
  /** Left out when shots are only split into accurate / inaccurate (Fest matches). */
  blocked?: number;
  woodwork?: number;
  videoLink?: string;
};

export type MatchStats = {
  id: string;
  label: string;
  shortLabel: string;
  logo?: string;
  /** Tournament the match belongs to, e.g. "Fest" — grouped and highlighted in the switcher. */
  event?: string;
  /** Minutes played, when shorter than a full match. */
  minutes?: number;
  /** How the minutes were played, e.g. "45 + 33". */
  minutesDetail?: string;
  backToGoalDuels?: BackToGoalDuels | null;
  backToGoalPlay?: BackToGoalPlay | null;
  oneVoneFinishing?: OneVoneFinishing | null;
  duels1v1?: Duels1v1 | null;
  runsInBehind?: RunsInBehind | null;
  passing?: Passing | null;
  offensiveActions?: OffensiveActions | null;
  finishing?: Finishing | null;
  videos?: MatchVideo[];
  /** Numbers projected to a full match from the minutes played. */
  projected?: boolean;
  /** Set on a combined view (e.g. Fest): how many matches were added up. */
  games?: number;
  /** Matches behind a combined view, for the PDF header. */
  fixtures?: Fixture[];
};

export type Fixture = { id: string; shortLabel: string; logo?: string; minutes?: number };

export type StatsReport = {
  meta: {
    title: string;
    subtitle: string;
    session: string;
  };
  player: {
    name: string;
    club: string;
    clubLogo?: string;
    photo: string;
  };
  matches: MatchStats[];
};

export type GameStats = {
  meta: StatsReport["meta"] & { fileSlug: string };
  player: StatsReport["player"];
  opponentLogo?: string;
  backToGoalDuels?: BackToGoalDuels | null;
  backToGoalPlay?: BackToGoalPlay | null;
  oneVoneFinishing?: OneVoneFinishing | null;
  duels1v1?: Duels1v1 | null;
  runsInBehind?: RunsInBehind | null;
  passing?: Passing | null;
  offensiveActions?: OffensiveActions | null;
  finishing?: Finishing | null;
  videos?: MatchVideo[];
  fixtures?: Fixture[];
};

function scaleNumbers<T>(value: T, factor: number): T {
  if (typeof value === "number") return Math.round(value * factor) as T;
  if (Array.isArray(value) || value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, scaleNumbers(item, factor)]),
  ) as T;
}

/** Match numbers projected to a full game, based on the minutes actually played. */
export function projectedMatch(match: MatchStats, targetMinutes = 90): MatchStats {
  const minutes = match.minutes ?? targetMinutes;
  const factor = minutes > 0 ? targetMinutes / minutes : 1;
  const duels = scaleNumbers(match.backToGoalDuels, factor);
  const finishing = scaleNumbers(match.finishing, factor);
  // Totals are re-summed from their rounded parts so the breakdowns still add up.
  if (duels?.total != null) duels.total = duels.heldOff + (duels.neutral ?? 0) + (duels.lost ?? 0);
  if (finishing) {
    finishing.shots = finishing.onTarget + finishing.offTarget + (finishing.blocked ?? 0) + (finishing.woodwork ?? 0);
  }
  return {
    ...match,
    backToGoalDuels: duels,
    backToGoalPlay: scaleNumbers(match.backToGoalPlay, factor),
    oneVoneFinishing: scaleNumbers(match.oneVoneFinishing, factor),
    duels1v1: scaleNumbers(match.duels1v1, factor),
    runsInBehind: scaleNumbers(match.runsInBehind, factor),
    passing: scaleNumbers(match.passing, factor),
    offensiveActions: scaleNumbers(match.offensiveActions, factor),
    finishing,
    projected: true,
  };
}

/** Combined views point their play icons here; the clip picker then lists each match's clip. */
export const GROUP_CLIP_PREFIX = "#match-clip:";

export function isGroupClipHref(href: string | undefined): boolean {
  return href?.startsWith(GROUP_CLIP_PREFIX) ?? false;
}

const CLIP_LABELS: Record<string, string> = {
  "backToGoalDuels.videoLink": "Back-to-goal duels",
  "backToGoalDuels.wonVideoLink": "Back-to-goal duels · Won",
  "backToGoalDuels.neutralVideoLink": "Back-to-goal duels · Neutral",
  "backToGoalDuels.lostVideoLink": "Back-to-goal duels · Lost",
  "offensiveActions.videoLink": "Offensive actions",
  "offensiveActions.passes.videoLink": "Passes",
  "offensiveActions.duels1v1.videoLink": "1v1 duels",
  "finishing.videoLink": "Shots",
};

function valueAt(source: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((node, key) => (node as Record<string, unknown> | null)?.[key], source);
}

export type GroupClipChoice = { id: string; label: string; logo?: string; minutes?: number; url: string };

/** Matches that have a clip for the field named in a combined-view href, in match order. */
export function groupClipChoices(matches: MatchStats[], href: string): { label: string; choices: GroupClipChoice[] } {
  const path = href.slice(GROUP_CLIP_PREFIX.length);
  const choices = matches.flatMap((match) => {
    const url = valueAt(match, path);
    return typeof url === "string" && url.trim()
      ? [{ id: match.id, label: match.label, logo: match.logo, minutes: match.minutes, url: url.trim() }]
      : [];
  });
  return { label: CLIP_LABELS[path] ?? "Clips", choices };
}

function sumNumbers<T>(values: T[], path = ""): T {
  const present = values.filter((value) => value != null);
  if (present.length === 0) return values[0];
  const [first] = present;
  if (typeof first === "number") return present.reduce((sum, value) => sum + (value as number), 0) as T;
  if (Array.isArray(first) || typeof first !== "object") return first;
  const keys = new Set(present.flatMap((value) => Object.keys(value as Record<string, unknown>)));
  return Object.fromEntries(
    [...keys].map((key) => {
      const items = present.map((value) => (value as Record<string, unknown>)[key]);
      const keyPath = path ? `${path}.${key}` : key;
      if (key.toLowerCase().includes("videolink")) {
        // Each clip belongs to one match: the combined view links to a picker of those clips.
        const any = items.some((item) => typeof item === "string" && item.trim());
        return [key, any ? GROUP_CLIP_PREFIX + keyPath : ""];
      }
      return [key, sumNumbers(items, keyPath)];
    }),
  ) as T;
}

/** Raw totals across a group of matches (e.g. the Fest tournament) — no per-90 projection. */
export function combinedMatch(matches: MatchStats[], id: string, label: string): MatchStats {
  const pick = <K extends keyof MatchStats>(key: K) =>
    sumNumbers(
      matches.map((match) => match[key]),
      key,
    );
  return {
    id,
    label,
    shortLabel: label,
    event: matches[0]?.event,
    minutes: matches.reduce((sum, match) => sum + (match.minutes ?? 90), 0),
    games: matches.length,
    fixtures: matches.map((match) => ({
      id: match.id,
      shortLabel: match.shortLabel,
      logo: match.logo,
      minutes: match.minutes,
    })),
    backToGoalDuels: pick("backToGoalDuels"),
    backToGoalPlay: pick("backToGoalPlay"),
    oneVoneFinishing: pick("oneVoneFinishing"),
    duels1v1: pick("duels1v1"),
    runsInBehind: pick("runsInBehind"),
    passing: pick("passing"),
    offensiveActions: pick("offensiveActions"),
    finishing: pick("finishing"),
  };
}

function minutesNote(match: MatchStats): string {
  if (match.games) return `${match.games} matches combined · ${match.minutes}' played`;
  if (!match.minutes || match.minutes >= 90) return "";
  return match.projected ? `Proj. 90' (played ${match.minutes}')` : `${match.minutes}' played`;
}

export function clipUrl(videos: MatchVideo[] | undefined, ...aliases: string[]): string | undefined {
  if (!videos?.length) return undefined;
  const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const keys = new Set(aliases.map(normalize));
  return videos.find((video) => keys.has(normalize(video.label)))?.url;
}

export function getStatsReport(): StatsReport {
  return gameStats as StatsReport;
}

/** Whole numbers stay as they are; averages show one decimal. */
export function formatCount(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return (Math.round(value * 10) / 10).toFixed(1).replace(/\.0$/, "");
}

export function toGameStats(report: StatsReport, match: MatchStats): GameStats {
  return {
    meta: {
      ...report.meta,
      subtitle: [match.event !== match.label ? match.event : undefined, match.label, minutesNote(match)]
        .filter(Boolean)
        .join(" · "),
      fileSlug: `${report.meta.session}-${match.id}${match.projected ? "-proj90" : ""}`,
    },
    player: report.player,
    opponentLogo: match.logo,
    backToGoalDuels: match.backToGoalDuels ?? null,
    backToGoalPlay: match.backToGoalPlay ?? null,
    oneVoneFinishing: match.oneVoneFinishing ?? null,
    duels1v1: match.duels1v1 ?? null,
    runsInBehind: match.runsInBehind ?? null,
    passing: match.passing ?? null,
    offensiveActions: match.offensiveActions ?? null,
    finishing: match.finishing ?? null,
    videos: match.videos,
    fixtures: match.fixtures,
  };
}

function rate(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

export type ProgressPoint = {
  id: string;
  label: string;
  shortLabel: string;
  logo?: string;
  quantity: number;
  /** Success rate in percent (0-100). */
  quality?: number;
  qualityDetail?: string;
  /** Minutes played, when shorter than a full match. */
  minutes?: number;
  event?: string;
};

export type ProgressMetric = {
  id: string;
  title: string;
  phase: "hold-up-play" | "attacking" | "finishing";
  quantityLabel: string;
  qualityLabel?: string;
  points: ProgressPoint[];
};

/**
 * Match-by-match trend metrics for the back-to-goal matches (Fest included). A metric — and its quality
 * series — is shown only when it was collected in every one of those matches.
 */
export function progressMetrics(allMatches: MatchStats[]): ProgressMetric[] {
  const matches = allMatches.filter((match) => match.backToGoalPlay || match.backToGoalDuels);
  if (matches.length === 0) return [];

  const base = (match: MatchStats) => ({
    id: match.id,
    label: match.label,
    shortLabel: match.shortLabel,
    logo: match.logo,
    minutes: match.minutes,
    event: match.event,
  });
  /** Values per match, or null when any match did not collect it. */
  const collect = (pick: (match: MatchStats) => number | null | undefined): number[] | null => {
    const values = matches.map(pick);
    return values.every((value): value is number => value != null) ? values : null;
  };

  const heldOff = collect((match) => match.backToGoalDuels?.heldOff);
  const verticalPasses = collect((match) => match.backToGoalPlay?.verticalPasses ?? match.backToGoalDuels?.verticalPasses);
  const keyPasses = collect((match) => match.backToGoalPlay?.keyPasses ?? match.backToGoalDuels?.keyPasses);
  const passesCompleted = collect((match) => match.backToGoalPlay?.completed);
  const passesIncomplete = collect((match) => match.backToGoalPlay?.incomplete);
  const duelsWon = collect((match) => match.oneVoneFinishing?.duelsWon ?? match.offensiveActions?.duels1v1.won);
  const duelsTotal = collect(
    (match) =>
      match.oneVoneFinishing?.total ??
      (match.offensiveActions ? match.offensiveActions.duels1v1.won + match.offensiveActions.duels1v1.lost : undefined),
  );
  const shots = collect((match) => match.finishing?.shots);
  const onTarget = collect((match) => match.finishing?.onTarget);
  const goals = collect((match) => match.finishing?.goals);

  const metrics: (ProgressMetric | null)[] = [
    heldOff
      ? {
          id: "back-to-goal-duels",
          title: "Back-to-Goal Duels",
          phase: "hold-up-play",
          quantityLabel: "Hold-ups",
          points: matches.map((match, i) => ({ ...base(match), quantity: heldOff[i] })),
        }
      : null,
    verticalPasses
      ? {
          id: "vertical-passes",
          title: "Vertical Passes",
          phase: "hold-up-play",
          quantityLabel: "Vertical passes",
          ...(passesCompleted && passesIncomplete ? { qualityLabel: "Pass completion" } : {}),
          points: matches.map((match, i) => {
            if (!passesCompleted || !passesIncomplete) return { ...base(match), quantity: verticalPasses[i] };
            const attempts = passesCompleted[i] + passesIncomplete[i];
            return {
              ...base(match),
              quantity: verticalPasses[i],
              quality: rate(passesCompleted[i], attempts),
              qualityDetail: `${passesCompleted[i]} of ${attempts} completed`,
            };
          }),
        }
      : null,
    keyPasses
      ? {
          id: "key-passes",
          title: "Key Passes",
          phase: "hold-up-play",
          quantityLabel: "Key passes",
          points: matches.map((match, i) => ({ ...base(match), quantity: keyPasses[i] })),
        }
      : null,
    duelsWon
      ? {
          id: "one-v-one",
          title: "1v1 Duels Won",
          phase: "finishing",
          quantityLabel: "Won",
          ...(duelsTotal ? { qualityLabel: "Win rate" } : {}),
          points: matches.map((match, i) => ({
            ...base(match),
            quantity: duelsWon[i],
            ...(duelsTotal
              ? { quality: rate(duelsWon[i], duelsTotal[i]), qualityDetail: `${duelsWon[i]} of ${duelsTotal[i]} won` }
              : {}),
          })),
        }
      : null,
    shots && onTarget
      ? {
          id: "shots",
          title: "Shots",
          phase: "finishing",
          quantityLabel: "Shots",
          qualityLabel: "On target",
          points: matches.map((match, i) => ({
            ...base(match),
            quantity: shots[i],
            quality: rate(onTarget[i], shots[i]),
            qualityDetail: `${onTarget[i]} of ${shots[i]} on target`,
          })),
        }
      : null,
    goals
      ? {
          id: "goals",
          title: "Goals",
          phase: "finishing",
          quantityLabel: "Goals",
          points: matches.map((match, i) => ({ ...base(match), quantity: goals[i] })),
        }
      : null,
  ];

  return metrics.filter((metric): metric is ProgressMetric => metric !== null);
}
