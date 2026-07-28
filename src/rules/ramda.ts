import type { OptimizationRule } from "./types.js";

const RAMDA_EXPORTS = new Set([
  "add", "adjust", "all", "allPass", "always", "and", "any", "anyPass",
  "ap", "aperture", "append", "apply", "applySpec", "applyTo", "ascend",
  "assoc", "assocPath", "bind", "both", "call", "chain", "clamp", "clone",
  "comparator", "complement", "compose", "composeK", "composeP", "composeWith",
  "concat", "cond", "construct", "constructN", "contains", "converge",
  "countBy", "dec", "defaultTo", "descend", "difference", "differenceWith",
  "dissoc", "dissocPath", "divide", "drop", "dropLast", "dropLastWhile",
  "dropRepeats", "dropRepeatsWith", "dropWhile", "either", "empty", "endsWith",
  "eqBy", "eqProps", "equals", "evolve", "F", "filter", "find", "findIndex",
  "findLast", "findLastIndex", "flatten", "flip", "forEach", "forEachObjIndexed",
  "fromPairs", "groupBy", "groupWith", "gt", "gte", "has", "hasIn", "head",
  "identical", "identity", "ifElse", "inc", "includes", "indexBy", "indexOf",
  "init", "innerJoin", "insert", "insertAll", "intersection", "into", "invert",
  "invertObj", "invoker", "is", "isEmpty", "isNil", "join", "juxt", "keys",
  "keysIn", "last", "lastIndexOf", "length", "lens", "lensIndex", "lensPath",
  "lensProp", "lift", "liftN", "lt", "lte", "map", "mapAccum", "mapAccumRight",
  "mapObjIndexed", "match", "mathMod", "max", "maxBy", "mean", "median",
  "memoizeWith", "merge", "mergeAll", "mergeDeepLeft", "mergeDeepRight",
  "mergeDeepWith", "mergeDeepWithKey", "mergeLeft", "mergeRight", "mergeWith",
  "mergeWithKey", "min", "minBy", "modulo", "multiply", "nAry", "negate",
  "none", "not", "nth", "nthArg", "o", "objOf", "of", "omit", "once",
  "or", "over", "pair", "partial", "partialRight", "partition", "path",
  "pathEq", "pathOr", "pathSatisfies", "pick", "pickAll", "pickBy", "pipe",
  "pipeK", "pipeP", "pipeWith", "pluck", "prepend", "product", "project",
  "prop", "propEq", "propIs", "propOr", "propSatisfies", "props", "reduce",
  "reduceBy", "reduceRight", "reduceWhile", "reduced", "reject", "remove",
  "repeat", "replace", "reverse", "scan", "sequence", "set", "slice",
  "sort", "sortBy", "sortWith", "split", "splitAt", "splitEvery", "splitWhen",
  "startsWith", "subtract", "sum", "symmetricDifference", "symmetricDifferenceWith",
  "T", "tail", "take", "takeLast", "takeLastWhile", "takeWhile", "tap",
  "test", "thunkify", "times", "toLower", "toPairs", "toPairsIn", "toString",
  "toUpper", "transduce", "transpose", "traverse", "trim", "tryCatch", "type",
  "unapply", "unary", "uncurryN", "unfold", "union", "unionWith", "uniq",
  "uniqBy", "uniqWith", "unless", "unnest", "until", "update", "useWith",
  "values", "valuesIn", "view", "when", "where", "whereEq", "without",
  "xprod", "zip", "zipObj", "zipWith"
]);

export const ramdaRule: OptimizationRule = {
  packageName: "ramda",
  matches: (source) => source === "ramda",
  resolveSubpath: (exportName) => {
    if (!RAMDA_EXPORTS.has(exportName)) return null;
    return `ramda/src/${exportName}`;
  },
  importStyle: "default", // Ramda usually exposes default from 'ramda/src/add' etc.
};
