#!/usr/bin/env node
import { cac } from 'cac';
import fg from 'fast-glob';
import fs from 'node:fs/promises';
import pc from 'picocolors';
import { parseSource } from './parser/parse.js';
import { transform } from './transform/transformer.js';
import { buildSummary, type FileReport } from './report/summary.js';

import { cosmiconfig } from 'cosmiconfig';

const cli = cac('import-optimizer');

cli
  .command('[...files]', 'Optimize imports in the specified files')
  .option('-w, --write', 'Write changes to files')
  .option('-d, --dry-run', 'Run without modifying files (default)')
  .action(async (files: string[], options: { write?: boolean; dryRun?: boolean }) => {
    if (files.length === 0) {
      console.error(pc.red('Error: Please specify file patterns to optimize.'));
      process.exit(1);
    }

    const isWrite = options.write && !options.dryRun;
    
    console.log(pc.blue(`\n🔍 Searching for files...`));
    
    const explorer = cosmiconfig('importoptimizer');
    const searchResult = await explorer.search();
    const configIgnore = searchResult?.config?.ignoreFiles || [];
    
    const matchedFiles = await fg(files, {
      ignore: ['**/node_modules/**', '**/dist/**', ...configIgnore],
      absolute: true,
    });
    
    if (matchedFiles.length === 0) {
      console.log(pc.yellow('No files found matching the patterns.'));
      return;
    }
    
    console.log(pc.cyan(`Found ${matchedFiles.length} files. Analyzing imports...\n`));
    
    const fileReports: FileReport[] = [];
    let savedKB = 0; // rough estimation
    
    for (const filePath of matchedFiles) {
      try {
        const code = await fs.readFile(filePath, 'utf-8');
        const { ast } = parseSource(code, filePath);
        const result = transform(code, ast);
        
        fileReports.push({
          filename: filePath,
          changed: result.changed,
          changes: result.changes,
        });
        
        if (result.changed) {
          console.log(pc.green(`✔ ${filePath}`));
          for (const change of result.changes) {
            if (change.skippedReason) {
              console.log(pc.yellow(`  ⚠ Skipped ${change.source} (${change.kind}): ${change.skippedReason}`));
            } else if (change.optimizedExports.length > 0) {
              console.log(pc.gray(`  ↳ Optimized ${change.source}: ${change.optimizedExports.join(', ')}`));
              // Very rough estimation: 1.5KB saved per optimized lodash import, etc.
              savedKB += change.optimizedExports.length * 1.5; 
            }
          }
          
          if (isWrite) {
            await fs.writeFile(filePath, result.code, 'utf-8');
          }
        }
      } catch (err) {
        console.error(pc.red(`✖ Error processing ${filePath}:`), err);
      }
    }
    
    const summary = buildSummary(fileReports);
    
    console.log(`\n${pc.bold('📊 Summary:')}`);
    console.log(`  Files Scanned:   ${summary.filesScanned}`);
    console.log(`  Files Changed:   ${summary.filesChanged}`);
    console.log(`  Imports Fixed:   ${summary.importsOptimized}`);
    
    if (summary.filesChanged > 0) {
      console.log(`  Estimated Size:  ${pc.green(`~${savedKB.toFixed(1)} KB reduced`)}`);
      if (!isWrite) {
        console.log(pc.yellow('\n(Dry run mode enabled. Run with --write to apply changes)'));
      } else {
        console.log(pc.green('\n✨ Changes successfully written to disk.'));
      }
    } else {
      console.log(pc.green('\n✨ No inefficient imports found! Your code is fully optimized.'));
    }
  });

cli.help();
cli.version('0.1.0');

cli.parse();
