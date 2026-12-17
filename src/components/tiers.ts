// Tier colors by rank (0..4 = Bronze..Diamond). Only trophy surfaces use these, always with the tier name written.
export const TIER_VARS = ['--tier-bronze', '--tier-silver', '--tier-gold', '--tier-platinum', '--tier-diamond'] as const;

/** CSS color for a rank; unranked (-1) and unknown get no hue. */
export function tierColor(tier: number | undefined): string {
  return tier !== undefined && tier >= 0 && tier < TIER_VARS.length ? `var(${TIER_VARS[tier]})` : 'var(--text-3)';
}
