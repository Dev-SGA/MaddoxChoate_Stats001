import { BRAND } from "@/lib/brand";
import { Donut, Funnel, KpiTile, LegendBars, SplitBar, type ChartSegment } from "@/components/PdfCharts";
import { formatCount, type Finishing, type GameStats } from "@/lib/stats";

type StatsGamePdfSheetProps = {
  stats: GameStats;
  photoUrl: string;
  logoUrl: string;
  playIconUrl: string;
  clubLogoUrl?: string;
  opponentLogoUrl?: string;
};

type Phase = "hold-up-play" | "attacking" | "finishing";

type Tone = "blue" | "green" | "amber" | "grey" | "gold";

const PHASE_LABEL: Record<Phase, string> = {
  "hold-up-play": "Hold-Up Play",
  attacking: "Attacking Phase",
  finishing: "Finishing",
};

function pct(value: number, total: number): number {
  return total > 0 ? Math.round((value / total) * 100) : 0;
}

function PdfPlay({ href, playIconUrl }: { href?: string; playIconUrl: string }) {
  if (!href) return null;
  return (
    <a className="spdf-play" href={href} data-pdf-link={href} target="_blank" rel="noreferrer" aria-label="Open video">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={playIconUrl} alt="" className="spdf-play__icon" width={14} height={14} />
    </a>
  );
}

