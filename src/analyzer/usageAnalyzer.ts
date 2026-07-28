import type { Binding } from "@babel/traverse";

export interface UsageAnalysisResult {
  safe: boolean;
  /** deduped property names accessed via `binding.prop`; only meaningful when safe */
  accessedProperties: string[];
  reason?: string;
}

/**
 * Verifies every reference to a namespace/default import binding is a static,
 * non-computed member access (`_.debounce`), never the bare identifier itself.
 * This is the core safety guarantee: if the object could ever be passed around,
 * spread, reassigned, or accessed dynamically, we must not remove it.
 */
export function analyzeNamespaceUsage(binding: Binding): UsageAnalysisResult {
  if (binding.constantViolations.length > 0) {
    return { safe: false, accessedProperties: [], reason: "binding is reassigned elsewhere" };
  }

  const accessed = new Set<string>();

  for (const refPath of binding.referencePaths) {
    const memberPath = refPath.parentPath;

    if (!memberPath || !memberPath.isMemberExpression()) {
      const line = refPath.node.loc?.start.line ?? "?";
      return {
        safe: false,
        accessedProperties: [],
        reason: `identifier used directly (not as a static member access) at line ${line}`,
      };
    }

    const memberNode = memberPath.node;

    if (memberNode.object !== refPath.node) {
      return {
        safe: false,
        accessedProperties: [],
        reason: "identifier used as a computed property key or in another non-static position",
      };
    }

    if (memberNode.computed) {
      return {
        safe: false,
        accessedProperties: [],
        reason: "computed member access (e.g. obj[key]) is not safe to optimize",
      };
    }

    if (memberNode.property.type !== "Identifier") {
      return { safe: false, accessedProperties: [], reason: "non-identifier member property" };
    }

    accessed.add(memberNode.property.name);
  }

  return { safe: true, accessedProperties: [...accessed] };
}
