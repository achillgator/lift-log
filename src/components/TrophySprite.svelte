<!-- The pixel trophy: a 16 x 16 sprite in the parent's color plus one darker facet. Progress only, and only as a Tweak. -->
<script lang="ts">
  let { size = 24 }: { size?: number } = $props();

  // x = color, o = darker facet.
  const ROWS = [
    '................',
    '...xxxxxxxxoo...',
    '.xxxxxxxxxxoooo.',
    '.x.xxxxxxxxoo.o.',
    '.x.xxxxxxxxoo.o.',
    '.xxxxxxxxxxoooo.',
    '...xxxxxxxxoo...',
    '....xxxxxxoo....',
    '.....xxxxoo.....',
    '......xxoo......',
    '.......xo.......',
    '.......xo.......',
    '......xxoo......',
    '....xxxxxxoo....',
    '....xxxxxxoo....',
    '................',
  ];
  const path = (mark: string) =>
    ROWS.flatMap((row, y) => [...row.matchAll(new RegExp(`${mark}+`, 'g'))].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`)).join('');
  const main = path('x');
  const facet = path('o');
</script>

<svg width={size} height={size} viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
  <path d={main} fill="currentColor" />
  <path class="facet" d={facet} />
</svg>

<style>
  .facet { fill: color-mix(in srgb, currentColor 62%, #000); }
</style>
