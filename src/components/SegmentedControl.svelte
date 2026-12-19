<script lang="ts" generics="T extends string | number">
  interface Props {
    options: { value: T; label: string }[];
    value?: T;
    label: string;
    onchange?: (value: T) => void;
  }
  let { options, value = $bindable(), label, onchange }: Props = $props();

  function select(v: T) {
    value = v;
    onchange?.(v);
  }

  const selected = $derived(options.findIndex((o) => o.value === value));

  // Arrow keys move the selection, like native radio groups.
  function keydown(e: KeyboardEvent, i: number) {
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (i + delta + options.length) % options.length;
    select(options[next].value);
    ((e.currentTarget as HTMLElement).parentElement?.querySelectorAll('button')[next] as HTMLElement | undefined)?.focus();
  }
</script>

<div class="segmented" role="radiogroup" aria-label={label}>
  {#if selected >= 0}
    <span class="thumb" aria-hidden="true" style:width="{100 / options.length}%" style:transform="translateX({selected * 100}%)"></span>
  {/if}
  {#each options as option, i (option.value)}
    <button
      type="button"
      role="radio"
      aria-checked={option.value === value}
      tabindex={option.value === value || (value === undefined && i === 0) ? 0 : -1}
      onclick={() => select(option.value)}
      onkeydown={(e) => keydown(e, i)}
    >{option.label}</button>
  {/each}
</div>

<style>
  .segmented {
    /* One step above the raised track: grey on dark, white on light. */
    --thumb: color-mix(in srgb, var(--text) 26%, var(--surface-2));
    position: relative;
    display: flex;
    background: var(--surface-2);
    border-radius: var(--radius-tile);
  }
  /* The selected segment: a raised fill, and it slides. */
  .thumb {
    position: absolute;
    top: 2px;
    bottom: 2px;
    left: 0;
    padding: 0 2px;
    transition: transform calc(var(--motion) * 0.9) cubic-bezier(0.22, 1, 0.36, 1);
    pointer-events: none;
  }
  .thumb::before {
    content: '';
    display: block;
    height: 100%;
    background: var(--thumb);
    border-radius: max(0px, calc(var(--radius-tile) - 2px));
    box-shadow: none;
  }
  button {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    min-height: 44px;
    padding: 0;
    border: 0;
    border-radius: var(--radius-tile);
    background: transparent;
    color: var(--text-2);
    font: inherit;
    font-size: 0.9375rem;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
  }
  button[aria-checked='true'] { color: var(--text); font-weight: 600; }
  @media (prefers-color-scheme: light) { .segmented { --thumb: var(--surface); } }
</style>
