import MagicString from "magic-string";
import type { Binding } from "@babel/traverse";
import type { File } from "@babel/types";
import { findImports, type AnalyzedImport } from "../analyzer/importAnalyzer.js";
import { findRuleForSource, type OptimizationRule } from "../rules/index.js";
import { checkNamespaceOrDefaultImportSafety } from "../safety/safetyChecker.js";

export interface TransformChange {
  source: string;
  kind: "namespace" | "default" | "named";
  optimizedExports: string[];
  skippedReason?: string;
}

export interface TransformResult {
  code: string;
  changed: boolean;
  changes: TransformChange[];
}

export function transform(code: string, ast: File): TransformResult {
  const s = new MagicString(code);
  const imports = findImports(ast);
  const changes: TransformChange[] = [];
  let changed = false;

  for (const imp of imports) {
    if (imp.isTypeOnly) continue;
    if (
      imp.shape === "side-effect-only" ||
      imp.shape === "default+namespace" ||
      imp.shape === "default+named"
    ) {
      continue;
    }

    const rule = findRuleForSource(imp.source);
    if (!rule) continue;

    if (imp.shape === "namespace" || imp.shape === "default") {
      const binding = imp.path.scope.getBinding(imp.localName!);
      if (!binding) continue;

      const result = checkNamespaceOrDefaultImportSafety(binding, rule, imp.path.scope);
      if (!result.safe) {
        changes.push({
          source: imp.source,
          kind: imp.shape,
          optimizedExports: [],
          skippedReason: result.reason,
        });
        continue;
      }

      rewriteNamespaceOrDefaultImport(s, imp, binding, result.resolvedImports!, rule);
      changes.push({
        source: imp.source,
        kind: imp.shape,
        optimizedExports: [...result.resolvedImports!.keys()],
      });
      changed = true;
      continue;
    }

    if (imp.shape === "named") {
      const optimizedExports = rewriteNamedImport(s, imp, rule);
      if (optimizedExports) {
        changes.push({ source: imp.source, kind: "named", optimizedExports });
        changed = true;
      }
    }
  }

  return { code: s.toString(), changed, changes };
}

function rewriteNamespaceOrDefaultImport(
  s: MagicString,
  imp: AnalyzedImport,
  binding: Binding,
  resolved: Map<string, string>,
  rule: OptimizationRule,
): void {
  const node = imp.path.node;
  const newImportLines = [...resolved.entries()]
    .map(([prop, subpath]) =>
      rule.importStyle === "default"
        ? `import ${prop} from "${subpath}";`
        : `import { ${prop} } from "${subpath}";`,
    )
    .join("\n");

  s.overwrite(node.start!, node.end!, newImportLines);

  for (const refPath of binding.referencePaths) {
    const memberPath = refPath.parentPath;
    if (!memberPath || !memberPath.isMemberExpression()) continue;
    const memberNode = memberPath.node;
    if (memberNode.property.type !== "Identifier") continue;
    s.overwrite(memberNode.start!, memberNode.end!, memberNode.property.name);
  }
}

function rewriteNamedImport(
  s: MagicString,
  imp: AnalyzedImport,
  rule: OptimizationRule,
): string[] | null {
  const node = imp.path.node;
  const bindings = imp.namedBindings!;

  const optimizable: Array<{ local: string; imported: string; subpath: string }> = [];
  const remaining: Array<{ local: string; imported: string }> = [];

  for (const b of bindings) {
    if (rule.excludeExports?.includes(b.imported)) {
      remaining.push(b);
      continue;
    }
    const subpath = rule.resolveSubpath(b.imported);
    if (!subpath) {
      remaining.push(b);
      continue;
    }
    optimizable.push({ ...b, subpath });
  }

  if (optimizable.length === 0) return null;

  const lines: string[] = optimizable.map((o) =>
    rule.importStyle === "default"
      ? `import ${o.local} from "${o.subpath}";`
      : o.local === o.imported
        ? `import { ${o.imported} } from "${o.subpath}";`
        : `import { ${o.imported} as ${o.local} } from "${o.subpath}";`,
  );

  if (remaining.length > 0) {
    const specs = remaining
      .map((r) => (r.local === r.imported ? r.imported : `${r.imported} as ${r.local}`))
      .join(", ");
    lines.push(`import { ${specs} } from "${imp.source}";`);
  }

  s.overwrite(node.start!, node.end!, lines.join("\n"));
  return optimizable.map((o) => o.imported);
}

export type { File };
