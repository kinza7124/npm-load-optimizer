# ⚡️ Import Optimizer

> Safely rewrite whole-library imports into optimized, tree-shakable direct imports.

Are you tired of shipping huge bundles because of a single `import { debounce } from "lodash"`? **Import Optimizer** solves this by analyzing your JavaScript and TypeScript AST, and safely rewriting those imports into direct subpath imports (`import debounce from "lodash/debounce"`).

It preserves your exact code formatting, uses deep scope analysis to guarantee 100% safety, and supports the most common bloated libraries out of the box.

## Features
- **100% Safe:** Deep scope analysis means we never break your code. We bail out on dynamic usage, re-assignments, and scope collisions.
- **Formatting Preserved:** Uses `magic-string` instead of AST code-generation, meaning your exact spaces and comments remain perfectly untouched.
- **Supported Libraries:**
  - `lodash`
  - `date-fns`
  - `rxjs`
  - `ramda`
  - `lucide-react`

## Installation

You can run it directly via `npx` (recommended):

```bash
npx @kinza7/import-optimizer "src/**/*.ts"
```

Or install it globally / locally:

```bash
npm install -D @kinza7/import-optimizer
```

## Usage

Run a dry run to see what can be optimized and your estimated KB savings:
```bash
npx import-optimizer "src/**/*.{ts,tsx}" --dry-run
```

Once you are confident, run with `--write` to apply the changes:
```bash
npx import-optimizer "src/**/*.{ts,tsx}" --write
```

## Configuration

You can configure Import Optimizer using a `.importoptimizerrc` file (JSON or YAML) at the root of your project.

```json
{
  "ignoreFiles": ["**/node_modules/**", "**/dist/**"]
}
```

## Monorepo Support

Import Optimizer naturally supports monorepos. Simply pass a glob pattern that matches all your packages:

```bash
npx import-optimizer "packages/*/src/**/*.ts" --write
```

## Contributing

We welcome contributions for new optimization rules! Check out `CONTRIBUTING.md` to get started.

## License

MIT License
