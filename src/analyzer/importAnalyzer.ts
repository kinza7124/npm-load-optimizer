import type { NodePath } from "@babel/traverse";
import type { File, ImportDeclaration } from "@babel/types";
import traverseModule from "@babel/traverse";

// @babel/traverse's CJS/ESM interop is inconsistent across bundlers; normalize it.
const traverse = (
  typeof traverseModule === "function" ? traverseModule : (traverseModule as any).default
) as typeof import("@babel/traverse").default;

export type ImportShape =
  | "namespace" // import * as _ from "lodash"
  | "default" // import _ from "lodash"
  | "named" // import { debounce } from "lodash"
  | "default+namespace" // import _, * as helpers from "lodash" (ambiguous, never optimized)
  | "default+named" // import _, { debounce } from "lodash" (MVP: left untouched, not worth the complexity)
  | "side-effect-only"; // import "lodash"

export interface AnalyzedImport {
  path: NodePath<ImportDeclaration>;
  source: string;
  shape: ImportShape;
  /** local binding name for namespace/default imports */
  localName?: string;
  /** for named imports: { localName -> importedName } */
  namedBindings?: Array<{ local: string; imported: string }>;
  /** true if this import is `import type ...` (TS type-only, never a runtime optimization target) */
  isTypeOnly: boolean;
}

export function findImports(ast: File): AnalyzedImport[] {
  const results: AnalyzedImport[] = [];

  traverse(ast, {
    ImportDeclaration(path) {
      const node = path.node;
      const source = node.source.value;
      const isTypeOnly = node.importKind === "type";

      const specifiers = node.specifiers;
      const namespaceSpec = specifiers.find((s) => s.type === "ImportNamespaceSpecifier");
      const defaultSpec = specifiers.find((s) => s.type === "ImportDefaultSpecifier");
      const namedSpecs = specifiers.filter((s) => s.type === "ImportSpecifier");

      if (specifiers.length === 0) {
        results.push({ path, source, shape: "side-effect-only", isTypeOnly });
        return;
      }

      if (namespaceSpec && defaultSpec) {
        results.push({
          path,
          source,
          shape: "default+namespace",
          isTypeOnly,
        });
        return;
      }

      if (namespaceSpec) {
        results.push({
          path,
          source,
          shape: "namespace",
          localName: namespaceSpec.local.name,
          isTypeOnly,
        });
        return;
      }

      if (defaultSpec && namedSpecs.length === 0) {
        results.push({
          path,
          source,
          shape: "default",
          localName: defaultSpec.local.name,
          isTypeOnly,
        });
        return;
      }

      if (namedSpecs.length > 0 && !defaultSpec) {
        results.push({
          path,
          source,
          shape: "named",
          namedBindings: namedSpecs.map((s) => ({
            local: s.local.name,
            imported: s.imported.type === "Identifier" ? s.imported.name : String(s.imported.value),
          })),
          isTypeOnly,
        });
        return;
      }

      // default + named together (import _, { debounce } from "lodash") — MVP leaves this
      // untouched rather than partially rewriting one half of a single declaration.
      if (defaultSpec && namedSpecs.length > 0) {
        results.push({
          path,
          source,
          shape: "default+named",
          isTypeOnly,
        });
      }
    },
  });

  return results;
}
