import type { OptimizationRule } from "./types.js";

// Helper to convert PascalCase to kebab-case (e.g. ArrowRight -> arrow-right)
const kebabCase = (str: string) =>
  str.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

export const lucideReactRule: OptimizationRule = {
  packageName: "lucide-react",
  matches: (source) => source === "lucide-react",
  resolveSubpath: (exportName) => {
    // Lucide icons are typically PascalCase
    if (!/^[A-Z]/.test(exportName)) return null;
    return `lucide-react/dist/esm/icons/${kebabCase(exportName)}`;
  },
  importStyle: "default",
  excludeExports: ["createLucideIcon", "Icon", "LucideProps"],
};
