import type { OptimizationRule } from "./types.js";

/**
 * Curated allowlist of lodash top-level exports that ship a dedicated
 * `lodash/<name>` module with a default export. This is intentionally NOT
 * "every lodash export" — anything not on this list is left untouched rather
 * than guessed at. Extend deliberately, and add a fixture when you do.
 */
const KNOWN_SAFE_EXPORTS = new Set([
  // function
  "debounce", "throttle", "once", "memoize", "curry", "curryRight",
  "partial", "partialRight", "negate", "flip", "rearg", "ary", "unary",
  // array
  "chunk", "compact", "concat", "difference", "differenceBy", "differenceWith",
  "drop", "dropRight", "dropRightWhile", "dropWhile", "fill", "findIndex",
  "findLastIndex", "first", "flatten", "flattenDeep", "flattenDepth",
  "fromPairs", "head", "indexOf", "initial", "intersection", "intersectionBy",
  "intersectionWith", "join", "last", "lastIndexOf", "nth", "pull", "pullAll",
  "pullAllBy", "pullAllWith", "pullAt", "remove", "reverse", "slice",
  "sortedIndex", "sortedIndexBy", "sortedIndexOf", "sortedLastIndex",
  "sortedLastIndexBy", "sortedLastIndexOf", "sortedUniq", "sortedUniqBy",
  "tail", "take", "takeRight", "takeRightWhile", "takeWhile", "union",
  "unionBy", "unionWith", "uniq", "uniqBy", "uniqWith", "unzip", "unzipWith",
  "without", "xor", "xorBy", "xorWith", "zip", "zipObject", "zipObjectDeep",
  "zipWith",
  // collection
  "countBy", "each", "eachRight", "every", "filter", "find", "findLast",
  "flatMap", "flatMapDeep", "flatMapDepth", "forEach", "forEachRight",
  "groupBy", "includes", "invokeMap", "keyBy", "map", "orderBy", "partition",
  "reduce", "reduceRight", "reject", "sample", "sampleSize", "shuffle",
  "size", "some", "sortBy",
  // object
  "assign", "assignIn", "assignInWith", "assignWith", "at", "defaults",
  "defaultsDeep", "findKey", "findLastKey", "forIn", "forInRight", "forOwn",
  "forOwnRight", "functions", "functionsIn", "get", "has", "hasIn", "invert",
  "invertBy", "invoke", "keys", "keysIn", "mapKeys", "mapValues", "merge",
  "mergeWith", "omit", "omitBy", "pick", "pickBy", "result", "set", "setWith",
  "toPairs", "toPairsIn", "transform", "unset", "update", "updateWith",
  "values", "valuesIn",
  // lang
  "cloneDeep", "clone", "cloneDeepWith", "cloneWith", "conformsTo", "eq",
  "gt", "gte", "isArguments", "isArray", "isArrayBuffer", "isArrayLike",
  "isArrayLikeObject", "isBoolean", "isBuffer", "isDate", "isElement",
  "isEmpty", "isEqual", "isEqualWith", "isError", "isFinite", "isFunction",
  "isInteger", "isLength", "isMap", "isMatch", "isMatchWith", "isNaN",
  "isNative", "isNil", "isNull", "isNumber", "isObject", "isObjectLike",
  "isPlainObject", "isRegExp", "isSafeInteger", "isSet", "isString",
  "isSymbol", "isTypedArray", "isUndefined", "isWeakMap", "isWeakSet", "lt",
  "lte", "toArray", "toFinite", "toInteger", "toLength", "toNumber",
  "toPlainObject", "toSafeInteger", "toString",
  // string
  "camelCase", "capitalize", "deburr", "endsWith", "escape", "escapeRegExp",
  "kebabCase", "lowerCase", "lowerFirst", "pad", "padEnd", "padStart",
  "repeat", "replace", "snakeCase", "split", "startCase", "startsWith",
  "toLower", "toUpper", "trim", "trimEnd", "trimStart", "truncate",
  "unescape", "upperCase", "upperFirst", "words",
  // math / number
  "add", "ceil", "divide", "floor", "max", "maxBy", "mean", "meanBy", "min",
  "minBy", "multiply", "round", "subtract", "sum", "sumBy", "clamp",
  "inRange", "random",
]);

export const lodashRule: OptimizationRule = {
  packageName: "lodash",
  matches: (source) => source === "lodash" || source === "lodash-es",
  resolveSubpath: (exportName) => {
    if (!KNOWN_SAFE_EXPORTS.has(exportName)) return null;
    return `lodash/${exportName}`;
  },
  importStyle: "default",
  // known lodash top-level exports that must NEVER be auto-optimized
  excludeExports: [
    "chain", "mixin", "runInContext", "templateSettings", "VERSION",
    "noConflict", "extend", "extendWith", // aliases with ambiguous subpath naming
  ],
};
