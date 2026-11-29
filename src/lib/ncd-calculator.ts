// The NCD calculator's arithmetic, shared by /tools/ncd-calculator/ and /en/tools/ncd-calculator/ so a figure can
// never differ between the two pages. Pure functions over the NCD steps in ./ncd; each page words the results itself.
import { basePremiumFromCurrent, NCD_TIERS, simulate } from './ncd';

/** The worked example: a base premium of RM2,000 before NCD (the result panel shows it until a premium is typed). */
export const NCD_EXAMPLE = 2000;

/** The step a premium opens at, and the top of the scale for private cars. */
export const NCD_MAX = 55;

/** Whole ringgit without a space, for prose and tables: RM2,000. (The result lines use rm() from ./ncd.) */
export function rmPlain(n: number): string {
  return `RM${Math.round(n).toLocaleString('ms-MY')}`;
}

/** One row of the NCD table for a base premium: the discount and what is left, each rounded to the ringgit. */
export function ncdTableRows(base: number = NCD_EXAMPLE) {
  return NCD_TIERS.map((tier) => {
    const after = Math.round(simulate(base, base, tier.value).min);
    return { tier, pct: tier.value, discount: base - after, after };
  });
}

/** The next step up the scale after a year without a claim (null at the top). */
export function nextNcdStep(value: number): number | null {
  const i = NCD_TIERS.findIndex((tier) => tier.value === value);
  return i >= 0 && i < NCD_TIERS.length - 1 ? NCD_TIERS[i + 1].value : null;
}

/**
 * "Should I claim?": a usual own-damage claim takes NCD to 0% at the next renewal and the base premium stays the same.
 * The net payout (repair cost less excess, at least RM0) is compared with two years of the first year's extra premium.
 * The two-year threshold is this tool's comparison method, not an insurer's claim rule.
 */
export function claimCheck(currentPremium: number, ncdPct: number, repairCost: number, excess: number) {
  const basePremium = basePremiumFromCurrent(currentPremium, ncdPct);
  const extraPerYear = basePremium - currentPremium;
  const netPayout = Math.max(0, repairCost - excess);
  const shouldClaim = netPayout > extraPerYear * 2;
  return { basePremium, extraPerYear, netPayout, threshold: extraPerYear * 2, shouldClaim };
}
