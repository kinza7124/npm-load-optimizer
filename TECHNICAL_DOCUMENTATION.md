# Import Optimizer - Complete Technical Documentation

`import-optimizer` is a high-performance AST-based static analysis and codemod tool designed to detect inefficient whole-library imports (such as `import * as _ from "lodash"` or `import { format } from "date-fns"`) and automatically rewrite them into tree-shakable, per-export direct imports (`import debounce from "lodash/debounce"`).

Unlike generic code formatters, `import-optimizer` performs **deep scope analysis** to ensure that code transformations are **100% safe**, zero-side-effect, and preserve exact user formatting.

---

## 1.1 In-Scope vs. Out-of-Scope Capabilities

To maintain 100% safety, `import-optimizer` enforces strict boundaries on what it will and will not transform:

```mermaid
graph TD
    subgraph IN_SCOPE["✅ In Scope (Optimized)"]
        direction TB
        A1["Static Header ES Imports"]
        A2["Namespace / Default / Named Imports for Configured Libraries"]
        A3["Static Member Expressions (_.debounce)"]
        A4["Formatting-Preserved String Rewriting (MagicString)"]
        A5["Scope-Collision & Safety Verification"]
    end
    
    subgraph OUT_OF_SCOPE["❌ Out of Scope (Safely Skipped)"]
        direction TB
        B1["Dynamic CommonJS / require() / import() calls"]
        B2["Dynamic Computed Property Accesses (_[key])"]
        B3["Reassigned or Mutated Import Bindings (_ = {})"]
        B4["Bare Reference Usage (passing object to functions)"]
        B5["TypeScript Type-Only Imports (import type ...)"]
        B6["Unconfigured / Arbitrary Third-Party Packages"]
    end
```

| Feature / Pattern | Scope Status | System Behavior |
| :--- | :---: | :--- |
| **ES6 `import` Statements** |**In Scope** | Scanned & parsed via Babel AST. |
| **Configured Libraries (`lodash`, `date-fns`, `rxjs`, etc.)** | **In Scope** | Subpath mappings applied. |
| **Static Calls (`_.debounce()`)** | **In Scope** | Overwritten to direct call (`debounce()`). |
| **Preserving Formatting & Comments** | **In Scope** | Position-based replacement via `magic-string`. |
| **CommonJS `require()` / Dynamic `import()`** | **Out of Scope** | Left untouched. |
| **Dynamic Key Access (`_[key]()`)** | **Out of Scope** | Transformation aborted (unsafe). |
| **Object Re-assignment (`_ = {}`)** | **Out of Scope** | Transformation aborted (unsafe). |
| **Passing Library Object (`fn(_)`)** | **Out of Scope** | Transformation aborted (unsafe). |
| **Type-Only Imports (`import type ...`)** | **Out of Scope** | Left untouched. |


The analysis and transformation pipeline follows a strict 6-stage lifecycle:

```mermaid
flowchart TD
    A["Source Code (.js, .ts, .tsx)"] --> B["Babel Parser (@babel/parser)"]
    B --> C["AST Generation"]
    C --> D["Import Finder (importAnalyzer)"]
    
    D --> E{"Is import from supported library?"}
    E -- No --> F["Skip Import (Leave Untouched)"]
    E -- Yes --> G["Usage Analyzer (usageAnalyzer)"]
    
    G --> H{"Is binding usage safe?"}
    H -- "No (Dynamic Access / Reassigned / Bare Ref)" --> I["Log Skipped Reason"]
    H -- "Yes" --> J["Safety Checker (safetyChecker)"]
    
    J --> K{"Any Top-Level Scope Collisions?"}
    K -- "Yes" --> I
    K -- "No" --> L["Rule Subpath Resolver (rules/*)"]
    
    L --> M["MagicString Code Rewriter (transformer)"]
    M --> N["Optimized Output Code"]
```

