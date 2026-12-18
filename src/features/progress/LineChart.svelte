<!--
  Hand-rolled SVG line chart. Time on x (one day = one unit), values on y.
  Monotone-cubic between real points only; lines break across gaps over 3 weeks.
  Tap-and-drag (or arrow keys) to scrub; the readout above the plot shows the date and values.
-->
<script lang="ts" module>
  export interface ChartPoint { date: string; value: number; }
  export interface ChartSeries {
    key: string;
    points: ChartPoint[];
    /** Written on the chart where the line starts, in place of a legend. */
    name?: string;
    /** main: the accent at --chart-line. secondary: a hairline in the secondary text color. faint: 1 px + small dots at 25% opacity. */
    tone: 'main' | 'secondary' | 'faint';
    /** PR dates (main series only): a short hairline up from the line, labelled where there is room. */
    markers?: string[];
  }
</script>

<script lang="ts">
  import { dayNumber, monotonePath, nearestIndex, splitGaps } from '../../lib/stats';
  import { niceTicks, spaced } from '../../components/scale';
  import { formatDate, formatShortDate } from './format';

  interface Props {
    series: ChartSeries[];
    /** x-domain start and end (YYYY-MM-DD). */
    from: string;
    to: string;
    today: string;
    /** Readout lines for a scrubbed date. */
    describe: (date: string) => string[];
    /** Readout lines when not scrubbing (latest value). */
    summary: string[];
    yFormat?: (v: number) => string;
    label: string;
    height?: number;
    /** Changes re-run the draw-in animation. */
    animateKey?: string;
  }

  let { series, from, to, today, describe, summary, yFormat = (v) => String(Math.round(v)), label, height = 168, animateKey = '' }: Props = $props();

  let width = $state(0);
  let scrubDate: string | undefined = $state();

  // The y scale is a ruler down the right edge.
  const pad = { top: 30, right: 52, bottom: 26, left: 2 };

  const allPoints = $derived(series.flatMap((s) => s.points));
  const x0 = $derived(dayNumber(from));
  const x1 = $derived(Math.max(dayNumber(to), x0 + 1));
  const yDomain = $derived.by(() => {
    const vs = allPoints.map((p) => p.value);
    let lo = Math.min(...vs);
    let hi = Math.max(...vs);
    if (!Number.isFinite(lo)) return [0, 1];
    if (hi === lo) {
      const d = Math.max(Math.abs(hi) * 0.05, 1);
      lo -= d;
      hi += d;
    }
    const p = (hi - lo) * 0.1;
    // Named lines need room for the name under the lowest one.
    return [lo - (series.some((s) => s.name) ? p * 2.8 : p), hi + p];
  });

  const plotW = $derived(Math.max(1, width - pad.left - pad.right));
  const plotH = $derived(height - pad.top - pad.bottom);
  const xOf = (date: string) => pad.left + ((dayNumber(date) - x0) / (x1 - x0)) * plotW;
  const yOf = (v: number) => pad.top + (1 - (v - yDomain[0]) / (yDomain[1] - yDomain[0])) * plotH;

  const drawn = $derived(
    series.map((s) => ({
      ...s,
      runs: splitGaps(s.points).map((run) => ({
        d: monotonePath(run.map((p) => ({ x: xOf(p.date), y: yOf(p.value) }))),
        single: run.length === 1 ? run[0] : undefined,
      })),
      dots: s.points.map((p) => ({ x: xOf(p.date), y: yOf(p.value) })),
      prs: prMarks(s),
      nameAt: nameSpot(s),
    })),
  );

  // The name sits where the line starts, on the side the line is moving away from.
  function nameSpot(s: ChartSeries) {
    const first = s.points[0];
    if (!s.name || !first) return undefined;
    const x = xOf(first.date);
    const near = s.points.filter((p) => xOf(p.date) - x < 48);
    const rising = near[near.length - 1].value >= first.value;
    // PR labels always sit above the line, so a name near one goes below.
    const below = rising || prMarks(s).some((m) => m.labelled && m.x - x < 60);
    return { x, y: yOf(first.value) + (below ? 18 : -10) };
  }

  function prMarks(s: ChartSeries) {
    const marks = s.points.filter((p) => s.markers?.includes(p.date)).map((p) => ({ x: xOf(p.date), y: yOf(p.value), text: `PR ${yFormat(p.value)}` }));
    const labelled = spaced(marks.map((m) => m.x), 56);
    return marks.map((m, i) => ({ ...m, labelled: labelled[i] }));
  }

  const yTicks = $derived(niceTicks(yDomain[0], yDomain[1], 3));
  // Two labels that round to the same text would read as a mistake, so the second one goes.
  const yLabels = $derived(yTicks.major.map((v, i) => (i && yFormat(v) === yFormat(yTicks.major[i - 1]) ? '' : yFormat(v))));
  // One tick a week, or one every 30 days once weeks would blur together, counted back from the right edge.
  const xTicks = $derived.by(() => {
    const step = x1 - x0 > 200 ? 30 : 7;
    const out: number[] = [];
    for (let d = x1; d >= x0; d -= step) out.push(pad.left + ((d - x0) / (x1 - x0)) * plotW);
    return out;
  });

  const dates = $derived([...new Set(allPoints.map((p) => p.date))].sort());
  const xs = $derived(dates.map(xOf));
  const scrubX = $derived(scrubDate ? xOf(scrubDate) : 0);
  const scrubDots = $derived(
    scrubDate
      ? series.flatMap((s) => s.points.filter((p) => p.date === scrubDate).map((p) => ({ tone: s.tone, y: yOf(p.value) })))
      : [],
  );
  const readout = $derived(scrubDate ? [formatDate(scrubDate, today), ...describe(scrubDate)] : summary);

  let svg: SVGSVGElement | undefined = $state();
  let dragging = false;

  function scrubAt(clientX: number) {
    if (!svg || !dates.length) return;
    const rect = svg.getBoundingClientRect();
    scrubDate = dates[nearestIndex(xs, clientX - rect.left)];
  }
  function down(e: PointerEvent) {
    dragging = true;
    svg?.setPointerCapture(e.pointerId);
    scrubAt(e.clientX);
  }
  function move(e: PointerEvent) {
    if (dragging) scrubAt(e.clientX);
  }
  function up() {
    dragging = false;
    scrubDate = undefined;
  }
  function key(e: KeyboardEvent) {
    if (!dates.length) return;
    const i = scrubDate ? dates.indexOf(scrubDate) : dates.length;
    if (e.key === 'ArrowLeft') scrubDate = dates[Math.max(0, i - 1)];
    else if (e.key === 'ArrowRight') scrubDate = dates[Math.min(dates.length - 1, scrubDate ? i + 1 : dates.length - 1)];
    else if (e.key === 'Escape') scrubDate = undefined;
    else return;
    e.preventDefault();
  }
