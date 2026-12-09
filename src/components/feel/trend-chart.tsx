/** Gráfico simples em SVG, com resumo em texto e tabela para leitores de ecrã. */
export function TrendChart({
  title,
  points,
  max,
  min = 0,
  kind,
  summary,
  formatDate,
  emptyText,
}: {
  title: string;
  points: { date: string; value: number | null }[];
  max: number;
  min?: number;
  kind: "line" | "bar";
  summary: string | null;
  formatDate: (d: string) => string;
  emptyText: string;
}) {
  const W = 320;
  const H = 120;
  const pad = 8;
  const has = points.some((p) => p.value != null);
  const x = (i: number) => pad + (points.length === 1 ? (W - 2 * pad) / 2 : (i * (W - 2 * pad)) / (points.length - 1));
  const span = Math.max(1e-6, max - min);
  const y = (v: number) => H - pad - ((Math.min(Math.max(v, min), max) - min) / span) * (H - 2 * pad);

  const segments: string[] = [];
  let current = "";
  points.forEach((p, i) => {
    if (p.value == null) {
      if (current) segments.push(current);
      current = "";
    } else current += `${current ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)} `;
  });
  if (current) segments.push(current);
  const barW = Math.max(2, (W - 2 * pad) / points.length - 2);

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-lg font-semibold">{title}</figcaption>
      {has ? (
        <>
          <svg viewBox={`0 0 ${W} ${H}`} className="h-32 w-full" aria-hidden preserveAspectRatio="none">
            <line x1={pad} x2={W - pad} y1={H - pad} y2={H - pad} className="stroke-border" strokeWidth="1" />
            {kind === "line"
              ? segments.map((d, i) => <path key={i} d={d} fill="none" className="stroke-primary" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />)
              : points.map((p, i) =>
                  p.value ? (
                    <rect key={p.date} x={x(i) - barW / 2} y={y(p.value)} width={barW} height={H - pad - y(p.value)} rx="2" className="fill-secondary-ink" />
                  ) : null,
                )}
            {kind === "line"
              ? points.map((p, i) => (p.value != null ? <circle key={p.date} cx={x(i)} cy={y(p.value)} r="3.5" className="fill-primary" /> : null))
              : null}
          </svg>
          {summary ? <p className="text-muted">{summary}</p> : null}
          <table className="sr-only">
            <caption>{title}</caption>
            <tbody>
              {points
                .filter((p) => p.value != null)
                .map((p) => (
                  <tr key={p.date}>
                    <th scope="row">{formatDate(p.date)}</th>
                    <td>{p.value}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </>
      ) : (
        <p className="text-muted">{emptyText}</p>
      )}
    </figure>
  );
}
