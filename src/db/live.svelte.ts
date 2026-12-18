import { liveQuery } from 'dexie';

/** Exposes a Dexie live query as Svelte 5 state. Call inside a component so the effect cleans up. */
export function live<T>(query: () => Promise<T>, initial: T): { readonly value: T } {
  let value = $state(initial);
  $effect(() => {
    const sub = liveQuery(query).subscribe({ next: (next) => (value = next) });
    return () => sub.unsubscribe();
  });
  return { get value() { return value; } };
}

/**
 * Like live(), for a query that depends on component state: `key()` is read synchronously, so the query re-subscribes
 * whenever it changes. Without a key the value is `initial`.
 */
export function liveKeyed<K, T>(key: () => K | undefined, query: (key: K) => Promise<T>, initial: T): { readonly value: T } {
  let value = $state(initial);
  $effect(() => {
    const k = key();
    if (k === undefined) {
      value = initial;
      return;
    }
    const sub = liveQuery(() => query(k)).subscribe({ next: (next) => (value = next) });
    return () => sub.unsubscribe();
  });
  return { get value() { return value; } };
}
