import type { TransformChange } from "../transform/transformer.js";

export interface FileReport {
  filename: string;
  changed: boolean;
  changes: TransformChange[];
}

export interface RunSummary {
  filesScanned: number;
  filesChanged: number;
  importsOptimized: number;
  optimizedByPackage: Record<string, number>;
  files: FileReport[];
}

export function buildSummary(files: FileReport[]): RunSummary {
  const summary: RunSummary = {
    filesScanned: files.length,
    filesChanged: 0,
    importsOptimized: 0,
    optimizedByPackage: {},
    files,
  };

  for (const file of files) {
    if (file.changed) summary.filesChanged += 1;
    for (const change of file.changes) {
      if (change.optimizedExports.length === 0) continue;
      summary.importsOptimized += change.optimizedExports.length;
      summary.optimizedByPackage[change.source] =
        (summary.optimizedByPackage[change.source] ?? 0) + change.optimizedExports.length;
    }
  }

  return summary;
}
