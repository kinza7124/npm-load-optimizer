import type { OptimizationRule } from "./types.js";
import { lodashRule } from "./lodash.js";
import { dateFnsRule } from "./date-fns.js";
import { rxjsRule } from "./rxjs.js";
import { lucideReactRule } from "./lucide-react.js";
import { ramdaRule } from "./ramda.js";

export const RULES: OptimizationRule[] = [
  lodashRule,
  dateFnsRule,
  rxjsRule,
  lucideReactRule,
  ramdaRule
];

export function findRuleForSource(source: string): OptimizationRule | undefined {
  return RULES.find((rule) => rule.matches(source));
}

export type { OptimizationRule } from "./types.js";
