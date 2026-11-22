// Reactive reads through the shared live() helper, with the error kept instead of thrown,
// so a screen can say what failed and still show its empty state.
import { live } from '../db/live.svelte';
import { errorMessage } from './format';

/**
 * A composite read (several api calls deep, like api.previewPlan) that re-runs whenever `deps()` changes.
 * liveQuery can lose track of what such reads touched across nested native awaits, so these screens
 * pass the simple live lists they depend on (sessions, routines, settings) as `deps` instead.
 */
export function refetch<T>(deps: () => unknown, fn: () => Promise<T>, initial: T): { readonly value: T; readonly error: string | undefined; readonly loaded: boolean } {
  let value = $state(initial);
  let error = $state<string | undefined>();
  let loaded = $state(false);
  $effect(() => {
    deps();
    let stale = false;
    fn().then(
      (v) => {
        if (stale) return;
        value = v;
        error = undefined;
        loaded = true;
      },
      (e) => {
        if (stale) return;
        error = errorMessage(e);
        loaded = true;
      },
    );
    return () => {
      stale = true;
    };
  });
  return {
    get value() { return value; },
    get error() { return error; },
    get loaded() { return loaded; },
  };
}

export function query<T>(fn: () => Promise<T>, initial: T): { readonly value: T; readonly error: string | undefined; readonly loaded: boolean } {
  let error = $state<string | undefined>();
  let loaded = $state(false);
  const result = live(
    () =>
      fn().then(
        (v) => {
          error = undefined;
          loaded = true;
          return v;
        },
        (e) => {
          error = errorMessage(e);
          loaded = true;
          return initial;
        },
      ),
    initial,
  );
  return {
    get value() { return result.value; },
    get error() { return error; },
    get loaded() { return loaded; },
  };
}
