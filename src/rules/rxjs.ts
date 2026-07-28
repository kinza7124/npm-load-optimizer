import type { OptimizationRule } from "./types.js";

const RXJS_OPERATORS = new Set([
  "audit", "auditTime", "buffer", "bufferCount", "bufferTime", "bufferToggle",
  "bufferWhen", "catchError", "combineLatestAll", "combineLatestWith", "concatAll",
  "concatMap", "concatMapTo", "concatWith", "connect", "count", "debounce",
  "debounceTime", "defaultIfEmpty", "delay", "delayWhen", "dematerialize", "distinct",
  "distinctUntilChanged", "distinctUntilKeyChanged", "elementAt", "endWith", "every",
  "exhaustAll", "exhaustMap", "expand", "filter", "finalize", "find", "findIndex",
  "first", "groupBy", "ignoreElements", "isEmpty", "last", "map", "mapTo", "materialize",
  "max", "mergeAll", "mergeMap", "mergeMapTo", "mergeScan", "mergeWith", "min",
  "multicast", "observeOn", "pairwise", "pluck", "publish", "publishBehavior",
  "publishLast", "publishReplay", "raceWith", "reduce", "repeat", "repeatWhen",
  "retry", "retryWhen", "refCount", "sample", "sampleTime", "scan", "sequenceEqual",
  "share", "shareReplay", "single", "skip", "skipLast", "skipUntil", "skipWhile",
  "startWith", "subscribeOn", "switchAll", "switchMap", "switchMapTo", "switchScan",
  "take", "takeLast", "takeUntil", "takeWhile", "tap", "throttle", "throttleTime",
  "throwIfEmpty", "timeInterval", "timeout", "timeoutWith", "timestamp", "toArray",
  "window", "windowCount", "windowTime", "windowToggle", "windowWhen", "withLatestFrom",
  "zipAll", "zipWith"
]);

const RXJS_CORE = new Set([
  "Observable", "Subject", "BehaviorSubject", "ReplaySubject", "AsyncSubject",
  "of", "from", "combineLatest", "concat", "defer", "empty", "forkJoin", "fromEvent",
  "fromEventPattern", "generate", "iif", "interval", "merge", "never", "onErrorResumeNext",
  "pairs", "partition", "race", "range", "throwError", "timer", "using", "zip"
]);

export const rxjsRule: OptimizationRule = {
  packageName: "rxjs",
  matches: (source) => source === "rxjs" || source === "rxjs/operators",
  resolveSubpath: (exportName) => {
    if (RXJS_OPERATORS.has(exportName)) return `rxjs/operators`; // or internal imports like rxjs/internal/operators/${exportName} if needed, but commonly we just resolve to operators vs core
    if (RXJS_CORE.has(exportName)) return `rxjs`;
    return null;
  },
  importStyle: "named",
};
