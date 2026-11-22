<!-- Read-only preview of one routine's plan on a date (next session, or a future day in the week strip). -->
<script lang="ts">
  import { api } from '../../db';
  import type { HomeExtras, PlanPreview } from '../../db/types';
  import Sheet from '../../components/Sheet.svelte';
  import EmptyState from '../../components/EmptyState.svelte';
  import { formatDate } from '../../components/format';
  import { refetch } from '../../components/query.svelte';
  import PlanLines from './PlanLines.svelte';

  interface Props { date: string; routineId: string; title: string; name: (exerciseId: string) => string; extras: HomeExtras; onclose: () => void; }
  let { date, routineId, title, name, extras, onclose }: Props = $props();

  const preview = refetch<PlanPreview | undefined>(() => [date, routineId], () => api.previewPlan(date, routineId), undefined);
</script>

<Sheet title="{title} · {formatDate(date)}" {onclose}>
  {#if preview.error}
    <p class="error" role="alert">Couldn't load this plan. Nothing was changed. ({preview.error})</p>
  {:else if preview.value && !preview.value.lines.length}
    <EmptyState message="This routine has no exercises yet. Add some in Settings → Routines." />
  {:else if preview.value}
    <div class="card"><PlanLines lines={preview.value.lines} {name} {extras} /></div>
    <p class="footnote note">Weights as they stand today. They update after each workout.</p>
  {/if}
</Sheet>

<style>
  .card { padding: 0 var(--space); background: var(--surface); border-radius: var(--radius); }
  .note { margin: 8px 0 24px; }
  .error { color: var(--danger); }
</style>
