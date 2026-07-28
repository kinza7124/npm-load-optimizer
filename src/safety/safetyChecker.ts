import type { Binding, Scope } from "@babel/traverse";
import type { OptimizationRule } from "../rules/types.js";
import { analyzeNamespaceUsage } from "../analyzer/usageAnalyzer.js";

export interface SafetyCheckResult {
  safe: boolean;
  reason?: string;
  /** accessed property -> resolved subpath module; only present when safe */
  resolvedImports?: Map<string, string>;
}

/**
 * Decides whether a namespace (`import * as _`) or default (`import _`)
 * import can be safely rewritten into per-export direct imports.
 *
 * `scope` is the scope the new top-level import declarations would be
 * inserted into — used to reject the rewrite if a generated local name
 * (the export name itself, e.g. `debounce`) would collide with an existing
 * binding.
 */
export function checkNamespaceOrDefaultImportSafety(
  binding: Binding,
  rule: OptimizationRule,
  scope: Scope,
): SafetyCheckResult {
  const usage = analyzeNamespaceUsage(binding);
  if (!usage.safe) {
    return { safe: false, reason: usage.reason };
  }

  if (usage.accessedProperties.length === 0) {
    return { safe: false, reason: "import binding is never used" };
  }

  const resolved = new Map<string, string>();

  for (const prop of usage.accessedProperties) {
    if (rule.excludeExports?.includes(prop)) {
      return {
        safe: false,
        reason: `"${prop}" is explicitly excluded from optimization for ${rule.packageName}`,
      };
    }

    const subpath = rule.resolveSubpath(prop);
    if (!subpath) {
      return {
        safe: false,
        reason: `no known safe subpath mapping for "${rule.packageName}.${prop}"`,
      };
    }

    if (prop !== binding.identifier.name && scope.hasBinding(prop)) {
      return {
        safe: false,
        reason: `generated local name "${prop}" would collide with an existing binding`,
      };
    }

    resolved.set(prop, subpath);
  }

  return { safe: true, resolvedImports: resolved };
}
