import { parse } from "@babel/parser";
import type { File } from "@babel/types";

export interface ParseResult {
  ast: File;
  isTypeScript: boolean;
}

/**
 * Parses JS/TS/JSX/TSX source using babel's parser.
 * A single permissive plugin set is used for every file so we don't need
 * per-extension parser configuration; TS-only syntax simply won't appear
 * in .js files.
 */
export function parseSource(code: string, filename: string): ParseResult {
  const isTypeScript = /\.tsx?$/.test(filename);
  const ast = parse(code, {
    sourceType: "unambiguous",
    plugins: [
      "jsx",
      isTypeScript ? "typescript" : null,
      "decorators-legacy",
      "classProperties",
      "exportDefaultFrom",
      "dynamicImport",
      "topLevelAwait",
    ].filter(Boolean) as import("@babel/parser").ParserPlugin[],
  });

  return { ast, isTypeScript };
}
