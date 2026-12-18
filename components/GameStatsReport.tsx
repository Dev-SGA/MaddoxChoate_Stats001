"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AthleteProfileCard } from "@/components/AthleteProfileCard";
import { ExportPdfButton } from "@/components/ExportPdfButton";
import { ClipAnchor, ClipLegendLabel, ClipMetricTitle } from "@/components/ClipUi";
import { ClipPicker } from "@/components/ClipPicker";
import { VideoLinksProvider } from "@/components/VideoLinksContext";
import { SgaBrand } from "@/components/SgaBrand";
import { SgaCornerBrand } from "@/components/SgaCornerBrand";
import { ProgressView } from "@/components/ProgressView";
import { TopicsBoard, type Topic } from "@/components/TopicsBoard";
import { BRAND } from "@/lib/brand";
import {
  combinedMatch,
  formatCount,
  perGameMatch,
  projectedMatch,
  toGameStats,
  type MatchStats,
  type StatsReport,
} from "@/lib/stats";

type GameStatsReportProps = {
  report: StatsReport;
};

type BarTone = "accent" | "positive" | "negative" | "muted" | "warn";

function percent(value: number, total: number): number {
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

type Segment = {
  label: string;
  value: number;
  tone: BarTone;
  href?: string;
};

function OutcomeMeter({
  title,
  headline,
  segments,
  inlineLegend,
  note,
}: {
  title: string;
  headline: string;
  segments: Segment[];
  inlineLegend?: boolean;
  note?: string;
}) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  return (
    <div className="metric-card">
      <h3 className="metric-card__title">{title}</h3>
      <p className="metric-card__headline">{headline}</p>
      <div
        className="meter"
        role="img"
        aria-label={segments.map((segment) => `${segment.label}: ${segment.value}`).join(". ")}
      >
        {segments.map((segment) =>
          segment.value > 0 ? (
            <span
              key={segment.label}
              className={`meter__seg meter__seg--${segment.tone}`}
              style={{ width: `${percent(segment.value, total)}%` }}
            />
          ) : null,
        )}
      </div>
      <ul className={`legend${inlineLegend ? " legend--inline" : ""}`}>
        {segments.map((segment) => (
          <li key={segment.label}>
            <span className={`legend__dot legend__dot--${segment.tone}`} />
            <ClipLegendLabel label={segment.label} href={segment.href} />
            {segment.href ? (
              <ClipAnchor href={segment.href} className="legend__clip-stat" ariaLabel={`Open video: ${segment.label}`}>
                {formatCount(segment.value)} · {percent(segment.value, total)}%
              </ClipAnchor>
            ) : (
              <strong>
                {formatCount(segment.value)} · {percent(segment.value, total)}%
              </strong>
            )}
          </li>
        ))}
      </ul>
      {note ? <p className="metric-card__note">{note}</p> : null}
    </div>
  );
}

function HeroCard({
  title,
  value,
  valueNode,
  caption,
  href,
}: {
  title: string;
  value: number;
  valueNode?: React.ReactNode;
  caption: string;
  href?: string;
}) {
  const display = valueNode ?? formatCount(value);
  return (
    <div className="metric-card metric-card--hero">
      <ClipMetricTitle label={title} href={href} />
      {href ? (
        <ClipAnchor href={href} className="metric-card__value clip-link--value" ariaLabel={`Open video: ${title}`}>
          {display}
        </ClipAnchor>
      ) : (
        <span className="metric-card__value">{display}</span>
      )}
      <p className="metric-card__caption">{caption}</p>
    </div>
  );
}

function MiniCard({
  title,
  value,
  note,
  compact,
}: {
  title: string;
  value: number | string;
  note?: string;
  compact?: boolean;
}) {
  return (
    <div className={`metric-card${compact ? " metric-card--mini" : ""}`}>
      <h3 className="metric-card__title">{title}</h3>
      <span className="metric-card__value">{typeof value === "number" ? formatCount(value) : value}</span>
      {note ? <span className="metric-card__pct">{note}</span> : null}
    </div>
  );
}

