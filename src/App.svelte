<script lang="ts">
  import { currentRoute, onRouteChange, go } from './lib/router';
  import HomeScreen from './features/home/HomeScreen.svelte';
  import ProgressScreen from './features/progress/ProgressScreen.svelte';
  import HistoryScreen from './features/history/HistoryScreen.svelte';
  import SettingsScreen from './features/settings/SettingsScreen.svelte';
  import KitchenSink from './components/KitchenSink.svelte';
  import LogSheet from './features/log/LogSheet.svelte';
  import TabBar from './components/TabBar.svelte';
  import ToastHost from './components/ToastHost.svelte';
  import { applyTweaks } from './components/tweaks';
  import { api } from './db';
  import { resumeDraft } from './features/home/home';
  import House from 'lucide-svelte/icons/house';
  import ChartLine from 'lucide-svelte/icons/chart-line';
  import History from 'lucide-svelte/icons/history';
  import Settings from 'lucide-svelte/icons/settings';

  const tabs = [
    { route: 'home', label: 'Home', screen: HomeScreen, icon: House },
    { route: 'progress', label: 'Progress', screen: ProgressScreen, icon: ChartLine },
    { route: 'history', label: 'History', screen: HistoryScreen, icon: History },
    { route: 'settings', label: 'Settings', screen: SettingsScreen, icon: Settings },
  ];

  // Dev-only Tweaks panel values (localStorage) apply app-wide from the first frame.
  applyTweaks();

  let route = $state(currentRoute());
  $effect(() => onRouteChange((next) => (route = next)));
  // #/log/<sessionId> opens the Log sheet over the last tab, so a reload restores the draft.
  // #/log/<sessionId>/<tab> opens it over that tab (Home uses log/<id>/history to open a workout in History).
  const logPart = (r: string) => (r.startsWith('log/') ? r.split('/') : undefined);
  const logId = $derived(logPart(route)?.[1]);
  const startRoute = currentRoute();
  let underRoute = $state(logPart(startRoute) ? (logPart(startRoute)!.slice(2).join('/') || 'home') : startRoute);
  $effect(() => {
    const parts = logPart(route);
    if (!parts) underRoute = route;
    else if (parts.length > 2) underRoute = parts.slice(2).join('/');
  });

  // Launching the app on Home while a workout is in progress opens the Log directly.
  if (startRoute === 'home') {
    api.listSessions('draft').then(
      (drafts) => {
        const draft = resumeDraft(drafts);
        if (draft && currentRoute() === 'home') go(`log/${draft.id}`);
      },
      () => {
        // Home shows the load error; nothing to open.
      },
    );
  }
  const kitchenSink = $derived(underRoute === 'kitchen-sink');
  const active = $derived(kitchenSink ? tabs[3] : (tabs.find((t) => underRoute.startsWith(t.route)) ?? tabs[0]));
</script>

<main>
  {#if kitchenSink}<KitchenSink />{:else}<active.screen />{/if}
</main>
<TabBar
  tabs={tabs.map((t) => ({ id: t.route, label: t.label, icon: t.icon }))}
  active={active.route}
  onselect={(id) => go(id)}
/>
{#if logId}
  {#key logId}<LogSheet sessionId={logId} onclose={() => go(underRoute)} />{/key}
{/if}
<ToastHost />