1. **Parsing (`src/parser/parse.ts`):** Converts TypeScript / JavaScript / JSX source text into an Abstract Syntax Tree (AST) using `@babel/parser`.
2. **Import Analysis (`src/analyzer/importAnalyzer.ts`):** Traverses the AST with `@babel/traverse` to catalog all import statements and categorize their shape.
3. **Usage Analysis (`src/analyzer/usageAnalyzer.ts`):** Checks every identifier binding associated with an import to determine how it is accessed throughout the file scope.
4. **Safety Verification (`src/safety/safetyChecker.ts`):** Rejects transformations if dynamic property access, scope shadowing, or re-assignments are detected.
5. **Rule Resolution (`src/rules/`):** Matches library names against defined optimization rules (e.g., `lodash`, `date-fns`, `rxjs`, `lucide-react`, `ramda`) to determine destination subpaths.
6. **Code Mutation (`src/transform/transformer.ts`):** Performs text-level coordinate overwrites using `magic-string` to replace import lines and member access call sites without re-generating the AST.

---

## 2. Component Deep Dive

### 2.1 Parser (`src/parser/parse.ts`)
- **Engine:** `@babel/parser`
- **Behavior:** Parses code into a Babel AST using an unambiguous source type.
- **Language Support:** JavaScript, TypeScript (`.ts`, `.tsx`), JSX, modern ES proposals (decorators, top-level await, class properties).

### 2.2 Import Analyzer (`src/analyzer/importAnalyzer.ts`)
Traverses the root `File` node to discover `ImportDeclaration` statements. Categorizes imports into 6 distinct shapes:
- **`namespace`**: `import * as _ from "lodash"`
- **`default`**: `import _ from "lodash"`
- **`named`**: `import { debounce, throttle } from "lodash"`
- **`default+namespace`**: `import _, * as helpers from "lodash"` *(Ambiguous — skipped)*
- **`default+named`**: `import _, { debounce } from "lodash"` *(Skipped)*
- **`side-effect-only`**: `import "lodash"` *(Skipped)*

It also detects `isTypeOnly` declarations (`import type ...`) and skips them to avoid altering type-checking behavior.

### 2.3 Usage Analyzer (`src/analyzer/usageAnalyzer.ts`)
Extremely conservative binding check using `@babel/traverse`'s `Binding` API.

**Safety Criteria for Namespace & Default Imports:**
- **Constant Violations Check:** Rejects transformation if `binding.constantViolations.length > 0` (i.e. if `_ = {}` or `_ = null` occurs anywhere).
- **Reference Inspection:** Loops through `binding.referencePaths`. Each reference path **must** be a property identifier inside a static, non-computed `MemberExpression` (e.g., `_.debounce`).
- **Rejects Bare References:** If `_` is passed as a function argument (`fn(_)`), returned (`return _`), or spread (`{ ..._ }`), usage is marked **unsafe** and skipped.
- **Rejects Dynamic Access:** `_[dynamicKey]` is detected as `memberNode.computed === true` and marked **unsafe**.

### 2.4 Safety Checker (`src/safety/safetyChecker.ts`)
Before rewriting a namespace or default import into per-function imports (e.g. `import debounce from "lodash/debounce"`), the safety checker verifies:
1. **Binding Collisions:** Checks if the target export name (e.g. `debounce`) is already bound in the top-level file scope (`scope.hasBinding("debounce")`). If a collision is found, transformation is aborted to prevent variable shadowing.
2. **Excluded Exports:** Rejects exports that are explicitly marked as unsafe or non-standard subpaths by the library rule (e.g., `lodash.chain` or `lodash.mixin`).

### 2.5 Transformer (`src/transform/transformer.ts`)
- **Engine:** `magic-string`
- **Why MagicString?** Traditional AST codemods generate source code from AST using `@babel/generator`. This completely destroys original indentation, line breaks, comments, and single/double quote choices. `magic-string` modifies the string strictly at AST character offsets (`node.start` to `node.end`).

