import React from "react";
import { Star, ShieldAlert, Award } from "lucide-react";

interface ScoreDisplayProps {
  qualityScore: number | null;
  horrorScore: number | null;
  dramaScore: number | null;
  mysteryScore: number | null;
  twistScore: number | null;
}

export function ScoreDisplay({
  qualityScore,
  horrorScore,
  dramaScore,
  mysteryScore,
  twistScore,
}: ScoreDisplayProps) {
  // Score level helpers
  function getScoreColorClass(score: number | null) {
    if (score === null) return "bg-muted text-muted-foreground";
    if (score >= 80) return "bg-emerald-500 text-emerald-50";
    if (score >= 60) return "bg-amber-500 text-amber-50";
    return "bg-neutral-400 text-neutral-50";
  }

  function getBarColorClass(score: number | null) {
    if (score === null) return "bg-muted";
    if (score >= 80) return "bg-emerald-500";
    if (score >= 65) return "bg-amber-500";
    if (score >= 50) return "bg-yellow-500";
    return "bg-slate-400 dark:bg-slate-600";
  }

  function getQualityDescription(score: number | null) {
    if (score === null) return "Unranked";
    if (score >= 90) return "Masterpiece";
    if (score >= 80) return "Outstanding";
    if (score >= 70) return "Very Good";
    if (score >= 60) return "Good";
    if (score >= 50) return "Average";
    return "Poor";
  }

  const genres = [
    { name: "Horror", value: horrorScore, color: "from-red-500 to-red-600" },
    { name: "Drama", value: dramaScore, color: "from-blue-500 to-blue-600" },
    { name: "Mystery", value: mysteryScore, color: "from-purple-500 to-purple-600" },
    { name: "Twist", value: twistScore, color: "from-amber-500 to-orange-500" },
  ];

  return (
    <div className="flex flex-col gap-6 p-5 border border-border bg-card rounded-xl shadow-xs">
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <Award className="w-5 h-5 text-purple-500" />
        <h3 className="font-bold text-foreground">AI Score Analysis</h3>
      </div>

      {/* Main Quality Gauge Card */}
      {qualityScore !== null ? (
        <div className="flex flex-col items-center justify-center p-4 bg-muted/30 rounded-lg border border-border/50 text-center">
          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Overall Quality
          </span>
          <div className="relative flex items-center justify-center mt-3">
            {/* Circular representation or large text */}
            <div className={`w-20 h-20 rounded-full flex flex-col items-center justify-center border-4 ${
              qualityScore >= 80 
                ? "border-emerald-500/20 text-emerald-500" 
                : qualityScore >= 60 
                  ? "border-amber-500/20 text-amber-500" 
                  : "border-slate-500/20 text-slate-500"
            }`}>
              <span className="text-2xl font-black">{qualityScore}</span>
              <span className="text-[10px] font-bold text-muted-foreground">/100</span>
            </div>
          </div>
          <span className="mt-3 text-sm font-bold text-foreground">
            {getQualityDescription(qualityScore)}
          </span>
        </div>
      ) : (
        <div className="text-center p-4 bg-muted/20 border border-border/50 rounded-lg text-muted-foreground text-sm">
          No quality score assigned
        </div>
      )}

      {/* Genre Score Progress Bars */}
      <div className="space-y-4">
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
          Genre Metrics
        </span>
        {genres.map((genre) => {
          const score = genre.value ?? 0;
          return (
            <div key={genre.name} className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-semibold">
                <span className="text-muted-foreground">{genre.name}</span>
                <span className="text-foreground">{score > 0 ? `${score}%` : "0%"}</span>
              </div>
              <div className="w-full h-2.5 bg-secondary rounded-full overflow-hidden border border-border/20">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${getBarColorClass(genre.value)}`}
                  style={{ width: `${score}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
