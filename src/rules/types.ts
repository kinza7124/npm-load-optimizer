export interface OptimizationRule {
  /** the package name this rule applies to, e.g. "lodash" */
  packageName: string;
  /** does the import source match this rule (exact match or subpath already, e.g. "lodash/fp") */
  matches: (importSource: string) => boolean;
  /**
   * Given a named export (e.g. "debounce") return the optimized import path
   * (e.g. "lodash/debounce"), or null if there is no known-safe subpath for it.
   */
  resolveSubpath: (exportName: string) => string | null;
  /** how the generated subpath import should be written */
  importStyle: "default" | "named";
  /**
   * Exports that are known to exist but must NEVER be optimized (side effects,
   * ambiguous re-exports, no dedicated subpath module, etc).
   */
  excludeExports?: string[];
}
