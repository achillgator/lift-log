<!--
  A trophy as a measuring scale: the five tier thresholds are labelled ticks in lb at today's bodyweight, the best
  e1RM is the marker, and the part already passed takes the tier's color. Linear in lb, so the gaps are true.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { cubicOut } from 'svelte/easing';
  import { Tween } from 'svelte/motion';
  import { trophyRank, type Tiers } from '../lib/stats';
  import { motionMs, reducedMotion } from './motion';
  import { multiples, pct, rulerDomain } from './scale';
  import { tierColor } from './tiers';
  import TrophyArt from './TrophyArt.svelte';

  interface Props {
    name: string;
    e1rmLb?: number;
    bodyweightLb?: number;
    /** Five ascending thresholds, x bodyweight. */
    tiers?: Tiers;
    /** The e1RM last shown: plays the tier-up once, the marker sliding from here to e1rmLb. */
    fromLb?: number;
  }
  let { name, e1rmLb, bodyweightLb, tiers, fromLb }: Props = $props();

  const rank = $derived(e1rmLb !== undefined && bodyweightLb && tiers ? trophyRank(e1rmLb, bodyweightLb, tiers) : undefined);
  const thresholds = $derived(bodyweightLb && tiers ? tiers.map((t) => t * bodyweightLb) : []);
  const domain = $derived(rulerDomain(thresholds, e1rmLb ?? 0, fromLb ?? e1rmLb ?? 0));
  // The whole lb that reaches a tier, so the label always equals the e1RM plus "N lb to".
  const need = (lb: number) => Math.ceil(lb - 1e-6);
  const at = (lb: number) => pct(lb, domain[0], domain[1]);
  const minors = $derived(thresholds.length ? multiples(domain[0], domain[1], domain[1] - domain[0] > 150 ? 10 : 5) : []);

  // The marker rests at the e1RM; only a tier-up moves it, once.
  let slide = $state.raw<Tween<number>>();
  let faded = $state(false);
  onMount(() => {
    if (fromLb === undefined || e1rmLb === undefined) return;
    if (reducedMotion()) {
      faded = true;
      return;
    }
    slide = new Tween(fromLb, { duration: motionMs() * 1.6, delay: motionMs(), easing: cubicOut });
    void slide.set(e1rmLb);
  });
  const marker = $derived(slide?.current ?? e1rmLb ?? 0);
  // The hue changes as the marker crosses the threshold, not before.
  const shown = $derived(rank && bodyweightLb && tiers ? trophyRank(marker, bodyweightLb, tiers) : undefined);
  const ranked = $derived(!!shown && shown.tier >= 0);

  const caption = $derived.by(() => {
    if (e1rmLb === undefined) return `Log ${name} to rank`;
    if (!bodyweightLb) return 'Add bodyweight to rank';
    if (!rank) return 'No tiers set';
    return `${rank.ratio.toFixed(2)}× bodyweight · ${rank.next ? `${rank.next.lbToGo} lb to ${rank.next.name}` : 'Top tier'}`;
  });
</script>

<div class="trophy" style:--tier={tierColor(shown?.tier)}>
  <div class="head">
    <span class="colon-label">{name}</span>
    {#if shown}<span class="tier"><TrophyArt tier={shown.tier} size={20} />{shown.tierName}</span>{/if}
  </div>
  <p class="value">
    <span class="big-number" class:none={e1rmLb === undefined}>{e1rmLb === undefined ? '—' : Math.round(e1rmLb)}</span>{#if e1rmLb !== undefined}<span class="num-unit">lb e1RM</span>{/if}
  </p>
  <p class="footnote num">{caption}</p>
  {#if rank}
    <div class="scale" class:faded aria-hidden="true">
      <span class="base"></span>
      {#if ranked}<span class="passed" style:width="{at(marker)}%"></span>{/if}
      {#each minors as lb (lb)}<span class="tick minor" class:on={ranked && lb <= marker} style:left="{at(lb)}%"></span>{/each}
      {#each thresholds as lb, i (i)}
        <span class="tick major" class:on={lb <= marker + 1e-6} style:left="{at(lb)}%"></span>
        <span class="lb num" style:left="{at(lb)}%">{need(lb)}</span>
      {/each}
      <span class="marker" style:left="{at(marker)}%"></span>
    </div>
  {/if}
</div>

<style>
  .trophy { display: flex; flex-direction: column; }
  .head { display: flex; align-items: center; justify-content: space-between; min-height: 20px; margin-bottom: var(--gap-1); }
  .tier { display: inline-flex; align-items: center; gap: var(--gap-2); font-size: 0.8125rem; font-weight: 600; }
  .value { margin: 0 0 var(--gap-2); }
  .none { color: var(--text-3); }
  .scale { position: relative; height: 44px; margin-top: var(--gap-3); }
  .scale > span { position: absolute; }
  .base { left: 0; right: 0; top: 24px; height: 1px; background: var(--tick); }
  .passed { left: 0; top: 23px; height: 3px; background: var(--tier); }
  .tick { width: 1px; margin-left: -0.5px; background: var(--tick); }
  .minor { top: 18px; height: 6px; }
  .major { top: 10px; height: 14px; }
  .on { background: var(--tier); }
  .major.on { width: 2px; margin-left: -1px; }
  .lb { top: 31px; transform: translateX(-50%); font-size: 0.8125rem; line-height: 1; color: var(--text-3); }
  .marker { top: 0; width: 3px; height: 26px; margin-left: -1.5px; background: var(--text); }
  .faded { animation: fade 400ms ease-out both; }
  @keyframes fade { from { opacity: 0; } }
</style>