function BigStat({
  value,
  caption,
  tone,
  tag,
  href,
}: {
  value: string;
  caption: string;
  tone: "positive" | "warn" | "accent" | "gold";
  tag?: string;
  href?: string;
}) {
  return (
    <div className={`big-stat big-stat--${tone}`}>
      {tag ? <span className="big-stat__tag">{tag}</span> : null}
      {href ? (
        <ClipAnchor href={href} className="big-stat__value clip-link--value" ariaLabel="Open video">
          {value}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/play-icon.png" alt="" className="play-icon" width={14} height={14} />
        </ClipAnchor>
      ) : (
        <span className="big-stat__value">{value}</span>
      )}
      <p className="big-stat__caption">{caption}</p>
    </div>
  );
}

function StatGrid({ children }: { children: React.ReactNode }) {
  const count = Math.min(3, Math.max(1, React.Children.toArray(children).length));
  return <div className={`stat-grid stat-grid--${count}`}>{children}</div>;
}

function StatRow({ hero, cards }: { hero: React.ReactNode; cards: React.ReactNode[] }) {
  return (
    <StatGrid>
      {hero}
      {cards}
    </StatGrid>
  );
}

function StatCol({ children }: { children: React.ReactNode }) {
  return <div className="stat-col">{children}</div>;
}