</script>

<div class="readout num" aria-live="polite">
  {#each readout as line, i}<span class:lead={i === 0} class:is-pr={line === 'PR'}>{line}</span>{/each}
</div>
<div class="plot" bind:clientWidth={width} style:height="{height}px">
  {#if width > 0}
    <svg
      bind:this={svg}
      {width}
      {height}
      role="slider"
      tabindex="0"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.max(0, dates.length - 1)}
      aria-valuenow={scrubDate ? dates.indexOf(scrubDate) : dates.length - 1}
      aria-valuetext={readout.join(', ')}
      onpointerdown={down}
      onpointermove={move}
      onpointerup={up}
      onpointercancel={up}
      onkeydown={key}
      onblur={() => (scrubDate = undefined)}
    >
      <line class="axis" x1={pad.left} x2={width - pad.right} y1={height - pad.bottom} y2={height - pad.bottom} />
      <text class="tick" x={pad.left} y={height - 6}>{formatShortDate(from, today)}</text>
      <text class="tick" x={width - pad.right} y={height - 6} text-anchor="end">{formatShortDate(to, today)}</text>
      {#each xTicks as x}<line class="axis" x1={x} x2={x} y1={height - pad.bottom} y2={height - pad.bottom + 5} />{/each}
      <line class="axis" x1={width - pad.right + 8} x2={width - pad.right + 8} y1={pad.top} y2={height - pad.bottom} />
      {#each yTicks.minor as v}<line class="axis" x1={width - pad.right + 8} x2={width - pad.right + 11} y1={yOf(v)} y2={yOf(v)} />{/each}
      {#each yTicks.major as v, i}
        <line class="axis" x1={width - pad.right + 8} x2={width - pad.right + 15} y1={yOf(v)} y2={yOf(v)} />
        <text class="tick" x={width} y={yOf(v) + 4} text-anchor="end">{yLabels[i]}</text>
      {/each}

      {#key animateKey + width}
        {#each drawn as s (s.key)}
          <g class="series {s.tone}">
            {#each s.runs as run}
              {#if run.single}
                <circle class="dot lone" cx={xOf(run.single.date)} cy={yOf(run.single.value)} r={s.tone === 'main' ? 3.5 : 2.5} />
              {:else}
                <path class="line draw" d={run.d} pathLength="1" />
              {/if}
            {/each}
            {#if s.tone === 'faint'}
              {#each s.dots as dot}<circle class="dot" cx={dot.x} cy={dot.y} r="2" />{/each}
            {/if}
            {#each s.prs as m}
              <line class="pr" x1={m.x} x2={m.x} y1={m.y - 4} y2={m.y - (m.labelled ? 14 : 9)} />
              {#if m.labelled}<text class="pr-label" x={Math.min(m.x, width - pad.right)} y={Math.max(10, m.y - 18)} text-anchor={m.x < 28 ? 'start' : m.x > width - pad.right - 24 ? 'end' : 'middle'}>{m.text}</text>{/if}
            {/each}
            {#if s.nameAt}<text class="name" x={s.nameAt.x} y={s.nameAt.y}>{s.name}</text>{/if}
          </g>
        {/each}
      {/key}

      {#if scrubDate}
        <line class="rule" x1={scrubX} x2={scrubX} y1={pad.top} y2={height - pad.bottom} />
        {#each scrubDots as dot}<circle class="scrub-dot {dot.tone}" cx={scrubX} cy={dot.y} r="5" />{/each}
      {/if}
    </svg>
  {/if}
</div>

<style>
  .readout { display: flex; flex-wrap: wrap; gap: 4px 12px; min-height: 2.6em; align-content: flex-start; font-size: 0.8125rem; color: var(--text-2); }
  .readout .lead { color: var(--text); font-weight: 600; }
  .readout .is-pr { color: var(--pr); font-weight: 600; }
  .plot { position: relative; }
  svg { display: block; touch-action: pan-y; user-select: none; -webkit-user-select: none; overflow: visible; }
  svg:focus { outline: none; }
  svg:focus-visible { outline: 2px solid var(--text); outline-offset: 2px; border-radius: 4px; }
  .axis { stroke: var(--tick); stroke-width: 1; shape-rendering: crispEdges; }
  .tick, .name, .pr-label { font-family: var(--font-num); font-size: 12px; font-variant-numeric: tabular-nums; }
  .tick { fill: var(--text-3); }
  .name { fill: var(--text-2); }
  .pr-label { fill: var(--text); font-weight: 600; }
  .line { fill: none; stroke-linecap: round; stroke-linejoin: round; }
  .main .line { stroke: var(--accent); stroke-width: var(--chart-line); }
  .main .dot { fill: var(--accent); }
  .secondary .line { stroke: var(--text-2); stroke-width: 1; }
  .secondary .dot { fill: var(--text-2); }
  .faint { opacity: 0.25; }
  .faint .line { stroke: var(--text); stroke-width: 1; }
  .faint .dot { fill: var(--text); }
  .pr { stroke: var(--text); stroke-width: 1; }
  .rule { stroke: var(--text-2); stroke-width: 1; }
  .scrub-dot { fill: var(--surface); stroke-width: 2; stroke: var(--text-2); }
  .scrub-dot.main { stroke: var(--accent); }
  .scrub-dot.faint { stroke: var(--text-2); }

  .draw { stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw calc(var(--motion) * 2) cubic-bezier(0.22, 1, 0.36, 1) forwards; }
  .dot, .pr, .pr-label { animation: fade calc(var(--motion) * 0.8) ease-out calc(var(--motion) * 1.8) both; }
  .faint .dot { animation-delay: 0ms; }
  @keyframes draw { to { stroke-dashoffset: 0; } }
  @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) {
    .draw { stroke-dasharray: none; stroke-dashoffset: 0; animation: fade 200ms ease-out both; }
    .dot, .pr, .pr-label { animation: fade 200ms ease-out both; }
  }
</style>
