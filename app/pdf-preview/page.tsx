import { StatsGamePdfSheet } from "@/components/StatsGamePdfSheet";
import { BRAND } from "@/lib/brand";
import { combinedMatch, getStatsReport, perGameMatch, projectedMatch, toGameStats } from "@/lib/stats";

type PdfPreviewPageProps = {
  searchParams: Promise<{ match?: string; proj?: string }>;
};

/** Dev-only route that renders the PDF sheet visible for screenshots/review. */
export default async function PdfPreviewPage({ searchParams }: PdfPreviewPageProps) {
  const { match: matchId, proj } = await searchParams;
  const report = getStatsReport();
  const fest = report.matches.filter((item) => item.event === "Fest");
  const found =
    matchId === "fest" && fest.length > 0
      ? combinedMatch(fest, "fest", "Fest")
      : matchId === "season" || matchId === "season-per-game"
        ? matchId === "season"
          ? combinedMatch(report.matches, "season", "Season")
          : perGameMatch(combinedMatch(report.matches, "season", "Season"))
        : (report.matches.find((item) => item.id === matchId) ?? report.matches[0]);
  const match = proj && found.minutes && found.minutes < 90 ? projectedMatch(found) : found;
  const stats = toGameStats(report, match);

  return (
    <StatsGamePdfSheet
      stats={stats}
      photoUrl={stats.player.photo}
      logoUrl={BRAND.logoTrimmed}
      playIconUrl="/brand/play-icon.png"
      clubLogoUrl={stats.player.clubLogo}
      opponentLogoUrl={stats.opponentLogo}
    />
  );
}
