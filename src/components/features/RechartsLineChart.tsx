import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  TooltipProps,
} from 'recharts';
import { SimulationRun, SpeciesKey } from '@/types/simulation';

// ── Sample data (used when no simulation runs exist) ──────────────────────────
const SAMPLE_DATA = Array.from({ length: 50 }, (_, i) => {
  const x = i * 0.5;
  return {
    x: parseFloat(x.toFixed(2)),
    y: parseFloat((Math.sin(x) * 60 + 80 + Math.random() * 20).toFixed(2)),
  };
});

// ── Custom Tooltip ─────────────────────────────────────────────────────────────
function CustomTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="px-3 py-2 rounded-lg border border-border bg-card text-xs font-mono shadow-lg">
      <p className="text-muted-foreground mb-1">t = {Number(label).toFixed(3)}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey as string} style={{ color: entry.color }}>
          {entry.name}: {Number(entry.value).toFixed(2)}
        </p>
      ))}
    </div>
  );
}

// ── Props ──────────────────────────────────────────────────────────────────────
interface RechartsLineChartProps {
  /** Optional simulation runs to plot. Falls back to sample data when empty. */
  runs?: SimulationRun[];
  hiddenRuns?: Set<string>;
  species?: SpeciesKey;
  color?: string;
}

export default function RechartsLineChart({
  runs = [],
  hiddenRuns = new Set(),
  species = 'cyclin',
  color = '#00d4ff',
}: RechartsLineChartProps) {
  const visibleRuns = runs.filter((r) => !hiddenRuns.has(r.id));
  const usingSampleData = visibleRuns.length === 0;

  // ── Build chart data ─────────────────────────────────────────────────────────
  // When runs exist: sample each run at 300 evenly-spaced time points.
  // When no runs: use the built-in sine-wave sample.
  const { data, lines } = (() => {
    if (usingSampleData) {
      return {
        data: SAMPLE_DATA,
        lines: [{ key: 'y', name: 'Жишиг өгөгдөл', color }],
      };
    }

    // Global tMax
    const tMax = Math.max(...visibleRuns.map((r) => r.result.time.at(-1) ?? 0));
    if (tMax <= 0) return { data: SAMPLE_DATA, lines: [] };

    const NUM_SAMPLES = 300;
    const step = tMax / (NUM_SAMPLES - 1);

    const data = Array.from({ length: NUM_SAMPLES }, (_, i) => {
      const t = parseFloat((i * step).toFixed(4));
      const point: Record<string, number> = { x: t };

      visibleRuns.forEach((run) => {
        const times = run.result.time;
        const vals = run.result[species];
        if (!vals) return;
        // Binary search — step-interpolate (last value carried forward)
        let lo = 0, hi = times.length - 1;
        if (t <= times[0]) { point[run.id] = vals[0]; return; }
        if (t >= times[hi]) { point[run.id] = vals[hi]; return; }
        while (lo < hi) {
          const mid = Math.floor((lo + hi + 1) / 2);
          if (times[mid] <= t) lo = mid; else hi = mid - 1;
        }
        point[run.id] = vals[lo];
      });

      return point;
    });

    const lines = visibleRuns.map((run) => ({
      key: run.id,
      name: `#${run.runNumber}`,
      color: run.color,
    }));

    return { data, lines };
  })();

  return (
    <div className="flex flex-col gap-3">
      {/* Panel header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-widest text-foreground">
            Recharts Хурдан Харагдац
          </h3>
          <p className="text-[10px] font-mono text-muted-foreground mt-0.5">
            {usingSampleData
              ? 'Жишиг синусын өгөгдөл · симуляци ажиллуулснаар шинэчлэгдэнэ'
              : `${visibleRuns.length} траектори · ${species} · Recharts LineChart`}
          </p>
        </div>
        {usingSampleData && (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-400/10 border border-amber-400/20 text-amber-400">
            Sample data
          </span>
        )}
      </div>

      {/* Chart — ResponsiveContainer supplies the width; height is explicit */}
      <div style={{ width: '100%', height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 8, right: 16, left: 0, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />

            <XAxis
              dataKey="x"
              type="number"
              domain={['dataMin', 'dataMax']}
              tickFormatter={(v: number) => v.toFixed(1)}
              tick={{ fill: 'hsl(215,20%,50%)', fontSize: 10, fontFamily: 'monospace' }}
              axisLine={{ stroke: 'hsl(220,20%,16%)' }}
              tickLine={false}
              label={{
                value: 'Хугацаа (t)',
                position: 'insideBottomRight',
                offset: -4,
                fill: 'hsl(215,20%,42%)',
                fontSize: 10,
                fontFamily: 'monospace',
              }}
            />

            <YAxis
              tick={{ fill: 'hsl(215,20%,50%)', fontSize: 10, fontFamily: 'monospace' }}
              axisLine={{ stroke: 'hsl(220,20%,16%)' }}
              tickLine={false}
              tickFormatter={(v: number) => v.toFixed(0)}
              label={{
                value: usingSampleData ? 'y' : 'Молекул тоо',
                angle: -90,
                position: 'insideLeft',
                offset: 12,
                fill: 'hsl(215,20%,42%)',
                fontSize: 10,
                fontFamily: 'monospace',
              }}
              width={42}
            />

            <Tooltip content={<CustomTooltip />} />

            <Legend
              iconType="plainline"
              iconSize={18}
              wrapperStyle={{
                fontSize: 10,
                fontFamily: 'monospace',
                color: 'hsl(215,20%,55%)',
                paddingTop: 4,
              }}
            />

            {lines.map((ln) => (
              <Line
                key={ln.key}
                type="monotone"
                dataKey={ln.key}
                name={ln.name}
                stroke={ln.color}
                strokeWidth={visibleRuns.length > 1 ? 1 : 2}
                strokeOpacity={visibleRuns.length > 1 ? 0.55 : 1}
                dot={false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
