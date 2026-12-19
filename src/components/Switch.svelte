<script lang="ts">
  interface Props { checked?: boolean; label: string; disabled?: boolean; onchange?: (checked: boolean) => void; }
  let { checked = $bindable(false), label, disabled = false, onchange }: Props = $props();
</script>

<button
  type="button"
  role="switch"
  class="switch"
  aria-checked={checked}
  aria-label={label}
  {disabled}
  onclick={() => { checked = !checked; onchange?.(checked); }}
><span class="knob" aria-hidden="true"></span></button>

<style>
  .switch {
    flex: none;
    position: relative;
    width: 51px;
    height: 44px;
    border: 0;
    padding: 0;
    background: none;
    cursor: pointer;
  }
  .switch::before {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    top: 6px;
    height: 31px;
    border-radius: 16px;
    background: var(--surface-2);
    box-shadow: inset 0 0 0 1.5px var(--tick);
    transition: background calc(var(--motion) * 0.8), box-shadow calc(var(--motion) * 0.8);
  }
  .switch[aria-checked='true']::before { background: var(--text); box-shadow: inset 0 0 0 1.5px var(--text); }
  .knob {
    position: absolute;
    top: 10px;
    left: 4px;
    width: 23px;
    height: 23px;
    border-radius: 50%;
    background: var(--tick);
    transition: transform calc(var(--motion) * 0.8) cubic-bezier(0.22, 1, 0.36, 1), background calc(var(--motion) * 0.8);
  }
  .switch[aria-checked='true'] .knob { transform: translateX(20px); background: var(--bg); }
  .switch:disabled { opacity: 0.45; cursor: default; }
</style>