function PdfPlayTarget({ href, children }: { href?: string; children: React.ReactNode }) {
  if (!href) return <>{children}</>;
  return (
    <a className="spdf-play-target" href={href} data-pdf-link={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

function clipOf(url: string | undefined): string | undefined {
  const trimmed = url?.trim() ?? "";
  return trimmed.startsWith("http") ? trimmed : undefined;
}

function linkOf(group: { videoLink?: string } | null | undefined): string | undefined {
  // Combined views (Fest) carry picker links, which mean nothing in a PDF.
  return clipOf(group?.videoLink);
}

function StatTiles({
  items,
  tier,
  playIconUrl,
}: {
  items: { label: string; value: number | string; tone?: Tone; href?: string }[];
  tier?: "top" | "rest";
  playIconUrl: string;
}) {
  return (
    <ul
      className={`spdf-stats${tier ? ` spdf-stats--${tier}` : ""}`}
      style={
        tier === "rest"
          ? { gridTemplateColumns: `repeat(${Math.min(Math.max(items.length, 1), 3)}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {items.map((item) => (
        <li key={item.label} className={`spdf-stat${item.tone ? ` spdf-stat--${item.tone}` : ""}`}>
          {item.href ? (
            <a
              className="spdf-stat__hit"
              href={item.href}
              data-pdf-link={item.href}
              target="_blank"
              rel="noreferrer"
              aria-label={`Open video: ${item.label}`}
            />
          ) : null}
          <span className={`spdf-stat__value${item.tone ? ` spdf-stat__value--${item.tone}` : ""}`}>
            {typeof item.value === "number" ? formatCount(item.value) : item.value}
          </span>
          <span className="spdf-stat__label">
            {item.label}
            {item.href ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={playIconUrl} alt="" className="spdf-stat__play" width={9} height={9} />
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

function RateBar({
  label,
  value,
  note,
  segments,
}: {
  label: string;
  value: number;
  note: string;
  segments: { value: number; tone: Tone }[];
}) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);
  return (
    <div className="spdf-rate">
      <div className="spdf-rate__head">
        <span className="spdf-rate__label">{label}</span>
        <span className="spdf-rate__value">{value}%</span>
      </div>
      <div className="spdf-rate__track">
        {segments.map((segment, index) =>
          segment.value > 0 ? (
            <span
              key={index}
              className={`spdf-rate__seg spdf-rate__seg--${segment.tone}`}
              style={{ width: `${pct(segment.value, total)}%` }}
            />
          ) : null,
        )}
      </div>
      <p className="spdf-rate__note">{note}</p>
    </div>
  );
}

type SectionLayout = "featured" | "strip";

function Section({
  phase,
  title,
  value,
  valueNode,
  unit,
  aside,
  footer,
  playHref,
  playIconUrl,
  layout,
}: {
  phase: Phase;
  title: string;
  value: number;
  valueNode?: React.ReactNode;
  unit: string;
  aside?: React.ReactNode;
  footer?: React.ReactNode;
  playHref?: string;
  playIconUrl: string;
  layout?: SectionLayout;
}) {
  return (
    <section className={`spdf-section spdf-section--${phase}${layout ? ` spdf-section--${layout}` : ""}`}>
      <div className="spdf-section__head">
        <h3 className="spdf-section__title">
          {title}
          <PdfPlay href={playHref} playIconUrl={playIconUrl} />
        </h3>
        <p className="spdf-section__phase">{PHASE_LABEL[phase]}</p>
      </div>
      <div className="spdf-section__body">
        <div className="spdf-section__kpi">
          <span className="spdf-section__value">
            <PdfPlayTarget href={playHref}>{valueNode ?? formatCount(value)}</PdfPlayTarget>
            <PdfPlay href={playHref} playIconUrl={playIconUrl} />
          </span>
          <span className="spdf-section__unit">{unit}</span>
        </div>
        {aside ? <div className="spdf-section__aside">{aside}</div> : null}
      </div>
      {footer ? <div className="spdf-section__footer">{footer}</div> : null}
    </section>
  );
}

/** Column section used by the chart layout: header, then free chart content. */
function ChartColumn({
  phase,
  title,
  playHref,
  playIconUrl,
  children,
}: {
  phase: Phase;
  title: string;
  playHref?: string;
  playIconUrl: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`spdf-section spdf-section--${phase} spdf-col spdf-col--${phase}`}>
      <div className="spdf-section__head">
        <h3 className="spdf-section__title">
          {title}
          <PdfPlay href={playHref} playIconUrl={playIconUrl} />
        </h3>
        <p className="spdf-section__phase">{PHASE_LABEL[phase]}</p>
      </div>
      <div className="spdf-col__body">{children}</div>
    </section>
  );
}

function SubHead({ children }: { children: React.ReactNode }) {
  return <p className="spdf-col__subhead">{children}</p>;
}

function shotSegments(finishing: Finishing): { segments: ChartSegment[]; simple: boolean } {
  const simple = finishing.blocked == null;
  const segments: ChartSegment[] = simple
    ? [
        { label: "Accurate", value: finishing.onTarget, tone: "green" },
        { label: "Inaccurate", value: finishing.offTarget, tone: "amber" },
      ]
    : [
        { label: "On target", value: finishing.onTarget, tone: "green" },
        { label: "Off target", value: finishing.offTarget, tone: "amber" },
        ...(finishing.woodwork != null
          ? [{ label: "Woodwork", value: finishing.woodwork, tone: "blue" as const }]
          : []),
        { label: "Blocked", value: finishing.blocked ?? 0, tone: "grey" },
      ];
  return { segments, simple };
}

function FinishingChart({ finishing }: { finishing: Finishing }) {
  const { segments, simple } = shotSegments(finishing);
  const goals = finishing.goals ?? 0;
  return (
    <>
      <div className="spdf-col__chart">
        <Donut
          segments={segments}
          size={190}
          thickness={22}
          center={`${pct(finishing.onTarget, finishing.shots)}%`}
          caption={simple ? "accurate" : "on target"}
        />
      </div>
      <LegendBars segments={segments} total={finishing.shots} />
      <div className="spdf-col__kpis">
        <KpiTile label="Total shots" value={finishing.shots} tone="navy" />
        <KpiTile label={simple ? "Accurate" : "On target"} value={finishing.onTarget} tone="green" />
        <KpiTile label={goals === 1 ? "Goal" : "Goals"} value={goals} tone={goals > 0 ? "gold" : "grey"} />
      </div>
    </>
  );
}

export function StatsGamePdfSheet({
  stats,
  photoUrl,
  logoUrl,
  playIconUrl,
  clubLogoUrl,
  opponentLogoUrl,
}: StatsGamePdfSheetProps) {
  const {
    player,
    meta,
    backToGoalDuels,
    backToGoalPlay,
    oneVoneFinishing,
    duels1v1,
    runsInBehind,
    passing,
    offensiveActions,
    finishing,
    fixtures,
  } = stats;

  const sections: React.ReactNode[] = [];

  /* Chart layout — matches tracked with the three-card model (Back-to-Goal Duels,
     Offensive Actions, Finishing): three equal columns, one chart story each. */
  const chartLayout = Boolean(offensiveActions);

  if (chartLayout) {
    if (backToGoalDuels) {
      const total = backToGoalDuels.total ?? backToGoalDuels.heldOff;
      const vertical = backToGoalDuels.verticalPasses ?? 0;
      const key = backToGoalDuels.keyPasses ?? 0;
      const generated = vertical + key;
      const segments: ChartSegment[] = [
        { label: "Won", value: backToGoalDuels.heldOff, tone: "green", href: clipOf(backToGoalDuels.wonVideoLink) },
        {
          label: "Neutral",
          value: backToGoalDuels.neutral ?? 0,
          tone: "grey",
          href: clipOf(backToGoalDuels.neutralVideoLink),
        },
        { label: "Lost", value: backToGoalDuels.lost ?? 0, tone: "amber", href: clipOf(backToGoalDuels.lostVideoLink) },
      ];
      sections.push(
        <ChartColumn
          key="btg"
          phase="hold-up-play"
          title="Back-to-Goal Duels"
          playHref={linkOf(backToGoalDuels)}
          playIconUrl={playIconUrl}
        >
          <div className="spdf-col__chart">
            <Donut segments={segments} size={150} center={formatCount(total)} caption="duels" />
          </div>
          <LegendBars segments={segments} total={total} playIconUrl={playIconUrl} />
          <SubHead>Led to a vertical / key pass</SubHead>
          <Funnel
            steps={[
              { label: "Duels", value: total, tone: "navy" },
              { label: "→ Pass", value: generated, tone: "blue" },
            ]}
          />
          <p className="spdf-col__note">
            {formatCount(vertical)} vertical · {formatCount(key)} key {key === 1 ? "pass" : "passes"}
          </p>
        </ChartColumn>,
      );
    }

    if (offensiveActions) {
      const { passes, duels1v1: duels } = offensiveActions;
      sections.push(
        <ChartColumn
          key="offensive"
          phase="attacking"
          title="Offensive Actions"
          playHref={linkOf(passes) ?? linkOf(offensiveActions)}
          playIconUrl={playIconUrl}
        >
          <SubHead>Passing</SubHead>
          <SplitBar label="All passes" good={passes.completed} bad={passes.incomplete} />
          <SplitBar label="Final third" good={passes.finalThirdCompleted} bad={passes.finalThirdIncomplete} />
          <SubHead>
            1v1 duels
            <PdfPlay href={linkOf(duels)} playIconUrl={playIconUrl} />
          </SubHead>
          <Funnel
            steps={[
              { label: "1v1", value: duels.won + duels.lost, tone: "navy" },
              { label: "Won", value: duels.won, tone: "green" },
              { label: "→ Shot", value: duels.shots, tone: "blue" },
            ]}
          />
          <p className="spdf-col__note">
            {formatCount(duels.won)} won · {formatCount(duels.lost)} lost · {formatCount(duels.shots)}{" "}
            {duels.shots === 1 ? "shot" : "shots"} generated
          </p>
          {clipOf(duels.wonVideoLink) || clipOf(duels.lostVideoLink) ? (
            <p className="spdf-col__note spdf-col__clips">
              {clipOf(duels.wonVideoLink) ? (
                <span>
                  Won clips
                  <PdfPlay href={clipOf(duels.wonVideoLink)} playIconUrl={playIconUrl} />
                </span>
              ) : null}
              {clipOf(duels.lostVideoLink) ? (
                <span>
                  Lost clips
                  <PdfPlay href={clipOf(duels.lostVideoLink)} playIconUrl={playIconUrl} />
                </span>
              ) : null}
            </p>
          ) : null}
        </ChartColumn>,
      );
    }

    if (finishing) {
      sections.push(
        <ChartColumn
          key="finishing"
          phase="finishing"
          title="Finishing"
          playHref={linkOf(finishing)}
          playIconUrl={playIconUrl}
        >
          <FinishingChart finishing={finishing} />
        </ChartColumn>,
      );
    }
  }

  /* Slot 1 — top-left standard section. */

  if (chartLayout) {
    // Sections already built above.
  } else if (duels1v1) {
    const progressed = duels1v1.progressedToGoal ?? 0;
    const tiles =
      progressed > 0
        ? [
            { label: "Positive Plays", value: duels1v1.positive, tone: "green" as Tone },
            { label: "Progression Play", value: progressed, tone: "gold" as Tone },
          ]
        : [
            { label: "Positive", value: duels1v1.positive, tone: "green" as Tone },
            { label: "Negative", value: duels1v1.negative, tone: "amber" as Tone },
          ];
    sections.push(
      <Section
        key="duels-1v1"
        phase="attacking"
        title="1v1 — Offensive Duels"
        value={duels1v1.total}
        unit="Offensive duels"
        playHref={linkOf(duels1v1)}
        playIconUrl={playIconUrl}
        aside={<StatTiles items={tiles} playIconUrl={playIconUrl} />}
        footer={
          <RateBar
            label="Positive plays"
            value={pct(duels1v1.positive, duels1v1.total)}
            note={`${formatCount(duels1v1.positive)} of ${formatCount(duels1v1.total)} duels were positive plays`}
            segments={[
              { value: duels1v1.positive, tone: "green" },
              { value: duels1v1.negative, tone: "amber" },
            ]}
          />
        }
      />,
    );
  } else if (backToGoalDuels?.total != null) {
    const { total, heldOff: won } = backToGoalDuels;
    const neutral = backToGoalDuels.neutral ?? 0;
    const lost = backToGoalDuels.lost ?? 0;
    const generated = (backToGoalDuels.verticalPasses ?? 0) + (backToGoalDuels.keyPasses ?? 0);
    sections.push(
      <Section
        key="back-to-goal-duels"
        phase="hold-up-play"
        title="Back-to-Goal Duels"
        value={total}
        unit="Back-to-goal duels"
        playHref={linkOf(backToGoalDuels)}
        playIconUrl={playIconUrl}
        aside={
          <StatTiles
            playIconUrl={playIconUrl}
            items={[
              { label: "Won", value: won, tone: "green" },
              { label: "Neutral", value: neutral, tone: "grey" },
              { label: "Lost", value: lost, tone: "amber" },
            ]}
          />
        }
        footer={
          <RateBar
            label="Led to a vertical / key pass"
            value={pct(generated, total)}
            note={`${formatCount(generated)} of ${formatCount(total)} duels · ${formatCount(backToGoalDuels.verticalPasses ?? 0)} vertical, ${formatCount(backToGoalDuels.keyPasses ?? 0)} key`}
            segments={[
              { value: generated, tone: "blue" },
              { value: Math.max(total - generated, 0), tone: "grey" },
            ]}
          />
        }
      />,
    );
  } else if (backToGoalDuels) {
    sections.push(
      <Section
        key="back-to-goal-duels"
        phase="hold-up-play"
        title="Back-to-Goal Duels"
        value={backToGoalDuels.heldOff}
        unit="Successful hold-ups"
        playHref={linkOf(backToGoalDuels)}
        playIconUrl={playIconUrl}
        aside={
          <p className="spdf-note">
            Successful playing with his back to goal — held the ball up and brought teammates into the attack.
          </p>
        }
      />,
    );
  }

  /* Slot 2 — featured tall section: Finishing. */

  if (finishing && !chartLayout) {
    const goals = finishing.goals ?? 0;
    const shots = shotSegments(finishing);
    sections.push(
      <Section
        key="finishing"
        phase="finishing"
        title="Finishing"
        value={finishing.shots}
        unit="Total shots"
        playHref={linkOf(finishing)}
        playIconUrl={playIconUrl}
        layout="featured"
        aside={
          <div className="spdf-fin">
            <Donut
              segments={shots.segments}
              size={132}
              thickness={16}
              center={`${pct(finishing.onTarget, finishing.shots)}%`}
              caption={shots.simple ? "accurate" : "on target"}
            />
            <LegendBars segments={shots.segments} total={finishing.shots} />
          </div>
        }
        footer={
          <div className="spdf-col__kpis">
            <KpiTile label={goals === 1 ? "Goal" : "Goals"} value={goals} tone={goals > 0 ? "gold" : "grey"} />
            <KpiTile
              label="Shot accuracy"
              value={`${pct(finishing.onTarget, finishing.shots)}%`}
              tone={finishing.onTarget > 0 ? "green" : "grey"}
            />
          </div>
        }
      />,
    );
  }

  /* Slot 3 — bottom-left standard section. */

  if (chartLayout) {
    // Sections already built above.
  } else if (runsInBehind) {
    sections.push(
      <Section
        key="runs-in-behind"
        phase="attacking"
        title="Runs in Behind"
        value={runsInBehind.runs}
        unit="Runs in behind"
        playHref={linkOf(runsInBehind)}
        playIconUrl={playIconUrl}
        aside={
          <StatTiles
            playIconUrl={playIconUrl}
            items={[
              { label: "Passes Received", value: runsInBehind.received, tone: "blue" },
              { label: "Shot Generated", value: runsInBehind.shots, tone: "grey" },
              { label: "Goal", value: runsInBehind.goals, tone: runsInBehind.goals > 0 ? "gold" : "grey" },
            ]}
          />
        }
        footer={
          <RateBar
            label="Found by a teammate"
            value={pct(runsInBehind.received, runsInBehind.runs)}
            note={`${formatCount(runsInBehind.received)} of ${formatCount(runsInBehind.runs)} runs were found`}
            segments={[
              { value: runsInBehind.received, tone: "blue" },
              { value: runsInBehind.runs - runsInBehind.received, tone: "grey" },
            ]}
          />
        }
      />,
    );
  } else if (backToGoalPlay) {
    const attempts = backToGoalPlay.completed + backToGoalPlay.incomplete;
    sections.push(
      <Section
        key="back-to-goal-play"
        phase="hold-up-play"
        title="Back-to-Goal Play + Key/Vertical Pass"
        value={backToGoalPlay.verticalPasses}
        unit="Vertical passes"
        playHref={linkOf(backToGoalPlay)}
        playIconUrl={playIconUrl}
        aside={
          <StatTiles
            playIconUrl={playIconUrl}
            items={[
              { label: "Key Passes", value: backToGoalPlay.keyPasses, tone: "blue" },
              { label: "Completed", value: backToGoalPlay.completed, tone: "green" },
              { label: "Incomplete", value: backToGoalPlay.incomplete, tone: "amber" },
            ]}
          />
        }
        footer={
          <RateBar
            label="Pass completion"
            value={pct(backToGoalPlay.completed, attempts)}
            note={`${formatCount(backToGoalPlay.completed)} of ${formatCount(attempts)} passes completed${backToGoalPlay.note ? ` · ${backToGoalPlay.note}` : ""}`}
            segments={[
              { value: backToGoalPlay.completed, tone: "green" },
              { value: backToGoalPlay.incomplete, tone: "amber" },
            ]}
          />
        }
      />,
    );
  } else if (offensiveActions) {
    const { passes, duels1v1: duels } = offensiveActions;
    const passTotal = passes.completed + passes.incomplete;
    const finalThirdTotal = passes.finalThirdCompleted + passes.finalThirdIncomplete;
    sections.push(
      <Section
        key="offensive-actions"
        phase="attacking"
        title="Offensive Actions"
        value={passTotal}
        unit="Passes"
        playHref={linkOf(passes) ?? linkOf(offensiveActions)}
        playIconUrl={playIconUrl}
        aside={
          <StatTiles
            playIconUrl={playIconUrl}
            items={[
              { label: "Accurate", value: passes.completed, tone: "green" },
              { label: "Inaccurate", value: passes.incomplete, tone: "amber" },
              { label: "Final Third ✓", value: passes.finalThirdCompleted, tone: "green" },
              { label: "Final Third ✗", value: passes.finalThirdIncomplete, tone: "amber" },
            ]}
          />
        }
        footer={
          <>
            <RateBar
              label="Final-third accuracy"
              value={pct(passes.finalThirdCompleted, finalThirdTotal)}
              note={`${formatCount(passes.finalThirdCompleted)} of ${formatCount(finalThirdTotal)} final-third passes · ${formatCount(passes.completed)} of ${formatCount(passTotal)} overall`}
              segments={[
                { value: passes.finalThirdCompleted, tone: "green" },
                { value: passes.finalThirdIncomplete, tone: "amber" },
              ]}
            />
            <StatTiles
              playIconUrl={playIconUrl}
              items={[
                { label: "1v1 Won", value: duels.won, tone: "green", href: linkOf(duels) },
                { label: "1v1 Lost", value: duels.lost, tone: "amber" },
                { label: "1v1 → Shot", value: duels.shots, tone: "blue" },
              ]}
            />
          </>
        }
      />,
    );
  }

  /* Slot 4 — full-width strip at the bottom. */

  if (chartLayout) {
    // Sections already built above.
  } else if (passing) {
    const share = pct(passing.intoBox, passing.finalThird);
    sections.push(
      <Section
        key="passing"
        phase="attacking"
        title="Passing"
        value={passing.finalThird}
        unit="Final-third passes"
        playHref={linkOf(passing)}
        playIconUrl={playIconUrl}
        layout="strip"
        aside={
          <StatTiles
            playIconUrl={playIconUrl}
            items={[
              { label: "Into the Box", value: passing.intoBox, tone: "blue" },
              { label: "Into-Box Share", value: `${share}%`, tone: "grey" },
            ]}
          />
        }
        footer={
          <RateBar
            label="Into the box"
            value={share}
            note={`${formatCount(passing.intoBox)} of ${formatCount(passing.finalThird)} final-third passes`}
            segments={[
              { value: passing.intoBox, tone: "blue" },
              { value: passing.finalThird - passing.intoBox, tone: "grey" },
            ]}
          />
        }
      />,
    );
  } else if (oneVoneFinishing) {
    sections.push(
      <Section
        key="one-v-one"
        phase="finishing"
        title="1v1 + Finishing"
        value={oneVoneFinishing.duelsWon}
        valueNode={
          oneVoneFinishing.total != null ? (
            <span>
              <span className="spdf-section__value-part">{formatCount(oneVoneFinishing.duelsWon)}/</span>
              {formatCount(oneVoneFinishing.total)}
            </span>
          ) : undefined
        }
        unit={
          oneVoneFinishing.total == null
            ? "1v1 duels won"
            : oneVoneFinishing.duelsWon === 0
              ? `${oneVoneFinishing.total} 1v1 duels, none won`
              : `${oneVoneFinishing.duelsWon} of ${oneVoneFinishing.total} 1v1 duels won`
        }
        playHref={linkOf(oneVoneFinishing)}
        playIconUrl={playIconUrl}
        layout="strip"
        aside={
          <StatTiles
            playIconUrl={playIconUrl}
            items={[
              { label: "Shots after a 1v1", value: oneVoneFinishing.shots, tone: "grey" },
              { label: "Goal", value: oneVoneFinishing.goals, tone: oneVoneFinishing.goals > 0 ? "gold" : "grey" },
            ]}
          />
        }
        footer={
          <RateBar
            label="Conversion"
            value={pct(oneVoneFinishing.goals, oneVoneFinishing.shots)}
            note={
              oneVoneFinishing.shots > 0
                ? `${formatCount(oneVoneFinishing.goals)} of ${formatCount(oneVoneFinishing.shots)} shots scored`
                : "No shots after a 1v1"
            }
            segments={[
              { value: oneVoneFinishing.goals, tone: "green" },
              { value: Math.max(oneVoneFinishing.shots - oneVoneFinishing.goals, 0), tone: "grey" },
            ]}
          />
        }
      />,
    );
  }

  const gridClass = chartLayout
    ? " spdf-grid--columns"
    : sections.length === 3 && finishing
      ? " spdf-grid--featured"
      : sections.length === 3
        ? " spdf-grid--three"
        : sections.length === 4
          ? " spdf-grid--four"
          : "";

  return (
    <article className="stats-pdf" aria-hidden="true">
      <aside className="spdf-side">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt="" className="spdf-side__logo" />
        <div className="spdf-side__photo" data-pdf-bg={photoUrl} style={{ backgroundImage: `url(${photoUrl})` }} />
        <div className="spdf-side__identity">
          <p className="spdf-side__label">Athlete</p>
          <h2 className="spdf-side__name">{player.name}</h2>
          <p className="spdf-side__club">
            {clubLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={clubLogoUrl} alt="" className="spdf-side__club-logo" />
            ) : null}
            {player.club}
          </p>
        </div>
        <p className="spdf-side__slogan">{BRAND.slogan}</p>
      </aside>

      <div className="spdf-main">
        <header className="spdf-head">
          <div>
            <p className="spdf-head__eyebrow">
              <span className="spdf-head__mark" />
              {BRAND.legal}
            </p>
            <h1 className="spdf-head__title">{meta.title}</h1>
          </div>
          <div className="spdf-head__meta">
            <span className="spdf-head__match">
              {opponentLogoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={opponentLogoUrl} alt="" className="spdf-head__logo" />
              ) : null}
              {meta.subtitle}
            </span>
            {fixtures?.length ? (
              <span className={`spdf-head__fixtures${fixtures.length > 3 ? " spdf-head__fixtures--compact" : ""}`}>
                {fixtures.map((fixture) => (
                  <span key={fixture.id} className="spdf-head__fixture">
                    {fixture.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={fixture.logo} alt="" className="spdf-head__fixture-logo" />
                    ) : null}
                    {fixtures.length > 3 ? null : fixture.shortLabel}
                    {fixture.minutes ? <em>{fixture.minutes}&apos;</em> : null}
                  </span>
                ))}
              </span>
            ) : null}
          </div>
        </header>

        <div className={`spdf-grid${gridClass}`}>{sections}</div>

        <footer className="spdf-foot">
          <span>{BRAND.name}</span>
          <span>
            {player.name} · {meta.title}
          </span>
        </footer>
      </div>
    </article>
  );
}
