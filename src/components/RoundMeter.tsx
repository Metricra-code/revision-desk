interface Props {
  used: number;
  included: number;
}

export function RoundMeter({ used, included }: Props) {
  const total = Math.max(used, included);
  const label = `已用 ${used} 輪，合約含 ${included} 輪`;
  return (
    <span role="img" aria-label={label} title={label} className="inline-flex gap-1">
      {Array.from({ length: total }, (_, i) => {
        const isExtra = i >= included;
        const isUsed = i < used;
        const tone = isExtra
          ? "border-stamp bg-stamp"
          : isUsed
            ? "border-ink bg-ink"
            : "border-ink-soft/50 bg-transparent";
        return <span key={i} className={`size-3 border ${tone}`} />;
      })}
    </span>
  );
}
