// Motion helpers: one duration token, closes at about two-thirds of the open time, and plain fades when the
// person asks for reduced motion. Use them as separate in: and out: directives, with { close: true } on out:.
import { cubicIn, cubicOut } from 'svelte/easing';
import { fade, fly, type TransitionConfig } from 'svelte/transition';

const CLOSE = 2 / 3;

export function reducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** CSS time in ms: "250ms" -> 250, ".25s" -> 250 (the build's CSS minifier writes the token that way). */
export function parseMs(raw: string): number | undefined {
  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return undefined;
  return /\ds\s*$/.test(raw) ? n * 1000 : n;
}

/** Base duration in ms from the --motion token (a Tweaks control), 250 by default. */
export function motionMs(): number {
  if (typeof document === 'undefined') return 250;
  return parseMs(getComputedStyle(document.documentElement).getPropertyValue('--motion').trim()) ?? 250;
}

interface RiseOptions {
  /** Distance to travel: px, or a CSS length such as '100%'. */
  y?: number | string;
  /** Closing: two-thirds of the open time, speeding up as it leaves. */
  close?: boolean;
  /** Multiplies the base duration (a full-screen sheet travels further). */
  pace?: number;
}

/** Slide up from below (or back down on close), or fade when reduced motion is on. */
export function rise(node: Element, { y = 48, close = false, pace = 1 }: RiseOptions = {}): TransitionConfig {
  if (reducedMotion()) return fade(node, { duration: 120 });
  return fly(node, { y, duration: motionMs() * pace * (close ? CLOSE : 1), easing: close ? cubicIn : cubicOut });
}

export function dim(node: Element, { close = false }: { close?: boolean } = {}): TransitionConfig {
  return fade(node, { duration: reducedMotion() ? 120 : motionMs() * (close ? CLOSE : 1) });
}
