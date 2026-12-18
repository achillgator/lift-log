<!-- Glyph or sprite, picked by the --trophy-sprite token (0 = line art, 1 = pixels). Both share one cell. -->
<script lang="ts">
  import TrophyGlyph from './TrophyGlyph.svelte';
  import TrophySprite from './TrophySprite.svelte';
  import { tierColor } from './tiers';

  /** tier: 0..4 = Bronze..Diamond, -1 or undefined = no hue. */
  let { tier, size = 24 }: { tier?: number; size?: number } = $props();
</script>

<span class="art" style:color={tierColor(tier)} style:width="{size}px" style:height="{size}px" aria-hidden="true">
  <span class="glyph"><TrophyGlyph {size} /></span>
  <span class="sprite"><TrophySprite {size} /></span>
</span>

<style>
  .art { display: inline-grid; flex: none; }
  .art > span { grid-area: 1 / 1; display: grid; }
  .glyph { opacity: calc(1 - var(--trophy-sprite)); }
  .sprite { opacity: var(--trophy-sprite); }
</style>