**Mutation Logic:**
1. **Import Overwriting:** Overwrites `import * as _ from "lodash"` with one or more direct import statements:
   ```ts
   import debounce from "lodash/debounce";
   import throttle from "lodash/throttle";
   ```
2. **Member Expression Replacement:** Overwrites member call sites (`_.debounce(...)`) with the direct function call (`debounce(...)`).

### 2.6 Optimization Rules (`src/rules/`)
Extensible rule engine defined by the `OptimizationRule` interface:

```ts
export interface OptimizationRule {
  packageName: string;
  matches: (source: string) => boolean;
  resolveSubpath: (exportName: string) => string | null;
  importStyle: "default" | "named";
  excludeExports?: string[];
}
```

#### Included Library Rules:
- **`lodash` / `lodash-es`**: Maps top-level lodash methods to `lodash/<exportName>` using default imports. Excludes stateful methods like `chain` and `mixin`.
- **`date-fns`**: Maps date utilities (e.g., `format`, `addDays`) to `date-fns/<exportName>`.
- **`rxjs`**: Automatically separates operator functions (e.g., `map`, `filter`) into `rxjs/operators` vs core classes (e.g., `Observable`, `Subject`) into `rxjs`.
- **`ramda`**: Maps functions to `ramda/src/<exportName>`.
- **`lucide-react`**: Converts PascalCase icon component names (e.g. `ArrowRight`) to kebab-case subpaths (`lucide-react/dist/esm/icons/arrow-right`).

---

## 3. Safety Matrix & Edge Case Handling

| Scenario | Code Example | Optimizer Decision | Reason |
| :--- | :--- | :--- | :--- |
| **Static Access** | `import * as _ from "lodash"; _.debounce(fn)` | ✅ **Optimized** | Safe static property access. |
| **Re-assignment** | `import * as _ from "lodash"; _ = {}` | ❌ **Skipped** | Constant violation detected. |
| **Dynamic Key** | `import * as _ from "lodash"; _[key](fn)` | ❌ **Skipped** | Computed member expression cannot be statically resolved. |
| **Bare Reference** | `import * as _ from "lodash"; console.log(_)` | ❌ **Skipped** | Object passed around directly. |
| **Scope Shadowing**| `import * as _ from "lodash"; const debounce = 1; _.debounce(fn)` | ❌ **Skipped** | Generated local name `debounce` collides with existing binding. |
| **Ambiguous Export**| `import * as _ from "lodash"; _.chain([])` | ❌ **Skipped** | `chain` is explicitly listed in `excludeExports`. |
| **Type Imports** | `import type { Observable } from "rxjs"` | ❌ **Skipped** | TypeScript type-only imports do not affect runtime bundle size. |

---

## 4. Programmatic API Reference

In addition to the CLI, `import-optimizer` exports a programmatic TypeScript API:

```ts
import { parseSource, transform, buildSummary, RULES } from "import-optimizer";

const code = `import * as _ from "lodash"; _.debounce(fn, 100);`;
const filename = "example.ts";

// 1. Parse AST
const { ast } = parseSource(code, filename);

// 2. Perform Transformation
const result = transform(code, ast);

console.log(result.changed); // true
console.log(result.code);
// Output:
// import debounce from "lodash/debounce";
// debounce(fn, 100);
```

---

## 5. Adding a Custom Optimization Rule

To add optimization support for a new library (e.g., `my-library`), create a rule in `src/rules/my-library.ts`:

```ts
import type { OptimizationRule } from "./types.js";

export const myLibraryRule: OptimizationRule = {
  packageName: "my-library",
  matches: (source) => source === "my-library",
  resolveSubpath: (exportName) => {
    return `my-library/es/${exportName}`;
  },
  importStyle: "default", // or "named"
  excludeExports: ["internalHelper"],
};
```

Then register it in `src/rules/index.ts` in the `RULES` array.