function MatchSwitcher({
  matches,
  activeId,
  onChange,
}: {
  matches: MatchStats[];
  activeId: string;
  onChange: (id: string) => void;
}) {
  const pillsRef = useRef<HTMLDivElement>(null);
  const [canScrollBack, setCanScrollBack] = useState(false);
  const [canScrollForward, setCanScrollForward] = useState(false);

  useEffect(() => {
    const el = pillsRef.current;
    if (!el) return;
    const update = () => {
      setCanScrollBack(el.scrollLeft > 1);
      setCanScrollForward(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [matches.length]);

  useEffect(() => {
    const el = pillsRef.current;
    const active = el?.querySelector<HTMLElement>(".match-nav__pill.is-active");
    if (!el || !active) return;
    const box = el.getBoundingClientRect();
    const pill = active.getBoundingClientRect();
    if (pill.left < box.left + 24) el.scrollBy({ left: pill.left - box.left - 24 });
    else if (pill.right > box.right - 24) el.scrollBy({ left: pill.right - box.right + 24 });
  }, [activeId]);

  const scrollBy = (direction: number) => {
    const el = pillsRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  };
  const groups = matches.reduce<{ event?: string; items: MatchStats[] }[]>((acc, match) => {
    const last = acc[acc.length - 1];
    if (last && match.event && last.event === match.event) last.items.push(match);
    else acc.push({ event: match.event, items: [match] });
    return acc;
  }, []);
  const renderPill = (match: MatchStats) => (
    <button
      key={match.id}
      type="button"
      className={`match-nav__pill${match.id === activeId ? " is-active" : ""}`}
      aria-pressed={match.id === activeId}
      onClick={() => onChange(match.id)}
    >
      {match.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={match.logo} alt="" className="club-logo club-logo--pill" />
      ) : null}
      {match.shortLabel}
    </button>
  );

  return (
    <div className="match-nav">
      <div className="match-nav__session" role="group" aria-label="Matches">
        <button
          type="button"
          className="match-nav__arrow"
          onClick={() => scrollBy(-1)}
          disabled={!canScrollBack}
          aria-label="Scroll matches back"
        >
          <span aria-hidden="true">‹</span>
        </button>
        <div
          className={`match-nav__pills${canScrollBack ? " can-back" : ""}${canScrollForward ? " can-forward" : ""}`}
          ref={pillsRef}
        >
          {groups.map((group) =>
            group.event ? (
              <span
                key={group.items[0].id}
                className="match-nav__event"
                role="group"
                aria-label={`${group.event} matches`}
              >
                <span className="match-nav__event-tag">{group.event}</span>
                {group.items.map(renderPill)}
              </span>
            ) : (
              group.items.map(renderPill)
            ),
          )}
        </div>
        <button
          type="button"
          className="match-nav__arrow"
          onClick={() => scrollBy(1)}
          disabled={!canScrollForward}
          aria-label="Scroll matches forward"
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>
    </div>
  );
}

function linkOf(group: { videoLink?: string } | null | undefined): string | undefined {
  const trimmed = group?.videoLink?.trim() ?? "";
  return trimmed || undefined;
}

function clip(url: string | undefined): string | undefined {
  return url?.trim() || undefined;
}

function oneVoneCaption({ duelsWon, total }: { duelsWon: number; total?: number }): string {
  if (total == null) return "Duels won that created a shooting chance";
  return duelsWon === 0 ? `${total} 1v1 duels, none won` : `${duelsWon} of ${total} 1v1 duels won`;
}

function buildTopics(match: MatchStats): Topic[] {
  const {
    backToGoalDuels,
    backToGoalPlay,
    oneVoneFinishing,
    duels1v1,
    runsInBehind,
    passing,
    offensiveActions,
    finishing,
  } = match;
  const topics: Topic[] = [];

  if (backToGoalDuels?.total != null) {
    const { total, heldOff: won } = backToGoalDuels;
    const neutral = backToGoalDuels.neutral ?? 0;
    const lost = backToGoalDuels.lost ?? 0;
    const vertical = backToGoalDuels.verticalPasses ?? 0;
    const key = backToGoalDuels.keyPasses ?? 0;
    topics.push({
      id: "back-to-goal-duels",
      title: "Back-to-Goal Duels",
      phase: "hold-up-play",
      content: (
        <StatGrid>
          <HeroCard
            title="Back-to-goal duels"
            value={total}
            caption="Duels contested playing with his back to goal"
            href={linkOf(backToGoalDuels)}
          />
          <OutcomeMeter
            title="Duel outcome"
            headline={`${formatCount(won)} of ${formatCount(total)} won · ${percent(won, total)}%`}
            segments={[
              { label: "Won", value: won, tone: "positive", href: clip(backToGoalDuels.wonVideoLink) },
              { label: "Neutral", value: neutral, tone: "muted", href: clip(backToGoalDuels.neutralVideoLink) },
              { label: "Lost", value: lost, tone: "warn", href: clip(backToGoalDuels.lostVideoLink) },
            ]}
          />
          <MiniCard
            title="Led to a vertical / key pass"
            value={vertical + key}
            note={`${formatCount(vertical)} vertical · ${formatCount(key)} key ${key === 1 ? "pass" : "passes"}`}
          />
        </StatGrid>
      ),
    });
  } else if (backToGoalDuels) {
    topics.push({
      id: "back-to-goal-duels",
      title: "Back-to-Goal Duels",
      phase: "hold-up-play",
      content: (
        <BigStat
          value={formatCount(backToGoalDuels.heldOff)}
          caption="Successful hold-ups playing with his back to goal — held the ball up and brought teammates into the attack."
          tone="positive"
          href={linkOf(backToGoalDuels)}
        />
      ),
    });
  }

  if (backToGoalPlay) {
    const attempts = backToGoalPlay.completed + backToGoalPlay.incomplete;
    topics.push({
      id: "back-to-goal-play",
      title: "Back-to-Goal Play + Key/Vertical Pass",
      phase: "hold-up-play",
      content: (
        <StatRow
          hero={
            <HeroCard
              title="Vertical passes"
              value={backToGoalPlay.verticalPasses}
              caption="Forward passes that broke a line while playing back to goal"
              href={linkOf(backToGoalPlay)}
            />
          }
          cards={[
            <MiniCard key="key" title="Key passes" value={backToGoalPlay.keyPasses} note="Set up a clear chance" />,
            <OutcomeMeter
              key="completion"
              title="Pass completion"
              headline={`${formatCount(backToGoalPlay.completed)} of ${formatCount(attempts)} · ${percent(backToGoalPlay.completed, attempts)}%`}
              segments={[
                { label: "Completed", value: backToGoalPlay.completed, tone: "positive" },
                { label: "Incomplete", value: backToGoalPlay.incomplete, tone: "warn" },
              ]}
              note={backToGoalPlay.note}
            />,
          ]}
        />
      ),
    });
  }

  if (duels1v1) {
    const goalNote = duels1v1.goals === 1 ? "1v1 ended in a goal" : "1v1s ended in a goal";
    const progressed = duels1v1.progressedToGoal ?? 0;
    const positiveBreakdown: React.ReactNode[] = [
      duels1v1.positive > 0 ? (
        <BigStat
          key="positive"
          tag="Duels Won"
          value={formatCount(duels1v1.positive)}
          caption="Duels won in attack"
          tone="accent"
        />
      ) : null,
      progressed > 0 ? (
        <BigStat
          key="progressed"
          tag="Progression Play"
          value={formatCount(progressed)}
          caption={progressed === 1 ? "Progressed → ended in a goal" : "Progressed → ended in goals"}
          tone="gold"
        />
      ) : null,
      progressed === 0 && duels1v1.goals > 0 ? (
        <BigStat key="goal" tag="Goal" value={formatCount(duels1v1.goals)} caption={goalNote} tone="gold" />
      ) : null,
    ].filter(Boolean);

    topics.push({
      id: "duels-1v1",
      title: "1v1 — Offensive Duels",
      phase: "attacking",
      content: (
        <StatGrid>
          <StatCol>
            <HeroCard
              title="Offensive duels"
              value={duels1v1.total}
              caption="1v1 situations attacking a defender"
              href={linkOf(duels1v1)}
            />
            <OutcomeMeter
              title="Duel outcome"
              headline={`${formatCount(duels1v1.positive)} of ${formatCount(duels1v1.total)} · ${percent(duels1v1.positive, duels1v1.total)}%`}
              segments={[
                { label: "Duels Won", value: duels1v1.positive, tone: "positive" },
                { label: "Duels Lost", value: duels1v1.negative, tone: "warn" },
              ]}
            />
          </StatCol>
          {positiveBreakdown.length > 0 ? <StatCol>{positiveBreakdown}</StatCol> : null}
        </StatGrid>
      ),
    });
  }

  if (runsInBehind) {
    topics.push({
      id: "runs-in-behind",
      title: "Runs in Behind",
      phase: "attacking",
      content: (
        <StatGrid>
          <HeroCard
            title="Runs in behind"
            value={runsInBehind.runs}
            caption="Off-ball runs in behind the defensive line"
            href={linkOf(runsInBehind)}
          />
          <MiniCard title="Passes received" value={runsInBehind.received} note="Found by a teammate" />
          {runsInBehind.goals > 0 ? (
            <BigStat
              tag="Goal"
              value={formatCount(runsInBehind.goals)}
              caption="Run generated a shot — scored"
              tone="gold"
            />
          ) : (
            <MiniCard title="Shot generated" value={runsInBehind.shots} note="From a run in behind" />
          )}
        </StatGrid>
      ),
    });
  }

  if (passing) {
    topics.push({
      id: "passing",
      title: "Passing",
      phase: "attacking",
      content: (
        <StatGrid>
          <HeroCard
            title="Final-third passes"
            value={passing.finalThird}
            caption="Passes played in the attacking third"
            href={linkOf(passing)}
          />
          <MiniCard title="Passes into the box" value={passing.intoBox} note="Delivered into the penalty area" />
          <MiniCard
            title="Into the box share"
            value={`${percent(passing.intoBox, passing.finalThird)}%`}
            note="of final-third passes into the box"
          />
        </StatGrid>
      ),
    });
  }

  if (offensiveActions) {
    const { passes, duels1v1: duels } = offensiveActions;
    const passTotal = passes.completed + passes.incomplete;
    const finalThirdTotal = passes.finalThirdCompleted + passes.finalThirdIncomplete;
    const duelTotal = duels.won + duels.lost;
    topics.push({
      id: "offensive-actions",
      title: "Offensive Actions",
      phase: "attacking",
      content: (
        <StatGrid>
          <StatCol>
            <HeroCard
              title="Passes"
              value={passTotal}
              caption="All passes attempted"
              href={linkOf(passes) ?? linkOf(offensiveActions)}
            />
            <OutcomeMeter
              title="Pass accuracy"
              headline={`${formatCount(passes.completed)} of ${formatCount(passTotal)} · ${percent(passes.completed, passTotal)}%`}
              segments={[
                { label: "Accurate", value: passes.completed, tone: "positive" },
                { label: "Inaccurate", value: passes.incomplete, tone: "warn" },
              ]}
            />
            <OutcomeMeter
              title="Final-third passes"
              headline={`${formatCount(passes.finalThirdCompleted)} of ${formatCount(finalThirdTotal)} · ${percent(passes.finalThirdCompleted, finalThirdTotal)}%`}
              segments={[
                { label: "Accurate", value: passes.finalThirdCompleted, tone: "positive" },
                { label: "Inaccurate", value: passes.finalThirdIncomplete, tone: "warn" },
              ]}
            />
          </StatCol>
          <StatCol>
            <HeroCard
              title="1v1 duels"
              value={duelTotal}
              caption="1v1 situations attacking a defender"
              href={linkOf(duels)}
            />
            <OutcomeMeter
              title="1v1 outcome"
              headline={`${formatCount(duels.won)} of ${formatCount(duelTotal)} · ${percent(duels.won, duelTotal)}%`}
              segments={[
                { label: "Won", value: duels.won, tone: "positive", href: clip(duels.wonVideoLink) },
                { label: "Lost", value: duels.lost, tone: "warn", href: clip(duels.lostVideoLink) },
              ]}
            />
            <MiniCard title="1v1 → shot" value={duels.shots} note="Duels that generated a shot" />
          </StatCol>
        </StatGrid>
      ),
    });
  }

  if (oneVoneFinishing) {
    topics.push({
      id: "one-v-one-finishing",
      title: "1v1 + Finishing",
      phase: "finishing",
      content: (
        <StatRow
          hero={
            <HeroCard
              title={oneVoneFinishing.duelsWon > 0 ? "1v1 duels won" : "1v1 duels"}
              value={oneVoneFinishing.duelsWon}
              valueNode={
                oneVoneFinishing.total != null ? (
                  <>
                    <span className="metric-card__value-part">{formatCount(oneVoneFinishing.duelsWon)}/</span>
                    {formatCount(oneVoneFinishing.total)}
                  </>
                ) : undefined
              }
              caption={oneVoneCaption(oneVoneFinishing)}
              href={linkOf(oneVoneFinishing)}
            />
          }
          cards={[
            <MiniCard key="shots" title="Shots after a 1v1" value={oneVoneFinishing.shots} />,
            ...(oneVoneFinishing.goals > 0
              ? [
                  <BigStat
                    key="goal"
                    tag="Goal"
                    value={formatCount(oneVoneFinishing.goals)}
                    caption={oneVoneFinishing.goals === 1 ? "Scored from a 1v1" : "Scored from 1v1s"}
                    tone="gold"
                  />,
                ]
              : [<MiniCard key="goal" title="Goals" value={0} note="No goals from 1v1s" />]),
          ]}
        />
      ),
    });
  }

  if (finishing) {
    // Without a blocked count the shots are only split into accurate / inaccurate.
    const simple = finishing.blocked == null;
    const segments: Segment[] = simple
      ? [
          { label: "Accurate", value: finishing.onTarget, tone: "positive" },
          { label: "Inaccurate", value: finishing.offTarget, tone: "warn" },
        ]
      : [
          { label: "On target", value: finishing.onTarget, tone: "positive" },
          { label: "Off target", value: finishing.offTarget, tone: "warn" },
          ...(finishing.woodwork != null
            ? [{ label: "Woodwork", value: finishing.woodwork, tone: "accent" as BarTone }]
            : []),
          { label: "Blocked", value: finishing.blocked ?? 0, tone: "muted" },
        ];
    const scope = !match.games
      ? "in the match"
      : match.id === "season"
        ? match.perGame
          ? "per game this season"
          : "across the season"
        : "across the Fest matches";
    const goals = finishing.goals ?? 0;

    topics.push({
      id: "finishing",
      title: "Finishing",
      phase: "finishing",
      content: (
        <div className="stat-stack">
          <StatGrid>
            <HeroCard
              title="Total shots"
              value={finishing.shots}
              caption={`All finishing attempts ${scope}`}
              href={linkOf(finishing)}
            />
            {goals > 0 ? (
              <BigStat
                tag="Goal"
                value={formatCount(goals)}
                caption={`${formatCount(goals)} of ${formatCount(finishing.onTarget)} ${simple ? "accurate shots" : "shots on target"} scored`}
                tone="gold"
              />
            ) : (
              <MiniCard title="Goals" value={0} note={`No goals ${scope}`} />
            )}
          </StatGrid>
          <OutcomeMeter
            title="Shot outcome"
            headline={`${percent(finishing.onTarget, finishing.shots)}% ${simple ? "accurate" : "on target"}`}
            segments={segments}
            inlineLegend
          />
        </div>
      ),
    });
  }

  return topics;
}

type SeasonMode = "total" | "perGame";

function SeasonModeToggle({ mode, onChange }: { mode: SeasonMode; onChange: (mode: SeasonMode) => void }) {
  const items: { id: SeasonMode; label: string }[] = [
    { id: "total", label: "Total" },
    { id: "perGame", label: "Per game" },
  ];
  return (
    <div className="match-nav__pills season-mode" role="group" aria-label="Season numbers">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`match-nav__pill${item.id === mode ? " is-active" : ""}`}
          aria-pressed={item.id === mode}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function GameStatsReport({ report }: GameStatsReportProps) {
  const { player, meta, matches } = report;
  const [tab, setTab] = useState<"match" | "season" | "fest" | "progress">("match");
  const [seasonMode, setSeasonMode] = useState<SeasonMode>("total");
  const season = useMemo(() => {
    const total = combinedMatch(matches, "season", "Season");
    return seasonMode === "perGame" ? perGameMatch(total) : total;
  }, [matches, seasonMode]);
  const festMatches = useMemo(() => matches.filter((item) => item.event === "Fest"), [matches]);
  // Raw totals across the Fest matches — no per-90 projection mixing (same as the Danilo / Blake reports).
  const fest = useMemo(
    () => (festMatches.length > 0 ? combinedMatch(festMatches, "fest", "Fest") : null),
    [festMatches],
  );
  const [matchId, setMatchId] = useState(matches[matches.length - 1]?.id ?? "");
  const match = matches.find((item) => item.id === matchId) ?? matches[0];
  const [projected, setProjected] = useState(false);
  // Always open on the minutes actually played; the 90' projection is opt-in.
  useEffect(() => setProjected(false), [match.id]);
  const displayMatch = useMemo(
    () => (match.minutes && match.minutes < 90 && projected ? projectedMatch(match) : match),
    [match, projected],
  );
  const combined = tab === "season" ? season : tab === "fest" && fest ? fest : null;
  const activeStats = combined ?? displayMatch;
  // The PDF always reports what he actually did in the minutes played — never the projection.
  const exportSource = combined ?? match;
  const exportStats = useMemo(() => toGameStats(report, exportSource), [report, exportSource]);
  const topics = useMemo(() => buildTopics(activeStats), [activeStats]);

  const videoLinks: Record<string, string> = {};
  for (const [key, group] of Object.entries({
    backToGoalDuels: match.backToGoalDuels,
    backToGoalPlay: match.backToGoalPlay,
    oneVoneFinishing: match.oneVoneFinishing,
    duels1v1: match.duels1v1,
    runsInBehind: match.runsInBehind,
    passing: match.passing,
    offensiveActions: match.offensiveActions,
    finishing: match.finishing,
  })) {
    if (tab === "match" && group?.videoLink) videoLinks[key] = group.videoLink;
  }

  return (
    <VideoLinksProvider key={`${match.id}-${tab}`} initialVideoLinks={videoLinks}>
      <SgaCornerBrand />

      <div className="shell">
        <header className="report-header">
          <SgaBrand />
          <div className="report-header__intro">
            <p className="report-header__eyebrow">{BRAND.legal}</p>
            <h1 className="report-header__title">{meta.title}</h1>
            <p className="report-header__meta">
              {tab !== "match" ? null : match.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={match.logo} alt="" className="club-logo club-logo--meta" />
              ) : null}
              {tab === "progress"
                ? "Progress across matches"
                : tab === "season"
                  ? seasonMode === "perGame"
                    ? `Season · per game · ${matches.length} matches`
                    : `Season totals · ${matches.length} matches`
                  : tab === "fest"
                    ? `Fest · ${festMatches.length} matches`
                    : match.label}
            </p>
          </div>
        </header>

        <div className="report-grid">
          <AthleteProfileCard name={player.name} club={player.club} clubLogo={player.clubLogo} photoSrc={player.photo}>
            <ExportPdfButton stats={exportStats} />
          </AthleteProfileCard>

          <main className="report-main">
            <div className="view-panel">
              <div className="match-nav__pills view-tabs" role="tablist" aria-label="Report view">
                {(
                  [
                    { id: "match", label: "Match" },
                    { id: "season", label: "Season" },
                    ...(fest ? [{ id: "fest", label: "Fest" } as const] : []),
                    { id: "progress", label: "Progress" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === item.id}
                    className={`match-nav__pill${tab === item.id ? " is-active" : ""}${item.id === "fest" ? " match-nav__pill--fest" : ""}`}
                    onClick={() => setTab(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {tab === "progress" ? (
                <ProgressView matches={matches} />
              ) : tab === "season" ? (
                <>
                  <div className="match-nav match-nav--season">
                    <SeasonModeToggle mode={seasonMode} onChange={setSeasonMode} />
                  </div>
                  <TopicsBoard key={`season-${seasonMode}`} topics={topics} heading="Season breakdown" />
                  <ClipPicker matches={matches} eyebrow="Season clips" />
                </>
              ) : tab === "fest" && fest ? (
                <>
                  <div className="fest-banner">
                    <span className="fest-banner__label">
                      Fest · {festMatches.length} matches combined · {fest.minutes}' played
                    </span>
                    <span className="fest-banner__logos">
                      {festMatches.map((item) => (
                        <span key={item.id} className="fest-banner__team">
                          {item.logo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={item.logo} alt="" className="club-logo" />
                          ) : null}
                          {item.shortLabel}
                          {item.minutes ? <span className="fest-banner__minutes">{item.minutes}'</span> : null}
                        </span>
                      ))}
                    </span>
                  </div>
                  <TopicsBoard key="fest" topics={topics} heading="Fest breakdown" />
                  <ClipPicker matches={festMatches} eyebrow="Fest clips" />
                </>
              ) : (
                <>
                  <MatchSwitcher matches={matches} activeId={match.id} onChange={setMatchId} />
                  <TopicsBoard
                    key={match.id}
                    topics={topics}
                    minutes={match.minutes}
                    minutesDetail={match.minutesDetail}
                    projected={projected}
                    onProjectedChange={setProjected}
                  />
                </>
              )}
            </div>
          </main>
        </div>

        <footer className="footer">
          <p className="footer__slogan">{BRAND.slogan}</p>
          <p className="footer__rights">All rights reserved.</p>
        </footer>
      </div>
    </VideoLinksProvider>
  );
}
