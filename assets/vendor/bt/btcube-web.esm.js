var __create = Object.create;
var __getProtoOf = Object.getPrototypeOf;
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
function __accessProp(key) {
  return this[key];
}
var __toESMCache_node;
var __toESMCache_esm;
var __toESM = (mod, isNodeMode, target) => {
  var canCache = mod != null && typeof mod === "object";
  if (canCache) {
    var cache = isNodeMode ? __toESMCache_node ??= new WeakMap : __toESMCache_esm ??= new WeakMap;
    var cached = cache.get(mod);
    if (cached)
      return cached;
  }
  target = mod != null ? __create(__getProtoOf(mod)) : {};
  const to = isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target;
  for (let key of __getOwnPropNames(mod))
    if (!__hasOwnProp.call(to, key))
      __defProp(to, key, {
        get: __accessProp.bind(mod, key),
        enumerable: true
      });
  if (canCache)
    cache.set(mod, to);
  return to;
};
var __commonJS = (cb, mod) => () => (mod || cb((mod = { exports: {} }).exports, mod), mod.exports);
var __returnValue = (v) => v;
function __exportSetter(name, newValue) {
  this[name] = __returnValue.bind(null, newValue);
}
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true,
      set: __exportSetter.bind(all, name)
    });
};
var __esm = (fn, res) => () => (fn && (res = fn(fn = 0)), res);

// node_modules/cubing/dist/lib/cubing/chunks/chunk-SWKNZGJF.js
function toggleDirection(iterationDirection, flip = true) {
  if (!flip) {
    return iterationDirection;
  }
  switch (iterationDirection) {
    case 1:
      return -1;
    case -1:
      return 1;
  }
}
function direct(g, iterDir) {
  return iterDir === -1 ? Array.from(g).reverse() : g;
}
function reverse(g) {
  return Array.from(g).reverse();
}
function parseIntWithEmptyFallback(n, emptyFallback) {
  return n ? parseInt(n) : emptyFallback;
}
function parseAlg(s) {
  return new AlgParser().parseAlg(s);
}
function parseMove(s) {
  return new AlgParser().parseMove(s);
}
function parseQuantumMove(s) {
  return new AlgParser().parseQuantumMove(s);
}
function addCharIndices(t, startCharIndex, endCharIndex) {
  const parsedT = t;
  parsedT[startCharIndexKey] = startCharIndex;
  parsedT[endCharIndexKey] = endCharIndex;
  return parsedT;
}
function transferCharIndex(from, to) {
  if (startCharIndexKey in from) {
    to[startCharIndexKey] = from[startCharIndexKey];
  }
  if (endCharIndexKey in from) {
    to[endCharIndexKey] = from[endCharIndexKey];
  }
  return to;
}
function warnOnce(s) {
  if (!warned.has(s)) {
    console.warn(s);
    warned.add(s);
  }
}
function experimentalIs(v, c) {
  return v instanceof c;
}
function experimentalIsAlgNode(v) {
  return experimentalIs(v, Grouping) || experimentalIs(v, LineComment) || experimentalIs(v, Commutator) || experimentalIs(v, Conjugate) || experimentalIs(v, Move) || experimentalIs(v, Newline) || experimentalIs(v, Pause);
}
function areSameDirection(direction, move2) {
  return direction * Math.sign(move2.amount) >= 0;
}
function offsetMod(x, positiveMod, offset = 0) {
  return ((x - offset) % positiveMod + positiveMod) % positiveMod + offset;
}
function experimentalAppendMove(alg, addedMove, options) {
  const optionsHelper = new AppendOptionsHelper(options);
  const outputPrefix = Array.from(alg.childAlgNodes());
  let outputSuffix = [addedMove];
  function output() {
    return new Alg([...outputPrefix, ...outputSuffix]);
  }
  function modMove(move) {
    if (optionsHelper.cancelPuzzleSpecificModWrap() === "none") {
      return move;
    }
    const quantumMoveOrder = optionsHelper.puzzleSpecificSimplifyOptions()?.quantumMoveOrder;
    if (!quantumMoveOrder) {
      return move;
    }
    const mod = quantumMoveOrder(addedMove.quantum);
    let offset;
    switch (optionsHelper.cancelPuzzleSpecificModWrap()) {
      case "gravity": {
        offset = -Math.floor((mod - (move.amount < 0 ? 0 : 1)) / 2);
        break;
      }
      case "canonical-centered": {
        offset = -Math.floor((mod - 1) / 2);
        break;
      }
      case "canonical-positive": {
        offset = 0;
        break;
      }
      case "preserve-sign": {
        offset = move.amount < 0 ? 1 - mod : 0;
        break;
      }
      default: {
        throw new Error("Unknown mod wrap");
      }
    }
    const offsetAmount = offsetMod(move.amount, mod, offset);
    return move.modified({ amount: offsetAmount });
  }
  if (optionsHelper.cancelAny()) {
    let canCancelMoveBasedOnQuantum;
    const axis = optionsHelper.puzzleSpecificSimplifyOptions()?.axis;
    if (axis) {
      canCancelMoveBasedOnQuantum = (move) => axis.areQuantumMovesSameAxis(addedMove.quantum, move.quantum);
    } else {
      const newMoveQuantumString = addedMove.quantum.toString();
      canCancelMoveBasedOnQuantum = (move) => move.quantum.toString() === newMoveQuantumString;
    }
    const sameDirectionOnly = optionsHelper.cancelQuantum() === "same-direction";
    const quantumDirections = /* @__PURE__ */ new Map;
    quantumDirections.set(addedMove.quantum.toString(), Math.sign(addedMove.amount));
    let i;
    for (i = outputPrefix.length - 1;i >= 0; i--) {
      const move = outputPrefix[i].as(Move);
      if (!move) {
        break;
      }
      if (!canCancelMoveBasedOnQuantum(move)) {
        break;
      }
      const quantumKey = move.quantum.toString();
      if (sameDirectionOnly) {
        const existingQuantumDirectionOnAxis = quantumDirections.get(quantumKey);
        if (existingQuantumDirectionOnAxis && !areSameDirection(existingQuantumDirectionOnAxis, move)) {
          break;
        }
        quantumDirections.set(quantumKey, Math.sign(move.amount));
      }
    }
    const suffix = [...outputPrefix.splice(i + 1), addedMove];
    if (axis) {
      outputSuffix = axis.simplifySameAxisMoves(suffix, optionsHelper.cancelPuzzleSpecificModWrap() !== "none");
    } else {
      const amount = suffix.reduce((sum, move) => sum + move.amount, 0);
      if (quantumDirections.size !== 1) {
        throw new Error("Internal error: multiple quantums when one was expected");
      }
      outputSuffix = [new Move(addedMove.quantum, amount)];
    }
  }
  outputSuffix = outputSuffix.map((m) => modMove(m)).filter((move) => move.amount !== 0);
  return output();
}
function experimentalAppendNode(alg, leaf, options) {
  const maybeMove = leaf.as(Move);
  if (maybeMove) {
    return experimentalAppendMove(alg, maybeMove, options);
  } else {
    return new Alg([...alg.childAlgNodes(), leaf]);
  }
}
function dispatch(t, algNode, dataDown) {
  if (algNode.is(Grouping)) {
    return t.traverseGrouping(algNode, dataDown);
  }
  if (algNode.is(Move)) {
    return t.traverseMove(algNode, dataDown);
  }
  if (algNode.is(Commutator)) {
    return t.traverseCommutator(algNode, dataDown);
  }
  if (algNode.is(Conjugate)) {
    return t.traverseConjugate(algNode, dataDown);
  }
  if (algNode.is(Pause)) {
    return t.traversePause(algNode, dataDown);
  }
  if (algNode.is(Newline)) {
    return t.traverseNewline(algNode, dataDown);
  }
  if (algNode.is(LineComment)) {
    return t.traverseLineComment(algNode, dataDown);
  }
  throw new Error("unknown AlgNode");
}
function mustBeAlgNode(t) {
  if (t.is(Grouping) || t.is(Move) || t.is(Commutator) || t.is(Conjugate) || t.is(Pause) || t.is(Newline) || t.is(LineComment)) {
    return t;
  }
  throw new Error("internal error: expected AlgNode");
}
function functionFromTraversal(traversalConstructor, constructorArgs) {
  const instance = new traversalConstructor(...constructorArgs ?? []);
  return instance.traverseAlg.bind(instance);
}
function toIterable(input) {
  if (!input) {
    return [];
  }
  if (experimentalIs(input, Alg)) {
    return input.childAlgNodes();
  }
  if (typeof input === "string") {
    return parseAlg(input).childAlgNodes();
  }
  const iter = input;
  if (typeof iter[Symbol.iterator] === "function") {
    return iter;
  }
  throw new Error("Invalid AlgNode");
}
function experimentalEnsureAlg(alg) {
  if (experimentalIs(alg, Alg)) {
    return alg;
  }
  return new Alg(alg);
}
function spaceBetween(u1, u2) {
  if (u1.is(Newline) || u2.is(Newline)) {
    return "";
  }
  if (u2.as(Grouping)?.experimentalNISSPlaceholder) {
    return "";
  }
  if (u1.is(LineComment) && !u2.is(Newline)) {
    return `
`;
  }
  return " ";
}
var writeAlgDebugField = false, Comparable = class {
  is(c) {
    return this instanceof c;
  }
  as(c) {
    return this instanceof c ? this : null;
  }
}, AlgCommon, Commutator, Conjugate, MAX_INT = 2147483647, MAX_INT_DESCRIPTION = "2^31 - 1", MIN_INT = -2147483648, AlgBuilder = class {
  #algNodes = [];
  push(u) {
    this.#algNodes.push(u);
  }
  experimentalPushAlg(alg) {
    for (const u of alg.childAlgNodes()) {
      this.push(u);
    }
  }
  experimentalNumAlgNodes() {
    return this.#algNodes.length;
  }
  toAlg() {
    return new Alg(this.#algNodes);
  }
  reset() {
    this.#algNodes = [];
  }
}, LineComment, Newline, Pause, algDebugGlobals, AMOUNT_REGEX, MOVE_START_REGEX, QUANTUM_MOVE_REGEX, COMMENT_TEXT_REGEX, SQUARE1_PAIR_START_REGEX, SQUARE1_PAIR_END_REGEX, startCharIndexKey, endCharIndexKey, AlgParser = class {
  #input = "";
  #idx = 0;
  #nissQueue = [];
  parseAlg(input) {
    this.#input = input;
    this.#idx = 0;
    const alg = this.parseAlgWithStopping([]);
    this.mustBeAtEndOfInput();
    const algNodes = Array.from(alg.childAlgNodes());
    if (this.#nissQueue.length > 0) {
      for (const nissGrouping of this.#nissQueue.reverse()) {
        algNodes.push(nissGrouping);
      }
    }
    const newAlg = new Alg(algNodes);
    const {
      [startCharIndexKey]: startCharIndex,
      [endCharIndexKey]: endCharIndex
    } = alg;
    addCharIndices(newAlg, startCharIndex, endCharIndex);
    return newAlg;
  }
  parseMove(input) {
    this.#input = input;
    this.#idx = 0;
    const move = this.parseMoveImpl();
    this.mustBeAtEndOfInput();
    return move;
  }
  parseQuantumMove(input) {
    this.#input = input;
    this.#idx = 0;
    const quantumMove = this.parseQuantumMoveImpl();
    this.mustBeAtEndOfInput();
    return quantumMove;
  }
  mustBeAtEndOfInput() {
    if (this.#idx !== this.#input.length) {
      throw new Error("parsing unexpectedly ended early");
    }
  }
  parseAlgWithStopping(stopBefore) {
    let algStartIdx = this.#idx;
    let algEndIdx = this.#idx;
    const algBuilder = new AlgBuilder;
    let crowded = false;
    const mustNotBeCrowded = (idx) => {
      if (crowded) {
        throw new Error(`Unexpected character at index ${idx}. Are you missing a space?`);
      }
    };
    while (this.#idx < this.#input.length) {
      const savedCharIndex = this.#idx;
      if (stopBefore.includes(this.#input[this.#idx])) {
        return addCharIndices(algBuilder.toAlg(), algStartIdx, algEndIdx);
      }
      if (this.tryConsumeNext(" ")) {
        crowded = false;
        if (algBuilder.experimentalNumAlgNodes() === 0) {
          algStartIdx = this.#idx;
        }
      } else if (MOVE_START_REGEX.test(this.#input[this.#idx])) {
        mustNotBeCrowded(savedCharIndex);
        const move = this.parseMoveImpl();
        algBuilder.push(move);
        crowded = true;
        algEndIdx = this.#idx;
      } else if (this.tryConsumeNext("(")) {
        mustNotBeCrowded(savedCharIndex);
        const sq1PairStartMatch = this.tryRegex(SQUARE1_PAIR_START_REGEX);
        if (sq1PairStartMatch) {
          const topAmountString = sq1PairStartMatch[1];
          const savedCharIndexD = this.#idx;
          const sq1PairEndMatch = this.parseRegex(SQUARE1_PAIR_END_REGEX);
          const uMove = addCharIndices(new Move(new QuantumMove("U_SQ_"), parseInt(topAmountString)), savedCharIndex + 1, savedCharIndex + 1 + topAmountString.length);
          const dMove = addCharIndices(new Move(new QuantumMove("D_SQ_"), parseInt(sq1PairEndMatch[1])), savedCharIndexD, this.#idx - 1);
          const alg = addCharIndices(new Alg([uMove, dMove]), savedCharIndex + 1, this.#idx - 1);
          algBuilder.push(addCharIndices(new Grouping(alg), savedCharIndex, this.#idx));
          crowded = true;
          algEndIdx = this.#idx;
        } else {
          const alg = this.parseAlgWithStopping([")"]);
          this.mustConsumeNext(")");
          const amount = this.parseAmount();
          algBuilder.push(addCharIndices(new Grouping(alg, amount), savedCharIndex, this.#idx));
          crowded = true;
          algEndIdx = this.#idx;
        }
      } else if (this.tryConsumeNext("^")) {
        if (!algDebugGlobals.caretNISSNotationEnabled) {
          throw new Error("Alg contained a caret but caret NISS notation is not enabled.");
        }
        this.mustConsumeNext("(");
        const alg = this.parseAlgWithStopping([")"]);
        this.popNext();
        const grouping = new Grouping(alg, -1);
        const placeholder = new Pause;
        grouping.experimentalNISSPlaceholder = placeholder;
        placeholder.experimentalNISSGrouping = grouping;
        this.#nissQueue.push(grouping);
        algBuilder.push(placeholder);
      } else if (this.tryConsumeNext("[")) {
        mustNotBeCrowded(savedCharIndex);
        const A = this.parseAlgWithStopping([",", ":"]);
        const separator = this.popNext();
        const B = this.parseAlgWithStopping(["]"]);
        this.mustConsumeNext("]");
        let unrepeated;
        switch (separator) {
          case ":": {
            unrepeated = addCharIndices(new Conjugate(A, B), savedCharIndex, this.#idx);
            crowded = true;
            algEndIdx = this.#idx;
            break;
          }
          case ",": {
            unrepeated = addCharIndices(new Commutator(A, B), savedCharIndex, this.#idx);
            crowded = true;
            algEndIdx = this.#idx;
            break;
          }
          default:
            throw new Error("unexpected parsing error");
        }
        const afterClosingBracketIdx = this.#idx;
        const amount = this.parseAmount();
        if (amount === 1) {
          algBuilder.push(unrepeated);
        } else {
          const unrepeatedAlg = addCharIndices(new Alg([unrepeated]), savedCharIndex, afterClosingBracketIdx);
          const grouping = addCharIndices(new Grouping(unrepeatedAlg, amount), savedCharIndex, this.#idx);
          algBuilder.push(grouping);
        }
        crowded = true;
        algEndIdx = this.#idx;
      } else if (this.tryConsumeNext(`
`)) {
        algBuilder.push(addCharIndices(new Newline, savedCharIndex, this.#idx));
        crowded = false;
        algEndIdx = this.#idx;
      } else if (this.tryConsumeNext("/")) {
        if (this.tryConsumeNext("/")) {
          mustNotBeCrowded(savedCharIndex);
          const [text] = this.parseRegex(COMMENT_TEXT_REGEX);
          algBuilder.push(addCharIndices(new LineComment(text), savedCharIndex, this.#idx));
          crowded = false;
          algEndIdx = this.#idx;
        } else {
          algBuilder.push(addCharIndices(new Move("_SLASH_"), savedCharIndex, this.#idx));
          crowded = true;
          algEndIdx = this.#idx;
        }
      } else if (this.tryConsumeNext(".")) {
        mustNotBeCrowded(savedCharIndex);
        algBuilder.push(addCharIndices(new Pause, savedCharIndex, this.#idx));
        crowded = true;
        algEndIdx = this.#idx;
      } else {
        throw new Error(`Unexpected character: ${this.popNext()}`);
      }
    }
    if (this.#idx !== this.#input.length) {
      throw new Error("did not finish parsing?");
    }
    if (stopBefore.length > 0) {
      throw new Error("expected stopping");
    }
    return addCharIndices(algBuilder.toAlg(), algStartIdx, algEndIdx);
  }
  parseQuantumMoveImpl() {
    const [, , , outerLayerStr, innerLayerStr, family] = this.parseRegex(QUANTUM_MOVE_REGEX);
    return new QuantumMove(family, parseIntWithEmptyFallback(innerLayerStr, undefined), parseIntWithEmptyFallback(outerLayerStr, undefined));
  }
  parseMoveImpl() {
    const savedCharIndex = this.#idx;
    if (this.tryConsumeNext("/")) {
      return addCharIndices(new Move("_SLASH_"), savedCharIndex, this.#idx);
    }
    let quantumMove = this.parseQuantumMoveImpl();
    let [amount, hadEmptyAbsAmount] = this.parseAmountAndTrackEmptyAbsAmount();
    const suffix = this.parseMoveSuffix();
    if (suffix) {
      if (amount < 0) {
        throw new Error("uh-oh");
      }
      if ((suffix === "++" || suffix === "--") && amount !== 1) {
        throw new Error("Pochmann ++ or -- moves cannot have an amount other than 1.");
      }
      if ((suffix === "++" || suffix === "--") && !hadEmptyAbsAmount) {
        throw new Error("Pochmann ++ or -- moves cannot have an amount written as a number.");
      }
      if ((suffix === "+" || suffix === "-") && hadEmptyAbsAmount) {
        throw new Error("Clock dial moves must have an amount written as a natural number followed by + or -.");
      }
      if (suffix.startsWith("+")) {
        quantumMove = quantumMove.modified({
          family: `${quantumMove.family}_${suffix === "+" ? "PLUS" : "PLUSPLUS"}_`
        });
      }
      if (suffix.startsWith("-")) {
        quantumMove = quantumMove.modified({
          family: `${quantumMove.family}_${suffix === "-" ? "PLUS" : "PLUSPLUS"}_`
        });
        amount *= -1;
      }
    }
    const move = addCharIndices(new Move(quantumMove, amount), savedCharIndex, this.#idx);
    return move;
  }
  parseMoveSuffix() {
    if (this.tryConsumeNext("+")) {
      if (this.tryConsumeNext("+")) {
        return "++";
      }
      return "+";
    }
    if (this.tryConsumeNext("-")) {
      if (this.tryConsumeNext("-")) {
        return "--";
      }
      return "-";
    }
    return null;
  }
  parseAmountAndTrackEmptyAbsAmount() {
    const savedIdx = this.#idx;
    const [, absAmountStr, primeStr] = this.parseRegex(AMOUNT_REGEX);
    if (absAmountStr?.startsWith("0") && absAmountStr !== "0") {
      throw new Error(`Error at char index ${savedIdx}: An amount can only start with 0 if it's exactly the digit 0.`);
    }
    return [
      parseIntWithEmptyFallback(absAmountStr, 1) * (primeStr === "'" ? -1 : 1),
      !absAmountStr
    ];
  }
  parseAmount() {
    const savedIdx = this.#idx;
    const [, absAmountStr, primeStr] = this.parseRegex(AMOUNT_REGEX);
    if (absAmountStr?.startsWith("0") && absAmountStr !== "0") {
      throw new Error(`Error at char index ${savedIdx}: An amount number can only start with 0 if it's exactly the digit 0.`);
    }
    return parseIntWithEmptyFallback(absAmountStr, 1) * (primeStr === "'" ? -1 : 1);
  }
  parseRegex(regex) {
    const arr = regex.exec(this.remaining());
    if (arr === null) {
      throw new Error("internal parsing error");
    }
    this.#idx += arr[0].length;
    return arr;
  }
  tryRegex(regex) {
    const arr = regex.exec(this.remaining());
    if (arr === null) {
      return null;
    }
    this.#idx += arr[0].length;
    return arr;
  }
  remaining() {
    return this.#input.slice(this.#idx);
  }
  popNext() {
    const next = this.#input[this.#idx];
    this.#idx++;
    return next;
  }
  tryConsumeNext(expected) {
    if (this.#input[this.#idx] === expected) {
      this.#idx++;
      return true;
    }
    return false;
  }
  mustConsumeNext(expected) {
    const next = this.popNext();
    if (next !== expected) {
      throw new Error(`expected \`${expected}\` while parsing, encountered ${next}`);
    }
    return next;
  }
}, warned, QuantumWithAmount = class {
  quantum;
  amount;
  constructor(quantum, amount = 1) {
    this.quantum = quantum;
    this.amount = amount;
    if (!Number.isInteger(this.amount) || this.amount < MIN_INT || this.amount > MAX_INT) {
      throw new Error(`AlgNode amount absolute value must be a non-negative integer below ${MAX_INT_DESCRIPTION}.`);
    }
  }
  suffix() {
    let s = "";
    const absAmount = Math.abs(this.amount);
    if (absAmount !== 1) {
      s += absAmount;
    }
    if (this.amount < 0) {
      s += "'";
    }
    return s;
  }
  isIdentical(other) {
    return this.quantum.isIdentical(other.quantum) && this.amount === other.amount;
  }
  *experimentalExpand(iterDir, depth) {
    const absAmount = Math.abs(this.amount);
    const newIterDir = toggleDirection(iterDir, this.amount < 0);
    for (let i = 0;i < absAmount; i++) {
      yield* this.quantum.experimentalExpand(newIterDir, depth);
    }
  }
}, QuantumMove, Move, Square1TupleFormatter = class {
  quantumU_SQ_ = null;
  quantumD_SQ_ = null;
  format(grouping, experimentalSerializationOptions) {
    if (experimentalSerializationOptions?.notation === "LGN") {
      return null;
    }
    if (grouping.amount !== 1) {
      return null;
    }
    const amounts = this.tuple(grouping);
    if (!amounts) {
      return null;
    }
    return `(${amounts.map((move) => move.amount).join(", ")})`;
  }
  tuple(grouping) {
    if (grouping.amount !== 1) {
      return null;
    }
    this.quantumU_SQ_ ||= new QuantumMove("U_SQ_");
    this.quantumD_SQ_ ||= new QuantumMove("D_SQ_");
    const quantumAlg = grouping.alg;
    if (quantumAlg.experimentalNumChildAlgNodes() === 2) {
      const [U, D] = quantumAlg.childAlgNodes();
      if (U.as(Move)?.quantum.isIdentical(this.quantumU_SQ_) && D.as(Move)?.quantum.isIdentical(this.quantumD_SQ_)) {
        return [U, D];
      }
    }
    return null;
  }
}, square1TupleFormatterInstance, Grouping, DEFAULT_DIRECTIONAL = "any-direction", AppendOptionsHelper = class {
  constructor(config = {}) {
    this.config = config;
  }
  cancelQuantum() {
    const { cancel } = this.config;
    if (cancel === true) {
      return DEFAULT_DIRECTIONAL;
    }
    if (cancel === false) {
      return "none";
    }
    return cancel?.directional ?? "none";
  }
  cancelAny() {
    return this.config.cancel && this.cancelQuantum() !== "none";
  }
  cancelPuzzleSpecificModWrap() {
    const { cancel } = this.config;
    if (cancel === true || cancel === false) {
      return "canonical-centered";
    }
    if (cancel?.puzzleSpecificModWrap) {
      return cancel?.puzzleSpecificModWrap;
    }
    return cancel?.directional === "same-direction" ? "preserve-sign" : "canonical-centered";
  }
  puzzleSpecificSimplifyOptions() {
    return this.config.puzzleLoader?.puzzleSpecificSimplifyOptions ?? this.config.puzzleSpecificSimplifyOptions;
  }
}, TraversalDownUp = class {
  traverseAlgNode(algNode, dataDown) {
    return dispatch(this, algNode, dataDown);
  }
  traverseIntoAlgNode(algNode, dataDown) {
    return mustBeAlgNode(this.traverseAlgNode(algNode, dataDown));
  }
}, Simplify, simplify, Alg, Example;
var init_chunk_SWKNZGJF = __esm(() => {
  AlgCommon = class extends Comparable {
    constructor() {
      super();
      if (writeAlgDebugField) {
        Object.defineProperty(this, "_debugStr", {
          get: () => {
            return this.toString();
          }
        });
      }
    }
    get log() {
      return console.log.bind(console, this, this.toString());
    }
  };
  Commutator = class _Commutator extends AlgCommon {
    #A;
    #B;
    constructor(aSource, bSource) {
      super();
      this.#A = experimentalEnsureAlg(aSource);
      this.#B = experimentalEnsureAlg(bSource);
    }
    get A() {
      return this.#A;
    }
    get B() {
      return this.#B;
    }
    isIdentical(other) {
      const otherAsCommutator = other.as(_Commutator);
      return !!(otherAsCommutator?.A.isIdentical(this.A) && otherAsCommutator?.B.isIdentical(this.B));
    }
    invert() {
      return new _Commutator(this.#B, this.#A);
    }
    *experimentalExpand(iterDir = 1, depth) {
      depth ??= Infinity;
      if (depth === 0) {
        yield iterDir === 1 ? this : this.invert();
      } else {
        if (iterDir === 1) {
          yield* this.A.experimentalExpand(1, depth - 1);
          yield* this.B.experimentalExpand(1, depth - 1);
          yield* this.A.experimentalExpand(-1, depth - 1);
          yield* this.B.experimentalExpand(-1, depth - 1);
        } else {
          yield* this.B.experimentalExpand(1, depth - 1);
          yield* this.A.experimentalExpand(1, depth - 1);
          yield* this.B.experimentalExpand(-1, depth - 1);
          yield* this.A.experimentalExpand(-1, depth - 1);
        }
      }
    }
    toString(experimentalSerializationOptions) {
      return `[${this.#A.toString(experimentalSerializationOptions)}, ${this.#B.toString(experimentalSerializationOptions)}]`;
    }
  };
  Conjugate = class _Conjugate extends AlgCommon {
    #A;
    #B;
    constructor(aSource, bSource) {
      super();
      this.#A = experimentalEnsureAlg(aSource);
      this.#B = experimentalEnsureAlg(bSource);
    }
    get A() {
      return this.#A;
    }
    get B() {
      return this.#B;
    }
    isIdentical(other) {
      const otherAsConjugate = other.as(_Conjugate);
      return !!(otherAsConjugate?.A.isIdentical(this.A) && otherAsConjugate?.B.isIdentical(this.B));
    }
    invert() {
      return new _Conjugate(this.#A, this.#B.invert());
    }
    *experimentalExpand(iterDir, depth) {
      depth ??= Infinity;
      if (depth === 0) {
        yield iterDir === 1 ? this : this.invert();
      } else {
        yield* this.A.experimentalExpand(1, depth - 1);
        yield* this.B.experimentalExpand(iterDir, depth - 1);
        yield* this.A.experimentalExpand(-1, depth - 1);
      }
    }
    toString(experimentalSerializationOptions) {
      return `[${this.A.toString(experimentalSerializationOptions)}: ${this.B.toString(experimentalSerializationOptions)}]`;
    }
  };
  LineComment = class _LineComment extends AlgCommon {
    #text;
    constructor(commentText) {
      super();
      if (commentText.includes(`
`) || commentText.includes("\r")) {
        throw new Error("LineComment cannot contain newline");
      }
      this.#text = commentText;
    }
    get text() {
      return this.#text;
    }
    isIdentical(other) {
      const otherAsLineComment = other;
      return other.is(_LineComment) && this.#text === otherAsLineComment.#text;
    }
    invert() {
      return this;
    }
    *experimentalExpand(_iterDir = 1, _depth = Infinity) {
      yield this;
    }
    toString(_experimentalSerializationOptions) {
      return `//${this.#text}`;
    }
  };
  Newline = class _Newline extends AlgCommon {
    toString(_experimentalSerializationOptions) {
      return `
`;
    }
    isIdentical(other) {
      return other.is(_Newline);
    }
    invert() {
      return this;
    }
    *experimentalExpand(_iterDir = 1, _depth = Infinity) {
      yield this;
    }
  };
  Pause = class _Pause extends AlgCommon {
    experimentalNISSGrouping;
    toString(_experimentalSerializationOptions) {
      return ".";
    }
    isIdentical(other) {
      return other.is(_Pause);
    }
    invert() {
      return this;
    }
    *experimentalExpand(_iterDir = 1, _depth = Infinity) {
      yield this;
    }
  };
  algDebugGlobals = {
    caretNISSNotationEnabled: true
  };
  AMOUNT_REGEX = /^(\d+)?('?)/;
  MOVE_START_REGEX = /^[_\dA-Za-z]/;
  QUANTUM_MOVE_REGEX = /^((([1-9]\d*)-)?([1-9]\d*))?([_A-Za-z]+)/;
  COMMENT_TEXT_REGEX = /^[^\n]*/;
  SQUARE1_PAIR_START_REGEX = /^(-?\d+), ?/;
  SQUARE1_PAIR_END_REGEX = /^(-?\d+)\)/;
  startCharIndexKey = Symbol("startCharIndex");
  endCharIndexKey = Symbol("endCharIndex");
  warned = /* @__PURE__ */ new Set;
  QuantumMove = class _QuantumMove extends Comparable {
    #family;
    #innerLayer;
    #outerLayer;
    constructor(family, innerLayer, outerLayer) {
      super();
      this.#family = family;
      this.#innerLayer = innerLayer ?? null;
      this.#outerLayer = outerLayer ?? null;
      Object.freeze(this);
      if (this.#innerLayer !== null && (!Number.isInteger(this.#innerLayer) || this.#innerLayer < 1 || this.#innerLayer > MAX_INT)) {
        throw new Error(`QuantumMove inner layer must be a positive integer below ${MAX_INT_DESCRIPTION}.`);
      }
      if (this.#outerLayer !== null && (!Number.isInteger(this.#outerLayer) || this.#outerLayer < 1 || this.#outerLayer > MAX_INT)) {
        throw new Error(`QuantumMove outer layer must be a positive integer below ${MAX_INT_DESCRIPTION}.`);
      }
      if (this.#outerLayer !== null && this.#innerLayer !== null && this.#innerLayer <= this.#outerLayer) {
        throw new Error("QuantumMove outer layer must be smaller than inner layer.");
      }
      if (this.#outerLayer !== null && this.#innerLayer === null) {
        throw new Error("QuantumMove with an outer layer must have an inner layer");
      }
    }
    static fromString(s) {
      return parseQuantumMove(s);
    }
    modified(modifications) {
      return new _QuantumMove(modifications.family ?? this.#family, modifications.innerLayer ?? this.#innerLayer, modifications.outerLayer ?? this.#outerLayer);
    }
    isIdentical(other) {
      const otherAsQuantumMove = other;
      return other.is(_QuantumMove) && this.#family === otherAsQuantumMove.#family && this.#innerLayer === otherAsQuantumMove.#innerLayer && this.#outerLayer === otherAsQuantumMove.#outerLayer;
    }
    get family() {
      return this.#family;
    }
    get outerLayer() {
      return this.#outerLayer;
    }
    get innerLayer() {
      return this.#innerLayer;
    }
    experimentalExpand() {
      throw new Error("experimentalExpand() cannot be called on a `QuantumMove` directly.");
    }
    toString(_experimentalSerializationOptions) {
      let s = this.#family;
      if (this.#innerLayer !== null) {
        s = String(this.#innerLayer) + s;
        if (this.#outerLayer !== null) {
          s = `${String(this.#outerLayer)}-${s}`;
        }
      }
      return s;
    }
  };
  Move = class _Move extends AlgCommon {
    #quantumWithAmount;
    constructor(...args) {
      super();
      if (typeof args[0] === "string") {
        if (args[1] ?? null) {
          this.#quantumWithAmount = new QuantumWithAmount(QuantumMove.fromString(args[0]), args[1]);
          return;
        } else {
          return _Move.fromString(args[0]);
        }
      }
      this.#quantumWithAmount = new QuantumWithAmount(args[0], args[1]);
    }
    isIdentical(other) {
      const otherAsMove = other.as(_Move);
      return !!otherAsMove && this.#quantumWithAmount.isIdentical(otherAsMove.#quantumWithAmount);
    }
    invert() {
      return transferCharIndex(this, new _Move(this.#quantumWithAmount.quantum, this.#isSlash() ? this.amount : -this.amount));
    }
    *experimentalExpand(iterDir = 1) {
      if (iterDir === 1) {
        yield this;
      } else {
        yield this.modified({
          amount: -this.amount
        });
      }
    }
    get quantum() {
      return this.#quantumWithAmount.quantum;
    }
    modified(modifications) {
      return new _Move(this.#quantumWithAmount.quantum.modified(modifications), modifications.amount ?? this.amount);
    }
    static fromString(s) {
      return parseMove(s);
    }
    get amount() {
      return this.#quantumWithAmount.amount;
    }
    get type() {
      warnOnce("deprecated: type");
      return "blockMove";
    }
    get family() {
      return this.#quantumWithAmount.quantum.family ?? undefined;
    }
    get outerLayer() {
      return this.#quantumWithAmount.quantum.outerLayer ?? undefined;
    }
    get innerLayer() {
      return this.#quantumWithAmount.quantum.innerLayer ?? undefined;
    }
    #cachedSlashMove;
    #isSlash() {
      return this.isIdentical(this.#cachedSlashMove ??= new _Move("_SLASH_"));
    }
    toString(experimentalSerializationOptions) {
      if (experimentalSerializationOptions?.notation !== "LGN") {
        if (this.#isSlash()) {
          return "/";
        }
        if (this.family.endsWith("_PLUS_")) {
          return this.#quantumWithAmount.quantum.toString().slice(0, -6) + Math.abs(this.amount) + (this.amount < 0 ? "-" : "+");
        }
        if (this.family.endsWith("_PLUSPLUS_")) {
          const absAmount = Math.abs(this.amount);
          return this.#quantumWithAmount.quantum.toString().slice(0, -10) + (absAmount === 1 ? "" : absAmount) + (this.amount < 0 ? "--" : "++");
        }
      }
      return this.#quantumWithAmount.quantum.toString(experimentalSerializationOptions) + this.#quantumWithAmount.suffix();
    }
  };
  square1TupleFormatterInstance = new Square1TupleFormatter;
  Grouping = class _Grouping extends AlgCommon {
    #quantumWithAmount;
    experimentalNISSPlaceholder;
    constructor(algSource, amount) {
      super();
      const alg = experimentalEnsureAlg(algSource);
      this.#quantumWithAmount = new QuantumWithAmount(alg, amount);
    }
    isIdentical(other) {
      const otherAsGrouping = other;
      return other.is(_Grouping) && this.#quantumWithAmount.isIdentical(otherAsGrouping.#quantumWithAmount);
    }
    get alg() {
      return this.#quantumWithAmount.quantum;
    }
    get amount() {
      return this.#quantumWithAmount.amount;
    }
    get experimentalRepetitionSuffix() {
      return this.#quantumWithAmount.suffix();
    }
    invert() {
      const amounts = square1TupleFormatterInstance.tuple(this);
      if (amounts) {
        const [moveU, moveD] = amounts;
        return new _Grouping(new Alg([moveU.invert(), moveD.invert()]));
      }
      return new _Grouping(this.#quantumWithAmount.quantum, -this.#quantumWithAmount.amount);
    }
    *experimentalExpand(iterDir = 1, depth) {
      depth ??= Infinity;
      if (depth === 0) {
        yield iterDir === 1 ? this : this.invert();
      } else {
        yield* this.#quantumWithAmount.experimentalExpand(iterDir, depth - 1);
      }
    }
    static fromString() {
      throw new Error("unimplemented");
    }
    #unrepeatedString(experimentalSerializationOptions) {
      const insideString = this.#quantumWithAmount.quantum.toString(experimentalSerializationOptions);
      const iter = this.alg.childAlgNodes();
      const { value } = iter.next();
      if (iter.next().done && (value?.is(Commutator) || value?.is(Conjugate))) {
        return insideString;
      }
      return `(${insideString})`;
    }
    toString(experimentalSerializationOptions) {
      return square1TupleFormatterInstance.format(this, experimentalSerializationOptions) ?? `${this.#unrepeatedString(experimentalSerializationOptions)}${this.#quantumWithAmount.suffix()}`;
    }
    experimentalAsSquare1Tuple() {
      return square1TupleFormatterInstance.tuple(this);
    }
  };
  Simplify = class extends TraversalDownUp {
    #newPlaceholderAssociationsMap;
    #newPlaceholderAssociations() {
      return this.#newPlaceholderAssociationsMap ??= /* @__PURE__ */ new Map;
    }
    #descendOptions(options) {
      return {
        ...options,
        depth: options.depth ? options.depth - 1 : null
      };
    }
    *traverseAlg(alg, options) {
      if (options.depth === 0) {
        yield* alg.childAlgNodes();
        return;
      }
      let output = [];
      const newOptions = this.#descendOptions(options);
      for (const algNode of alg.childAlgNodes()) {
        for (const traversedNode of this.traverseAlgNode(algNode, newOptions)) {
          output = Array.from(experimentalAppendNode(new Alg(output), traversedNode, newOptions).childAlgNodes());
        }
      }
      for (const newAlgNode of output) {
        yield newAlgNode;
      }
    }
    *traverseGrouping(grouping, options) {
      if (options.depth === 0) {
        yield grouping;
        return;
      }
      if (grouping.amount === 0) {
        return;
      }
      const newGrouping = new Grouping(this.traverseAlg(grouping.alg, this.#descendOptions(options)), grouping.amount);
      if (newGrouping.alg.experimentalIsEmpty()) {
        return;
      }
      const newPlaceholder = this.#newPlaceholderAssociations().get(grouping);
      if (newPlaceholder) {
        newGrouping.experimentalNISSPlaceholder = newPlaceholder;
        newPlaceholder.experimentalNISSGrouping = newGrouping;
      }
      yield newGrouping;
    }
    *traverseMove(move, _options) {
      yield move;
    }
    #doChildrenCommute(A, B, options) {
      if (A.experimentalNumChildAlgNodes() === 1 && B.experimentalNumChildAlgNodes() === 1) {
        const aMove = Array.from(A.childAlgNodes())[0]?.as(Move);
        const bMove = Array.from(B.childAlgNodes())[0]?.as(Move);
        if (!(aMove && bMove)) {
          return false;
        }
        if (bMove.quantum.isIdentical(aMove.quantum)) {
          return true;
        }
        const appendOptionsHelper = new AppendOptionsHelper(options);
        if (appendOptionsHelper.puzzleSpecificSimplifyOptions()?.axis?.areQuantumMovesSameAxis(aMove.quantum, bMove.quantum)) {
          return true;
        }
      }
      return false;
    }
    *traverseCommutator(commutator, options) {
      if (options.depth === 0) {
        yield commutator;
        return;
      }
      const newOptions = this.#descendOptions(options);
      const newCommutator = new Commutator(this.traverseAlg(commutator.A, newOptions), this.traverseAlg(commutator.B, newOptions));
      if (newCommutator.A.experimentalIsEmpty() || newCommutator.B.experimentalIsEmpty() || newCommutator.A.isIdentical(newCommutator.B) || newCommutator.A.isIdentical(newCommutator.B.invert()) || this.#doChildrenCommute(newCommutator.A, newCommutator.B, options)) {
        return;
      }
      yield newCommutator;
    }
    *traverseConjugate(conjugate, options) {
      if (options.depth === 0) {
        yield conjugate;
        return;
      }
      const newOptions = this.#descendOptions(options);
      const newConjugate = new Conjugate(this.traverseAlg(conjugate.A, newOptions), this.traverseAlg(conjugate.B, newOptions));
      if (newConjugate.B.experimentalIsEmpty()) {
        return;
      }
      if (newConjugate.A.experimentalIsEmpty() || newConjugate.A.isIdentical(newConjugate.B) || newConjugate.A.isIdentical(newConjugate.B.invert()) || this.#doChildrenCommute(newConjugate.A, newConjugate.B, options)) {
        yield* conjugate.B.childAlgNodes();
        return;
      }
      yield newConjugate;
    }
    *traversePause(pause, _options) {
      if (pause.experimentalNISSGrouping) {
        const newPause = new Pause;
        this.#newPlaceholderAssociations().set(pause.experimentalNISSGrouping, newPause);
        yield newPause;
      } else {
        yield pause;
      }
    }
    *traverseNewline(newline, _options) {
      yield newline;
    }
    *traverseLineComment(comment, _options) {
      yield comment;
    }
  };
  simplify = functionFromTraversal(Simplify);
  Alg = class _Alg extends AlgCommon {
    #algNodes;
    constructor(alg) {
      super();
      this.#algNodes = Array.from(toIterable(alg));
      for (const algNode of this.#algNodes) {
        if (!experimentalIsAlgNode(algNode)) {
          throw new Error("An alg can only contain alg nodes.");
        }
      }
    }
    isIdentical(other) {
      const otherAsAlg = other;
      if (!other.is(_Alg)) {
        return false;
      }
      const l1 = Array.from(this.#algNodes);
      const l2 = Array.from(otherAsAlg.#algNodes);
      if (l1.length !== l2.length) {
        return false;
      }
      for (let i = 0;i < l1.length; i++) {
        if (!l1[i].isIdentical(l2[i])) {
          return false;
        }
      }
      return true;
    }
    invert() {
      return new _Alg(reverse(Array.from(this.#algNodes).map((u) => u.invert())));
    }
    *experimentalExpand(iterDir = 1, depth) {
      depth ??= Infinity;
      for (const algNode of direct(this.#algNodes, iterDir)) {
        yield* algNode.experimentalExpand(iterDir, depth);
      }
    }
    expand(options) {
      return new _Alg(this.experimentalExpand(1, options?.depth ?? Infinity));
    }
    *experimentalLeafMoves() {
      for (const leaf of this.experimentalExpand()) {
        if (leaf.is(Move)) {
          yield leaf;
        }
      }
    }
    concat(input) {
      return new _Alg(Array.from(this.#algNodes).concat(Array.from(toIterable(input))));
    }
    experimentalIsEmpty() {
      for (const _ of this.#algNodes) {
        return false;
      }
      return true;
    }
    static fromString(s) {
      return parseAlg(s);
    }
    units() {
      return this.childAlgNodes();
    }
    *childAlgNodes() {
      for (const algNode of this.#algNodes) {
        yield algNode;
      }
    }
    experimentalNumUnits() {
      return this.experimentalNumChildAlgNodes();
    }
    experimentalNumChildAlgNodes() {
      return Array.from(this.#algNodes).length;
    }
    get type() {
      warnOnce("deprecated: type");
      return "sequence";
    }
    toString(experimentalSerializationOptions) {
      let output = "";
      let previousVisibleAlgNode = null;
      for (const algNode of this.#algNodes) {
        if (previousVisibleAlgNode) {
          output += spaceBetween(previousVisibleAlgNode, algNode);
        }
        const nissGrouping = algNode.as(Pause)?.experimentalNISSGrouping;
        if (nissGrouping) {
          if (nissGrouping.amount !== -1) {
            throw new Error("Invalid NISS Grouping amount!");
          }
          output += `^(${nissGrouping.alg.toString(experimentalSerializationOptions)})`;
        } else if (algNode.as(Grouping)?.experimentalNISSPlaceholder) {} else {
          output += algNode.toString(experimentalSerializationOptions);
        }
        previousVisibleAlgNode = algNode;
      }
      return output;
    }
    experimentalSimplify(options) {
      return new _Alg(simplify(this, options ?? {}));
    }
    simplify(options) {
      return this.experimentalSimplify(options);
    }
  };
  Example = {
    Sune: new Alg([
      new Move("R", 1),
      new Move("U", 1),
      new Move("R", -1),
      new Move("U", 1),
      new Move("R", 1),
      new Move("U", -2),
      new Move("R", -1)
    ]),
    AntiSune: new Alg([
      new Move("R", 1),
      new Move("U", 2),
      new Move("R", -1),
      new Move("U", -1),
      new Move("R", 1),
      new Move("U", -1),
      new Move("R", -1)
    ]),
    SuneCommutator: new Alg([
      new Commutator(new Alg([new Move("R", 1), new Move("U", 1), new Move("R", -2)]), new Alg([
        new Conjugate(new Alg([new Move("R", 1)]), new Alg([new Move("U", 1)]))
      ]))
    ]),
    Niklas: new Alg([
      new Move("R", 1),
      new Move("U", -1),
      new Move("L", -1),
      new Move("U", 1),
      new Move("R", -1),
      new Move("U", -1),
      new Move("L", 1),
      new Move("U", 1)
    ]),
    EPerm: new Alg([
      new Move("x", -1),
      new Commutator(new Alg([
        new Conjugate(new Alg([new Move("R", 1)]), new Alg([new Move("U", -1)]))
      ]), new Alg([new Move("D", 1)])),
      new Commutator(new Alg([
        new Conjugate(new Alg([new Move("R", 1)]), new Alg([new Move("U", 1)]))
      ]), new Alg([new Move("D", 1)])),
      new Move("x", 1)
    ]),
    FURURFCompact: new Alg([
      new Conjugate(new Alg([new Move("F", 1)]), new Alg([
        new Commutator(new Alg([new Move("U", 1)]), new Alg([new Move("R", 1)]))
      ]))
    ]),
    APermCompact: new Alg([
      new Conjugate(new Alg([new Move("R", 2)]), new Alg([
        new Commutator(new Alg([new Move("F", 2)]), new Alg([new Move("R", -1), new Move("B", -1), new Move("R", 1)]))
      ]))
    ]),
    FURURFMoves: new Alg([
      new Move("F", 1),
      new Move("U", 1),
      new Move("R", 1),
      new Move("U", -1),
      new Move("R", -1),
      new Move("F", -1)
    ]),
    TPerm: new Alg([
      new Move("R", 1),
      new Move("U", 1),
      new Move("R", -1),
      new Move("U", -1),
      new Move("R", -1),
      new Move("F", 1),
      new Move("R", 2),
      new Move("U", -1),
      new Move("R", -1),
      new Move("U", -1),
      new Move("R", 1),
      new Move("U", 1),
      new Move("R", -1),
      new Move("F", -1)
    ]),
    HeadlightSwaps: new Alg([
      new Conjugate(new Alg([new Move("F", 1)]), new Alg([
        new Grouping(new Alg([
          new Commutator(new Alg([new Move("R", 1)]), new Alg([new Move("U", 1)]))
        ]), 3)
      ]))
    ]),
    TriplePause: new Alg([new Pause, new Pause, new Pause])
  };
});

// node_modules/cubing/dist/lib/cubing/puzzle-geometry/index.js
var exports_puzzle_geometry = {};
__export(exports_puzzle_geometry, {
  schreierSims: () => schreierSims,
  parsePuzzleDescription: () => parsePuzzleDescription,
  parseOptions: () => parseOptions,
  getPuzzleGeometryByName: () => getPuzzleGeometryByName,
  getPuzzleGeometryByDesc: () => getPuzzleGeometryByDesc,
  getPuzzleDescriptionString: () => getPuzzleDescriptionString,
  getPG3DNamedPuzzles: () => getPG3DNamedPuzzles,
  Quat: () => Quat,
  PuzzleGeometry: () => PuzzleGeometry,
  ExperimentalPGNotation: () => PGNotation,
  EXPERIMENTAL_PUZZLE_CUT_TYPES: () => PUZZLE_CUT_TYPES,
  EXPERIMENTAL_PUZZLE_BASE_SHAPES: () => PUZZLE_BASE_SHAPES
});
function defaultPlatonicColorSchemes() {
  return {
    4: {
      F: "#44ee00",
      D: "#f4f400",
      L: "#ff0000",
      R: "#2266ff"
    },
    6: {
      U: "#ffffff",
      F: "#44ee00",
      R: "#ff0000",
      D: "#f4f400",
      B: "#2266ff",
      L: "#ff8000"
    },
    8: {
      U: "#ffffff",
      F: "#44ee00",
      R: "#ff0000",
      D: "#f4f400",
      BB: "#2266ff",
      L: "#8800dd",
      BL: "#ff8000",
      BR: "#888888"
    },
    12: {
      U: "#ffffff",
      F: "#008800",
      R: "#ff0000",
      C: "#e8d0a0",
      A: "#3399ff",
      L: "#8800dd",
      E: "#ff66cc",
      BF: "#99ff00",
      BR: "#0000ff",
      BL: "#f4f400",
      I: "#ff8000",
      D: "#888888"
    },
    20: {
      R: "#f4f400",
      C: "#d41f69",
      F: "#008800",
      E: "#5c5c5c",
      L: "#8800dd",
      U: "#ffffff",
      A: "#007a89",
      G: "#ff0000",
      I: "#7d3b11",
      S: "#b9a1ff",
      H: "#3399ff",
      J: "#5ec4b6",
      B: "#44ee00",
      K: "#e8d0a0",
      D: "#aaaaaa",
      M: "#ff66cc",
      O: "#292929",
      P: "#ff8000",
      N: "#980000",
      Q: "#0000ff"
    }
  };
}
function remapKPuzzleDefinition(internalDefinition, notationMapper) {
  const externalDefinition = {
    ...internalDefinition,
    moves: {}
  };
  for (const [internalMoveName, transformationData] of Object.entries(internalDefinition.moves)) {
    let prefix = internalMoveName;
    let suffix = "";
    if (["v", "w"].includes(internalMoveName.at(-1))) {
      prefix = internalMoveName.slice(0, -1);
      suffix = internalMoveName.slice(-1);
    }
    const externalPrefix = notationMapper.notationToExternal(Move.fromString(prefix));
    if (!externalPrefix) {
      continue;
    }
    const externalMoveName = externalPrefix + suffix;
    if (!externalMoveName) {
      throw new Error(`Missing external move name for: ${internalMoveName.toString()}`);
    }
    externalDefinition.moves[externalMoveName.toString()] = transformationData;
  }
  return externalDefinition;
}
function zeros(n) {
  if (!zeroCache[n]) {
    const c = Array(n);
    for (let i = 0;i < n; i++) {
      c[i] = 0;
    }
    zeroCache[n] = c;
  }
  return zeroCache[n];
}
function iota(n) {
  if (!iotaCache[n]) {
    const c = Array(n);
    for (let i = 0;i < n; i++) {
      c[i] = i;
    }
    iotaCache[n] = c;
  }
  return iotaCache[n];
}
function identity(n) {
  return new Perm(iota(n));
}
function factorial(a) {
  let r = BigInt(1);
  while (a > 1) {
    r *= BigInt(a);
    a--;
  }
  return r;
}
function gcd2(a, b) {
  if (a > b) {
    const t = a;
    a = b;
    b = t;
  }
  while (a > 0) {
    const m = b % a;
    b = a;
    a = m;
  }
  return b;
}
function lcm(a, b) {
  return a / gcd2(a, b) * b;
}
function externalName(mapper, moveString) {
  const mv = Move.fromString(moveString);
  const mv2 = mapper.notationToExternal(mv);
  if (mv2 === null || mv === mv2) {
    return moveString;
  }
  return mv2.toString();
}
function showcanon(g, disp) {
  const n = g.moveops.length;
  if (n > 30) {
    throw new Error("Canon info too big for bitmask");
  }
  const orders = [];
  const commutes = [];
  for (let i = 0;i < n; i++) {
    const permA = g.moveops[i];
    orders.push(permA.order());
    let bits = 0;
    for (let j = 0;j < n; j++) {
      if (j === i) {
        continue;
      }
      const permB = g.moveops[j];
      if (permA.mul(permB).equal(permB.mul(permA))) {
        bits |= 1 << j;
      }
    }
    commutes.push(bits);
  }
  let curlev = {};
  curlev[0] = 1;
  for (let d = 0;d < 100; d++) {
    let sum = 0;
    const nextlev = {};
    let uniq = 0;
    for (const sti in curlev) {
      const st = +sti;
      const cnt = curlev[st];
      sum += cnt;
      uniq++;
      for (let mv = 0;mv < orders.length; mv++) {
        if ((st >> mv & 1) === 0 && (st & commutes[mv] & (1 << mv) - 1) === 0) {
          const nst = st & commutes[mv] | 1 << mv;
          if (nextlev[nst] === undefined) {
            nextlev[nst] = 0;
          }
          nextlev[nst] += (orders[mv] - 1) * cnt;
        }
      }
    }
    disp(`${d}: canonseq ${sum} states ${uniq}`);
    curlev = nextlev;
  }
}
function centermassface(face) {
  let s = new Quat(0, 0, 0, 0);
  for (let i = 0;i < face.length; i++) {
    s = s.sum(face[i]);
  }
  return s.smul(1 / face.length);
}
function solvethreeplanes(p1, p2, p3, planes) {
  const p = planes[p1].intersect3(planes[p2], planes[p3]);
  if (!p) {
    return p;
  }
  for (let i = 0;i < planes.length; i++) {
    if (i !== p1 && i !== p2 && i !== p3) {
      const dt = planes[i].b * p.b + planes[i].c * p.c + planes[i].d * p.d;
      if (planes[i].a > 0 && dt > planes[i].a || planes[i].a < 0 && dt < planes[i].a) {
        return false;
      }
    }
  }
  return p;
}
function cube() {
  const s5 = Math.sqrt(0.5);
  return [new Quat(s5, s5, 0, 0), new Quat(s5, 0, s5, 0)];
}
function tetrahedron() {
  return [new Quat(0.5, 0.5, 0.5, 0.5), new Quat(0.5, 0.5, 0.5, -0.5)];
}
function dodecahedron() {
  const d36 = 2 * Math.PI / 10;
  let dx = 0.5 + 0.3 * Math.sqrt(5);
  let dy = 0.5 + 0.1 * Math.sqrt(5);
  const dd = Math.sqrt(dx * dx + dy * dy);
  dx /= dd;
  dy /= dd;
  return [
    new Quat(Math.cos(d36), dx * Math.sin(d36), dy * Math.sin(d36), 0),
    new Quat(0.5, 0.5, 0.5, 0.5)
  ];
}
function icosahedron() {
  let dx = 1 / 6 + Math.sqrt(5) / 6;
  let dy = 2 / 3 + Math.sqrt(5) / 3;
  const dd = Math.sqrt(dx * dx + dy * dy);
  dx /= dd;
  dy /= dd;
  const ang = 2 * Math.PI / 6;
  return [
    new Quat(Math.cos(ang), dx * Math.sin(ang), dy * Math.sin(ang), 0),
    new Quat(Math.cos(ang), -dx * Math.sin(ang), dy * Math.sin(ang), 0)
  ];
}
function octahedron() {
  const s5 = Math.sqrt(0.5);
  return [new Quat(0.5, 0.5, 0.5, 0.5), new Quat(s5, 0, 0, s5)];
}
function closure(g) {
  const q = [new Quat(1, 0, 0, 0)];
  for (let i = 0;i < q.length; i++) {
    for (let j = 0;j < g.length; j++) {
      const ns = g[j].mul(q[i]);
      const negns = ns.smul(-1);
      let wasseen = false;
      for (let k = 0;k < q.length; k++) {
        if (ns.dist(q[k]) < eps2 || negns.dist(q[k]) < eps2) {
          wasseen = true;
          break;
        }
      }
      if (!wasseen) {
        q.push(ns);
      }
    }
  }
  return q;
}
function uniqueplanes(p, g) {
  const planes = [];
  const planerot = [];
  for (let i = 0;i < g.length; i++) {
    const p2 = p.rotateplane(g[i]);
    let wasseen = false;
    for (let j = 0;j < planes.length; j++) {
      if (p2.dist(planes[j]) < eps2) {
        wasseen = true;
        break;
      }
    }
    if (!wasseen) {
      planes.push(p2);
      planerot.push(g[i]);
    }
  }
  return planerot;
}
function getface(planes) {
  const face = [];
  for (let i = 1;i < planes.length; i++) {
    for (let j = i + 1;j < planes.length; j++) {
      const p = solvethreeplanes(0, i, j, planes);
      if (p) {
        let wasseen = false;
        for (let k = 0;k < face.length; k++) {
          if (p.dist(face[k]) < eps2) {
            wasseen = true;
            break;
          }
        }
        if (!wasseen) {
          face.push(p);
        }
      }
    }
  }
  for (;; ) {
    let changed = false;
    for (let i = 0;i < face.length; i++) {
      const j = (i + 1) % face.length;
      if (planes[0].dot(face[i].cross(face[j])) < 0) {
        const t = face[i];
        face[i] = face[j];
        face[j] = t;
        changed = true;
      }
    }
    if (!changed) {
      break;
    }
  }
  return face;
}
function schreierSims(g, disp) {
  const n = g[0].p.length;
  const e = identity(n);
  let sgs = [];
  let sgsi = [];
  let sgslen = [];
  let Tk = [];
  let Tklen = [];
  function resolve(p) {
    for (let i = p.p.length - 1;i >= 0; i--) {
      const j = p.p[i];
      if (j !== i) {
        if (!sgs[i][j]) {
          return false;
        }
        p = p.mul(sgsi[i][j]);
      }
    }
    return true;
  }
  function knutha(k, p, len) {
    Tk[k].push(p);
    Tklen[k].push(len);
    for (let i = 0;i < sgs[k].length; i++) {
      if (sgs[k][i]) {
        knuthb(k, sgs[k][i].mul(p), len + sgslen[k][i]);
      }
    }
  }
  function knuthb(k, p, len) {
    const j = p.p[k];
    if (!sgs[k][j]) {
      sgs[k][j] = p;
      sgsi[k][j] = p.inv();
      sgslen[k][j] = len;
      for (let i = 0;i < Tk[k].length; i++) {
        knuthb(k, p.mul(Tk[k][i]), len + Tklen[k][i]);
      }
      return;
    }
    const p2 = p.mul(sgsi[k][j]);
    if (!resolve(p2)) {
      knutha(k - 1, p2, len + sgslen[k][j]);
    }
  }
  function getsgs() {
    sgs = [];
    sgsi = [];
    Tk = [];
    sgslen = [];
    Tklen = [];
    for (let i = 0;i < n; i++) {
      sgs.push([]);
      sgsi.push([]);
      sgslen.push([]);
      Tk.push([]);
      Tklen.push([]);
      sgs[i][i] = e;
      sgsi[i][i] = e;
      sgslen[i][i] = 0;
    }
    let none = 0;
    let sz = BigInt(1);
    for (let i = 0;i < g.length; i++) {
      knutha(n - 1, g[i], 1);
      sz = BigInt(1);
      let tks = 0;
      let sollen = 0;
      const avgs = [];
      const mults = new FactoredNumber;
      for (let j = 0;j < n; j++) {
        let cnt = 0;
        let lensum = 0;
        for (let k = 0;k < n; k++) {
          if (sgs[j][k]) {
            cnt++;
            lensum += sgslen[j][k];
            if (j !== k) {
              none++;
            }
          }
        }
        tks += Tk[j].length;
        sz *= BigInt(cnt);
        if (cnt > 1) {
          mults.multiply(cnt);
        }
        const avg = lensum / cnt;
        avgs.push(avg);
        sollen += avg;
      }
      disp(`${i}: sz ${sz} T ${tks} sol ${sollen} none ${none} mults ${mults.toString()}`);
    }
    return sz;
  }
  return getsgs();
}
function tstart(s) {
  return s;
}
function tend(_) {}
function expandfaces(rots, faces) {
  const nfaces = [];
  for (const rot of rots) {
    for (const face of faces) {
      nfaces.push(face.rotate(rot));
    }
  }
  return nfaces;
}
function defaultnets() {
  return {
    4: [["F", "D", "L", "R"]],
    6: [
      ["F", "D", "L", "U", "R"],
      ["R", "F", "", "B", ""]
    ],
    8: [
      ["F", "D", "L", "R"],
      ["D", "F", "BR", ""],
      ["BR", "D", "", "BB"],
      ["BB", "BR", "U", "BL"]
    ],
    12: [
      ["U", "F", "", "", "", ""],
      ["F", "U", "R", "C", "A", "L"],
      ["R", "F", "", "", "E", ""],
      ["E", "R", "", "BF", "", ""],
      ["BF", "E", "BR", "BL", "I", "D"]
    ],
    20: [
      ["R", "C", "F", "E"],
      ["F", "R", "L", "U"],
      ["L", "F", "A", ""],
      ["E", "R", "G", "I"],
      ["I", "E", "S", "H"],
      ["S", "I", "J", "B"],
      ["B", "S", "K", "D"],
      ["K", "B", "M", "O"],
      ["O", "K", "P", "N"],
      ["P", "O", "Q", ""]
    ]
  };
}
function defaultOrientations() {
  return {
    4: [
      ["FLR", [0, 1, 0]],
      ["F", [0, 0, 1]]
    ],
    6: [
      ["U", [0, 1, 0]],
      ["F", [0, 0, 1]]
    ],
    8: [
      ["U", [0, 1, 0]],
      ["F", [0, 0, 1]]
    ],
    12: [
      ["U", [0, 1, 0]],
      ["F", [0, 0, 1]]
    ],
    20: [
      ["GUQMJ", [0, 1, 0]],
      ["F", [0, 0, 1]]
    ]
  };
}
function findelement(a, p) {
  for (let i = 0;i < a.length; i++) {
    if (a[i][0].dist(p) < eps3) {
      return i;
    }
  }
  throw Error("Element not found");
}
function getPG3DNamedPuzzles() {
  return PGPuzzles;
}
function getPuzzleDescriptionString(puzzleName) {
  return PGPuzzles[puzzleName];
}
function parsePuzzleDescription(s) {
  const a = s.split(/ /).filter(Boolean);
  if (a.length % 2 === 0) {
    return null;
  }
  const shape = a[0];
  if (shape !== "o" && shape !== "c" && shape !== "i" && shape !== "d" && shape !== "t") {
    return null;
  }
  const cuts = [];
  for (let i = 1;i < a.length; i += 2) {
    if (a[i] !== "f" && a[i] !== "v" && a[i] !== "e") {
      return null;
    }
    cuts.push({
      cutType: a[i],
      distance: parseFloat(a[i + 1])
    });
  }
  return { shape, cuts };
}
function getPuzzleGeometryByDesc(desc, options = {}) {
  const parsed = parsePuzzleDescription(desc);
  if (parsed === null) {
    throw Error("Could not parse the puzzle description");
  }
  const pg = new PuzzleGeometry(parsed, Object.assign({}, { allMoves: true }, options));
  pg.allstickers();
  pg.genperms();
  return pg;
}
function getPuzzleGeometryByName(puzzleName, options) {
  return getPuzzleGeometryByDesc(PGPuzzles[puzzleName], options);
}
function getmovename(geo, bits, slices) {
  let inverted = false;
  if (slices - bits[1] < bits[0]) {
    geo = [geo[2], geo[3], geo[0], geo[1]];
    bits = [slices - bits[1], slices - bits[0]];
    inverted = true;
  }
  let movenameFamily = geo[0];
  let movenamePrefix = "";
  if (bits[0] === 0 && bits[1] === slices) {
    movenameFamily = `${movenameFamily}v`;
  } else if (bits[0] === bits[1]) {
    if (bits[1] > 0) {
      movenamePrefix = String(bits[1] + 1);
    }
  } else if (bits[0] === 0) {
    movenameFamily = movenameFamily.toLowerCase();
    if (bits[1] > 1) {
      movenamePrefix = String(bits[1] + 1);
    }
  } else {
    throw Error(`We only support slice and outer block moves right now. ${bits}`);
  }
  return [movenamePrefix + movenameFamily, inverted];
}
function splitByFaceNames(s, facenames) {
  const r = [];
  let at = 0;
  while (at < s.length) {
    if (at > 0 && at < s.length && s[at] === "_") {
      at++;
    }
    let currentMatch = "";
    for (const facename of facenames) {
      if (s.substr(at).startsWith(facename[1]) && facename[1].length > currentMatch.length) {
        currentMatch = facename[1];
      }
    }
    if (currentMatch !== "") {
      r.push(currentMatch);
      at += currentMatch.length;
    } else {
      throw Error(`Could not split ${s} into face names.`);
    }
  }
  return r;
}
function toCoords(q, maxdist) {
  return [q.b / maxdist, -q.c / maxdist, q.d / maxdist];
}
function toFaceCoords(q, maxdist) {
  const r = [];
  const n = q.length;
  for (let i = 0;i < n; i++) {
    const pt = toCoords(q.get(n - i - 1), maxdist);
    r[3 * i] = pt[0];
    r[3 * i + 1] = pt[1];
    r[3 * i + 2] = pt[2];
  }
  return r;
}
function parseOptions(argv) {
  let argp = 0;
  const options = {};
  while (argp < argv.length && argv[argp][0] === "-") {
    const option = argv[argp++];
    if (option === "--rotations") {
      options.addRotations = true;
    } else if (option === "--allmoves") {
      options.allMoves = true;
    } else if (option === "--outerblockmoves") {
      options.outerBlockMoves = true;
    } else if (option === "--vertexmoves") {
      options.vertexMoves = true;
    } else if (option === "--nocorners") {
      options.includeCornerOrbits = false;
    } else if (option === "--noedges") {
      options.includeEdgeOrbits = false;
    } else if (option === "--noorientation") {
      options.fixedOrientation = true;
    } else if (option === "--nocenters") {
      options.includeCenterOrbits = false;
    } else if (option === "--omit") {
      options.excludeOrbits = argv[argp].split(",");
      argp++;
    } else if (option === "--moves") {
      options.moveList = argv[argp].split(",");
      argp++;
    } else if (option === "--optimize") {
      options.optimizeOrbits = true;
    } else if (option === "--scramble") {
      options.scrambleAmount = 100;
    } else if (option === "--fixcorner") {
      options.fixedPieceType = "v";
    } else if (option === "--fixedge") {
      options.fixedPieceType = "e";
    } else if (option === "--fixcenter") {
      options.fixedPieceType = "f";
    } else if (option === "--orientcenters") {
      options.orientCenters = true;
    } else if (option === "--puzzleorientation") {
      options.puzzleOrientation = JSON.parse(argv[argp]);
      argp++;
    } else {
      throw new Error(`Bad option: ${option}`);
    }
  }
  const puzzleDescription = parsePuzzleDescription(argv.slice(argp).join(" "));
  return { puzzleDescription, options };
}
var FaceNameSwizzler = class {
  constructor(facenames, gripnames_arg) {
    this.facenames = facenames;
    if (gripnames_arg) {
      this.gripnames = gripnames_arg;
    }
    for (let i = 0;this.prefixFree && i < facenames.length; i++) {
      for (let j = 0;this.prefixFree && j < facenames.length; j++) {
        if (i !== j && facenames[i].startsWith(facenames[j])) {
          this.prefixFree = false;
        }
      }
    }
  }
  prefixFree = true;
  gripnames = [];
  setGripNames(names) {
    this.gripnames = names;
  }
  splitByFaceNames(s) {
    const r = [];
    let at = 0;
    while (at < s.length) {
      if (at > 0 && at < s.length && s[at] === "_") {
        at++;
      }
      let currentMatch = -1;
      for (let i = 0;i < this.facenames.length; i++) {
        if (s.substr(at).startsWith(this.facenames[i]) && (currentMatch < 0 || this.facenames[i].length > this.facenames[currentMatch].length)) {
          currentMatch = i;
        }
      }
      if (currentMatch >= 0) {
        r.push(currentMatch);
        at += this.facenames[currentMatch].length;
      } else {
        throw new Error(`Could not split ${s} into face names.`);
      }
    }
    return r;
  }
  joinByFaceIndices(list) {
    let sep = "";
    const r = [];
    for (let i = 0;i < list.length; i++) {
      r.push(sep);
      r.push(this.facenames[list[i]]);
      if (!this.prefixFree) {
        sep = "_";
      }
    }
    return r.join("");
  }
  spinmatch(userinput, longname) {
    if (userinput === longname) {
      return true;
    }
    try {
      const e1 = this.splitByFaceNames(userinput);
      const e2 = this.splitByFaceNames(longname);
      if (e1.length !== e2.length && e1.length < 3) {
        return false;
      }
      for (let i = 0;i < e1.length; i++) {
        for (let j = 0;j < i; j++) {
          if (e1[i] === e1[j]) {
            return false;
          }
        }
        let found = false;
        for (let j = 0;j < e2.length; j++) {
          if (e1[i] === e2[j]) {
            found = true;
            break;
          }
        }
        if (!found) {
          return false;
        }
      }
      return true;
    } catch {
      return false;
    }
  }
  spinmatchv(userinput, longname) {
    if (userinput.endsWith("v") && longname.endsWith("v")) {
      return this.spinmatch(userinput.slice(0, userinput.length - 1), longname.slice(0, longname.length - 1));
    } else {
      return this.spinmatch(userinput, longname);
    }
  }
  unswizzle(s) {
    if ((s.endsWith("v") || s.endsWith("w")) && s[0] <= "Z") {
      s = s.slice(0, s.length - 1);
    }
    const upperCaseGrip = s.toUpperCase();
    for (let i = 0;i < this.gripnames.length; i++) {
      const g = this.gripnames[i];
      if (this.spinmatch(upperCaseGrip, g)) {
        return g;
      }
    }
    return s;
  }
}, FaceRenamingMapper = class {
  constructor(internalNames, externalNames) {
    this.internalNames = internalNames;
    this.externalNames = externalNames;
  }
  convertString(grip, a, b) {
    let suffix = "";
    if ((grip.endsWith("v") || grip.endsWith("v")) && grip <= "_") {
      suffix = grip.slice(grip.length - 1);
      grip = grip.slice(0, grip.length - 1);
    }
    const upper = grip.toUpperCase();
    let isLowerCase = false;
    if (grip !== upper) {
      isLowerCase = true;
      grip = upper;
    }
    grip = b.joinByFaceIndices(a.splitByFaceNames(grip));
    if (isLowerCase) {
      grip = grip.toLowerCase();
    }
    return grip + suffix;
  }
  convert(move, a, b) {
    const grip = move.family;
    const ngrip = this.convertString(grip, a, b);
    if (grip === ngrip) {
      return move;
    } else {
      return new Move(new QuantumMove(ngrip, move.innerLayer, move.outerLayer), move.amount);
    }
  }
  notationToInternal(move) {
    const r = this.convert(move, this.externalNames, this.internalNames);
    return r;
  }
  notationToExternal(move) {
    return this.convert(move, this.internalNames, this.externalNames);
  }
}, FTONotationMapper = class {
  constructor(child, sw) {
    this.child = child;
    this.sw = sw;
  }
  notationToInternal(move) {
    if (move.family === "T" && move.innerLayer === undefined && move.outerLayer === undefined) {
      return new Move(new QuantumMove("FLRv", move.innerLayer, move.outerLayer), move.amount);
    } else {
      const r = this.child.notationToInternal(move);
      return r;
    }
  }
  notationToExternal(move) {
    let fam = move.family;
    if (fam.length > 0 && fam[fam.length - 1] === "v") {
      fam = fam.substring(0, fam.length - 1);
    }
    if (this.sw.spinmatch(fam, "FLUR")) {
      return new Move(new QuantumMove("T", move.innerLayer, move.outerLayer), move.amount);
    }
    return this.child.notationToExternal(move);
  }
}, MegaminxScramblingNotationMapper = class {
  constructor(child) {
    this.child = child;
  }
  notationToInternal(move) {
    if (move.innerLayer === undefined && move.outerLayer === undefined) {
      if (Math.abs(move.amount) === 1) {
        if (move.family === "R++") {
          return new Move(new QuantumMove("L", 3, 2), -2 * move.amount);
        } else if (move.family === "R--") {
          return new Move(new QuantumMove("L", 3, 2), 2 * move.amount);
        } else if (move.family === "D++") {
          return new Move(new QuantumMove("U", 3, 2), -2 * move.amount);
        } else if (move.family === "D--") {
          return new Move(new QuantumMove("U", 3, 2), 2 * move.amount);
        }
        if (move.family === "R_PLUSPLUS_") {
          return new Move(new QuantumMove("L", 3, 2), -2 * move.amount);
        } else if (move.family === "D_PLUSPLUS_") {
          return new Move(new QuantumMove("U", 3, 2), -2 * move.amount);
        }
      }
      if (move.family === "y") {
        return new Move("Uv", move.amount);
      }
      if (move.family === "x" && Math.abs(move.amount) === 2) {
        return new Move("ERv", move.amount / 2);
      }
    }
    return this.child.notationToInternal(move);
  }
  notationToExternal(move) {
    if (move.family === "ERv" && Math.abs(move.amount) === 1) {
      return new Move(new QuantumMove("x", move.innerLayer, move.outerLayer), move.amount * 2);
    }
    if (move.family === "ILv" && Math.abs(move.amount) === 1) {
      return new Move(new QuantumMove("x", move.innerLayer, move.outerLayer), -move.amount * 2);
    }
    if (move.family === "Uv") {
      return new Move(new QuantumMove("y", move.innerLayer, move.outerLayer), move.amount);
    }
    if (move.family === "Dv") {
      return new Move("y", -move.amount);
    }
    return this.child.notationToExternal(move);
  }
}, NullMapper = class {
  notationToInternal(move) {
    return move;
  }
  notationToExternal(move) {
    return move;
  }
}, NxNxNCubeMapper = class {
  constructor(slices) {
    this.slices = slices;
  }
  notationToInternal(move) {
    const grip = move.family;
    if (!(move.innerLayer || move.outerLayer)) {
      if (grip === "x") {
        move = new Move("Rv", move.amount);
      } else if (grip === "y") {
        move = new Move("Uv", move.amount);
      } else if (grip === "z") {
        move = new Move("Fv", move.amount);
      }
      if ((this.slices & 1) === 1) {
        if (grip === "E") {
          move = new Move(new QuantumMove("D", (this.slices + 1) / 2), move.amount);
        } else if (grip === "M") {
          move = new Move(new QuantumMove("L", (this.slices + 1) / 2), move.amount);
        } else if (grip === "S") {
          move = new Move(new QuantumMove("F", (this.slices + 1) / 2), move.amount);
        }
      }
      if (this.slices > 2) {
        if (grip === "e") {
          move = new Move(new QuantumMove("D", this.slices - 1, 2), move.amount);
        } else if (grip === "m") {
          move = new Move(new QuantumMove("L", this.slices - 1, 2), move.amount);
        } else if (grip === "s") {
          move = new Move(new QuantumMove("F", this.slices - 1, 2), move.amount);
        }
      }
    }
    return move;
  }
  notationToExternal(move) {
    const grip = move.family;
    if (!(move.innerLayer || move.outerLayer)) {
      if (grip === "Rv") {
        return new Move("x", move.amount);
      } else if (grip === "Uv") {
        return new Move("y", move.amount);
      } else if (grip === "Fv") {
        return new Move("z", move.amount);
      } else if (grip === "Lv") {
        return new Move("x", -move.amount);
      } else if (grip === "Dv") {
        return new Move("y", -move.amount);
      } else if (grip === "Bv") {
        return new Move("z", -move.amount);
      }
    }
    return move;
  }
}, pyraminxFamilyMap, tetraminxFamilyMap, pyraminxFamilyMapWCA, pyraminxExternalQuantumY, pyraminxInternalQuantumY, PyraminxNotationMapper = class {
  constructor(child) {
    this.child = child;
  }
  wcaHack = false;
  map = pyraminxFamilyMap;
  notationToInternal(move) {
    if (this.wcaHack && move.innerLayer === 2 && move.outerLayer === null) {
      const newFamilyWCA = pyraminxFamilyMapWCA[move.family];
      if (newFamilyWCA) {
        return new Move(new QuantumMove(newFamilyWCA, move.innerLayer, move.outerLayer), move.amount);
      }
    }
    const newFamily = this.map[move.family];
    if (newFamily) {
      return new Move(new QuantumMove(newFamily, move.innerLayer, move.outerLayer), move.amount);
    } else if (pyraminxExternalQuantumY.isIdentical(move.quantum)) {
      return new Move(pyraminxInternalQuantumY, -move.amount);
    } else {
      return null;
    }
  }
  notationToExternal(move) {
    if (this.wcaHack && move.innerLayer === 2 && move.outerLayer === null) {
      for (const [external, internal] of Object.entries(pyraminxFamilyMapWCA)) {
        if (this.child.spinmatch(move.family, internal)) {
          return new Move(new QuantumMove(external, move.innerLayer, move.outerLayer), move.amount);
        }
      }
    }
    for (const [external, internal] of Object.entries(this.map)) {
      if (this.child.spinmatch(move.family, internal)) {
        return new Move(new QuantumMove(external, move.innerLayer, move.outerLayer), move.amount);
      }
    }
    if (pyraminxInternalQuantumY.isIdentical(move.quantum)) {
      return new Move(pyraminxExternalQuantumY, -move.amount);
    } else {
      return null;
    }
  }
}, TetraminxNotationMapper, skewbFamilyMap, skewbExternalQuantumX, skewbInternalQuantumX, skewbInternalQuantumXPrime, skewbExternalQuantumY, skewbInternalQuantumY, skewbInternalQuantumYPrime, skewbExternalQuantumZ, skewbInternalQuantumZ, skewbInternalQuantumZPrime, SkewbNotationMapper = class {
  constructor(child) {
    this.child = child;
  }
  notationToInternal(move) {
    if (move.innerLayer || move.outerLayer) {
      return null;
    }
    const newFamily = skewbFamilyMap[move.family];
    if (newFamily) {
      return new Move(new QuantumMove(newFamily, move.outerLayer, move.innerLayer), move.amount);
    }
    if (skewbExternalQuantumX.isIdentical(move.quantum)) {
      return new Move(skewbInternalQuantumX, move.amount);
    }
    if (skewbExternalQuantumY.isIdentical(move.quantum)) {
      return new Move(skewbInternalQuantumY, move.amount);
    }
    if (skewbExternalQuantumZ.isIdentical(move.quantum)) {
      return new Move(skewbInternalQuantumZ, move.amount);
    }
    return null;
  }
  notationToExternal(move) {
    for (const [external, internal] of Object.entries(skewbFamilyMap)) {
      if (this.child.spinmatchv(move.family, internal)) {
        return new Move(new QuantumMove(external, move.innerLayer, move.outerLayer), move.amount);
      }
    }
    if (skewbInternalQuantumX.isIdentical(move.quantum)) {
      return new Move(skewbExternalQuantumX, move.amount);
    }
    if (skewbInternalQuantumXPrime.isIdentical(move.quantum)) {
      return new Move(skewbExternalQuantumX, -move.amount);
    }
    if (skewbInternalQuantumY.isIdentical(move.quantum)) {
      return new Move(skewbExternalQuantumY, move.amount);
    }
    if (skewbInternalQuantumYPrime.isIdentical(move.quantum)) {
      return new Move(skewbExternalQuantumY, -move.amount);
    }
    if (skewbInternalQuantumZ.isIdentical(move.quantum)) {
      return new Move(skewbExternalQuantumZ, move.amount);
    }
    if (skewbInternalQuantumZPrime.isIdentical(move.quantum)) {
      return new Move(skewbExternalQuantumZ, -move.amount);
    }
    return null;
  }
}, zeroCache, iotaCache, Perm = class _Perm {
  n;
  p;
  constructor(a) {
    this.n = a.length;
    this.p = a;
  }
  toString() {
    return `Perm[${this.p.join(" ")}]`;
  }
  mul(p2) {
    const c = Array(this.n);
    for (let i = 0;i < this.n; i++) {
      c[i] = p2.p[this.p[i]];
    }
    return new _Perm(c);
  }
  rmul(p2) {
    const c = Array(this.n);
    for (let i = 0;i < this.n; i++) {
      c[i] = this.p[p2.p[i]];
    }
    return new _Perm(c);
  }
  inv() {
    const c = Array(this.n);
    for (let i = 0;i < this.n; i++) {
      c[this.p[i]] = i;
    }
    return new _Perm(c);
  }
  compareTo(p2) {
    for (let i = 0;i < this.n; i++) {
      if (this.p[i] !== p2.p[i]) {
        return this.p[i] - p2.p[i];
      }
    }
    return 0;
  }
  toGap() {
    const cyc = [];
    const seen = new Array(this.n);
    for (let i = 0;i < this.p.length; i++) {
      if (seen[i] || this.p[i] === i) {
        continue;
      }
      const incyc = [];
      for (let j = this.p[i];!seen[j]; j = this.p[j]) {
        incyc.push(1 + j);
        seen[j] = true;
      }
      cyc.push(`(${incyc.reverse().join(",")})`);
    }
    return cyc.join("");
  }
  toMathematica() {
    const cyc = [];
    const seen = new Array(this.n);
    for (let i = 0;i < this.p.length; i++) {
      if (seen[i] || this.p[i] === i) {
        continue;
      }
      const incyc = [];
      for (let j = this.p[i];!seen[j]; j = this.p[j]) {
        incyc.push(1 + j);
        seen[j] = true;
      }
      cyc.push(`{${incyc.reverse().join(",")}}`);
    }
    return `Cycles[{${cyc.join(",")}}]`;
  }
  order() {
    let r = 1;
    const seen = new Array(this.n);
    for (let i = 0;i < this.p.length; i++) {
      if (seen[i] || this.p[i] === i) {
        continue;
      }
      let cs = 0;
      for (let j = i;!seen[j]; j = this.p[j]) {
        cs++;
        seen[j] = true;
      }
      r = lcm(r, cs);
    }
    return r;
  }
}, PGOrbitDef = class {
  constructor(size, mod) {
    this.size = size;
    this.mod = mod;
  }
  reassemblySize() {
    return factorial(this.size) * BigInt(this.mod) ** BigInt(this.size);
  }
}, lastGlobalDefinitionCounter = 0, PGOrbitsDef = class _PGOrbitsDef {
  constructor(orbitnames, orbitdefs, solved, movenames, moveops, isRotation, forcenames) {
    this.orbitnames = orbitnames;
    this.orbitdefs = orbitdefs;
    this.solved = solved;
    this.movenames = movenames;
    this.moveops = moveops;
    this.isRotation = isRotation;
    this.forcenames = forcenames;
  }
  toKTransformationData(t) {
    const ktransformationData = {};
    for (let i = 0;i < this.orbitnames.length; i++) {
      ktransformationData[this.orbitnames[i]] = t.orbits[i].toKTransformationOrbitData();
    }
    return ktransformationData;
  }
  toKPatternData(t) {
    const kpatternData = {};
    for (let i = 0;i < this.orbitnames.length; i++) {
      kpatternData[this.orbitnames[i]] = t.orbits[i].toKPatternOrbitData();
    }
    return kpatternData;
  }
  static transformToKTransformationData(orbitnames, t) {
    const mp = {};
    for (let j = 0;j < orbitnames.length; j++) {
      mp[orbitnames[j]] = t.orbits[j].toKTransformationOrbitData();
    }
    return mp;
  }
  describeSet(s, r, mapper) {
    const n = this.orbitdefs[s].size;
    const m = new Array(n);
    for (let i = 0;i < n; i++) {
      m[i] = [];
    }
    for (let i = 0;i < this.movenames.length; i++) {
      if (this.isRotation[i]) {
        continue;
      }
      let mvname = this.movenames[i];
      if (!this.forcenames[i]) {
        mvname = externalName(mapper, mvname);
        if (mvname[mvname.length - 1] === "'") {
          mvname = mvname.substring(0, mvname.length - 1);
        }
      }
      const pd = this.moveops[i].orbits[s];
      for (let j = 0;j < n; j++) {
        if (pd.perm[j] !== j || pd.ori[j] !== 0) {
          m[j].push(mvname);
        }
      }
    }
    for (let j = 0;j < n; j++) {
      r.push(`# ${j + 1} ${m[j].join(" ")}`);
    }
  }
  toKsolve(name, mapper = new NullMapper) {
    const result = [];
    result.push(`Name ${name}`);
    result.push("");
    for (let i = 0;i < this.orbitnames.length; i++) {
      result.push(`Set ${this.orbitnames[i]} ${this.orbitdefs[i].size} ${this.orbitdefs[i].mod}`);
      this.describeSet(i, result, mapper);
    }
    result.push("");
    result.push("Solved");
    for (let i = 0;i < this.orbitnames.length; i++) {
      this.solved.orbits[i].appendDefinition(result, this.orbitnames[i], false, false);
    }
    result.push("End");
    for (let i = 0;i < this.movenames.length; i++) {
      result.push("");
      let name2 = this.movenames[i];
      if (!this.forcenames[i]) {
        name2 = externalName(mapper, this.movenames[i]);
      }
      let doinv = false;
      if (name2[name2.length - 1] === "'") {
        doinv = true;
        name2 = name2.substring(0, name2.length - 1);
      }
      result.push(`Move ${name2}`);
      for (let j = 0;j < this.orbitnames.length; j++) {
        if (doinv) {
          this.moveops[i].orbits[j].inv().appendDefinition(result, this.orbitnames[j], true);
        } else {
          this.moveops[i].orbits[j].appendDefinition(result, this.orbitnames[j], true);
        }
      }
      result.push("End");
    }
    return result;
  }
  toKPuzzleDefinition(includemoves) {
    const orbits = [];
    const defaultPatternData = {};
    for (let i = 0;i < this.orbitnames.length; i++) {
      orbits.push({
        orbitName: this.orbitnames[i],
        numPieces: this.orbitdefs[i].size,
        numOrientations: this.orbitdefs[i].mod
      });
      const defaultPatternFrom = this.solved.orbits[i].toKTransformationOrbitData();
      defaultPatternData[this.orbitnames[i]] = {
        pieces: defaultPatternFrom.permutation,
        orientation: defaultPatternFrom.orientationDelta
      };
    }
    const moves = {};
    if (includemoves) {
      for (let i = 0;i < this.movenames.length; i++) {
        moves[this.movenames[i]] = this.toKTransformationData(this.moveops[i]);
      }
    }
    return {
      name: `PG3D #${++lastGlobalDefinitionCounter}`,
      orbits,
      defaultPattern: defaultPatternData,
      moves
    };
  }
  optimize() {
    const neworbitnames = [];
    const neworbitdefs = [];
    const newsolved = [];
    const newmoveops = [];
    for (let j = 0;j < this.moveops.length; j++) {
      newmoveops.push([]);
    }
    for (let i = 0;i < this.orbitdefs.length; i++) {
      const om = this.orbitdefs[i].mod;
      const n = this.orbitdefs[i].size;
      const du = new DisjointUnion(n);
      const changed = new Array(this.orbitdefs[i].size);
      for (let k = 0;k < n; k++) {
        changed[k] = false;
      }
      for (let j = 0;j < this.moveops.length; j++) {
        for (let k = 0;k < n; k++) {
          if (this.moveops[j].orbits[i].perm[k] !== k || this.moveops[j].orbits[i].ori[k] !== 0) {
            if (!this.isRotation[j]) {
              changed[k] = true;
            }
            du.union(k, this.moveops[j].orbits[i].perm[k]);
          }
        }
      }
      let keepori = true;
      if (om > 1) {
        keepori = false;
        const duo = new DisjointUnion(this.orbitdefs[i].size * om);
        for (let j = 0;j < this.moveops.length; j++) {
          for (let k = 0;k < n; k++) {
            if (this.moveops[j].orbits[i].perm[k] !== k || this.moveops[j].orbits[i].ori[k] !== 0) {
              for (let o = 0;o < om; o++) {
                duo.union(k * om + o, this.moveops[j].orbits[i].perm[k] * om + (o + this.moveops[j].orbits[i].ori[k]) % om);
              }
            }
          }
        }
        for (let j = 0;!keepori && j < n; j++) {
          for (let o = 1;o < om; o++) {
            if (duo.find(j * om) === duo.find(j * om + o)) {
              keepori = true;
            }
          }
        }
        for (let j = 0;!keepori && j < n; j++) {
          for (let k = 0;k < j; k++) {
            if (this.solved.orbits[i].perm[j] === this.solved.orbits[i].perm[k]) {
              keepori = true;
            }
          }
        }
      }
      let nontriv = -1;
      let multiple = false;
      for (let j = 0;j < this.orbitdefs[i].size; j++) {
        if (changed[j]) {
          const h = du.find(j);
          if (nontriv < 0) {
            nontriv = h;
          } else if (nontriv !== h) {
            multiple = true;
          }
        }
      }
      for (let j = 0;j < this.orbitdefs[i].size; j++) {
        if (!changed[j]) {
          continue;
        }
        const h = du.find(j);
        if (h !== j) {
          continue;
        }
        const no = [];
        const on = [];
        let nv = 0;
        for (let k = 0;k < this.orbitdefs[i].size; k++) {
          if (du.find(k) === j) {
            no[nv] = k;
            on[k] = nv;
            nv++;
          }
        }
        if (multiple) {
          neworbitnames.push(`${this.orbitnames[i]}_p${j}`);
        } else {
          neworbitnames.push(this.orbitnames[i]);
        }
        if (keepori) {
          neworbitdefs.push(new PGOrbitDef(nv, this.orbitdefs[i].mod));
          newsolved.push(this.solved.orbits[i].remapVS(no, nv));
          for (let k = 0;k < this.moveops.length; k++) {
            newmoveops[k].push(this.moveops[k].orbits[i].remap(no, on, nv));
          }
        } else {
          neworbitdefs.push(new PGOrbitDef(nv, 1));
          newsolved.push(this.solved.orbits[i].remapVS(no, nv).killOri());
          for (let k = 0;k < this.moveops.length; k++) {
            newmoveops[k].push(this.moveops[k].orbits[i].remap(no, on, nv).killOri());
          }
        }
      }
    }
    return new _PGOrbitsDef(neworbitnames, neworbitdefs, new VisibleState(newsolved), this.movenames, newmoveops.map((_) => new PGTransform(_)), this.isRotation, this.forcenames);
  }
  scramble(n) {
    this.solved = this.solved.mul(this.getScrambleTransformation(n));
  }
  getScrambleTransformation(n) {
    if (n < 100) {
      n = 100;
    }
    const pool = [];
    for (let i = 0;i < this.moveops.length; i++) {
      pool[i] = this.moveops[i];
    }
    for (let i = 0;i < pool.length; i++) {
      const j = Math.floor(Math.random() * pool.length);
      const t = pool[i];
      pool[i] = pool[j];
      pool[j] = t;
    }
    if (n < pool.length) {
      n = pool.length;
    }
    for (let i = 0;i < n; i++) {
      const ri = Math.floor(Math.random() * pool.length);
      const rj = Math.floor(Math.random() * pool.length);
      const rm = Math.floor(Math.random() * this.moveops.length);
      pool[ri] = pool[ri].mul(pool[rj]).mul(this.moveops[rm]);
      if (Math.random() < 0.1) {
        pool[ri] = pool[ri].mul(this.moveops[rm]);
      }
    }
    let s = pool[0];
    for (let i = 1;i < pool.length; i++) {
      s = s.mul(pool[i]);
    }
    return s;
  }
  reassemblySize() {
    let n = BigInt(1);
    for (let i = 0;i < this.orbitdefs.length; i++) {
      n *= this.orbitdefs[i].reassemblySize();
    }
    return n;
  }
}, PGOrbit, PGTransformBase = class {
  constructor(orbits) {
    this.orbits = orbits;
  }
  internalMul(b) {
    const newOrbits = [];
    for (let i = 0;i < this.orbits.length; i++) {
      newOrbits.push(this.orbits[i].mul(b.orbits[i]));
    }
    return newOrbits;
  }
  internalInv() {
    const newOrbits = [];
    for (const orbit of this.orbits) {
      newOrbits.push(orbit.inv());
    }
    return newOrbits;
  }
  equal(b) {
    for (let i = 0;i < this.orbits.length; i++) {
      if (!this.orbits[i].equal(b.orbits[i])) {
        return false;
      }
    }
    return true;
  }
  killOri() {
    for (const orbit of this.orbits) {
      orbit.killOri();
    }
    return this;
  }
  toPerm() {
    const perms = [];
    let n = 0;
    for (const orbit of this.orbits) {
      const p = orbit.toPerm();
      perms.push(p);
      n += p.n;
    }
    const newPerm = new Array(n);
    n = 0;
    for (const p of perms) {
      for (let j = 0;j < p.n; j++) {
        newPerm[n + j] = n + p.p[j];
      }
      n += p.n;
    }
    return new Perm(newPerm);
  }
  identicalPieces() {
    const r = [];
    let n = 0;
    for (const orbit of this.orbits) {
      const o = orbit.orimod;
      const s = orbit.identicalPieces();
      for (let j = 0;j < s.length; j++) {
        r.push(s[j].map((_) => _ * o + n));
      }
      n += o * orbit.perm.length;
    }
    return r;
  }
  order() {
    let r = 1;
    for (const orbit of this.orbits) {
      r = lcm(r, orbit.order());
    }
    return r;
  }
}, PGTransform, VisibleState, DisjointUnion = class {
  constructor(n) {
    this.n = n;
    this.heads = new Array(n);
    for (let i = 0;i < n; i++) {
      this.heads[i] = i;
    }
  }
  heads;
  find(v) {
    let h = this.heads[v];
    if (this.heads[h] === h) {
      return h;
    }
    h = this.find(this.heads[h]);
    this.heads[v] = h;
    return h;
  }
  union(a, b) {
    const ah = this.find(a);
    const bh = this.find(b);
    if (ah < bh) {
      this.heads[bh] = ah;
    } else if (ah > bh) {
      this.heads[ah] = bh;
    }
  }
}, PGPuzzles, eps = 0.000000001, Quat = class _Quat {
  constructor(a, b, c, d) {
    this.a = a;
    this.b = b;
    this.c = c;
    this.d = d;
  }
  mul(q) {
    return new _Quat(this.a * q.a - this.b * q.b - this.c * q.c - this.d * q.d, this.a * q.b + this.b * q.a + this.c * q.d - this.d * q.c, this.a * q.c - this.b * q.d + this.c * q.a + this.d * q.b, this.a * q.d + this.b * q.c - this.c * q.b + this.d * q.a);
  }
  toString() {
    return `Q[${this.a},${this.b},${this.c},${this.d}]`;
  }
  dist(q) {
    return Math.hypot(this.a - q.a, this.b - q.b, this.c - q.c, this.d - q.d);
  }
  len() {
    return Math.hypot(this.a, this.b, this.c, this.d);
  }
  cross(q) {
    return new _Quat(0, this.c * q.d - this.d * q.c, this.d * q.b - this.b * q.d, this.b * q.c - this.c * q.b);
  }
  dot(q) {
    return this.b * q.b + this.c * q.c + this.d * q.d;
  }
  normalize() {
    const d = Math.sqrt(this.dot(this));
    return new _Quat(this.a / d, this.b / d, this.c / d, this.d / d);
  }
  makenormal() {
    return new _Quat(0, this.b, this.c, this.d).normalize();
  }
  normalizeplane() {
    const d = Math.hypot(this.b, this.c, this.d);
    return new _Quat(this.a / d, this.b / d, this.c / d, this.d / d);
  }
  smul(m) {
    return new _Quat(this.a * m, this.b * m, this.c * m, this.d * m);
  }
  sum(q) {
    return new _Quat(this.a + q.a, this.b + q.b, this.c + q.c, this.d + q.d);
  }
  sub(q) {
    return new _Quat(this.a - q.a, this.b - q.b, this.c - q.c, this.d - q.d);
  }
  angle() {
    return 2 * Math.acos(this.a);
  }
  invrot() {
    return new _Quat(this.a, -this.b, -this.c, -this.d);
  }
  det3x3(a00, a01, a02, a10, a11, a12, a20, a21, a22) {
    return a00 * (a11 * a22 - a12 * a21) + a01 * (a12 * a20 - a10 * a22) + a02 * (a10 * a21 - a11 * a20);
  }
  rotateplane(q) {
    const t = q.mul(new _Quat(0, this.b, this.c, this.d)).mul(q.invrot());
    t.a = this.a;
    return t;
  }
  orthogonal() {
    const ab = Math.abs(this.b);
    const ac = Math.abs(this.c);
    const ad = Math.abs(this.d);
    if (ab < ac && ab < ad) {
      return this.cross(new _Quat(0, 1, 0, 0)).normalize();
    } else if (ac < ab && ac < ad) {
      return this.cross(new _Quat(0, 0, 1, 0)).normalize();
    } else {
      return this.cross(new _Quat(0, 0, 0, 1)).normalize();
    }
  }
  pointrotation(b) {
    const a = this.normalize();
    b = b.normalize();
    if (a.sub(b).len() < eps) {
      return new _Quat(1, 0, 0, 0);
    }
    let h = a.sum(b);
    if (h.len() < eps) {
      h = h.orthogonal();
    } else {
      h = h.normalize();
    }
    const r = a.cross(h);
    r.a = a.dot(h);
    return r;
  }
  unproject(b) {
    return this.sum(b.smul(-this.dot(b) / (this.len() * b.len())));
  }
  rotatepoint(q) {
    return q.mul(this).mul(q.invrot());
  }
  rotateface(face) {
    return face.map((_) => _.rotatepoint(this));
  }
  intersect3(p2, p3) {
    const det = this.det3x3(this.b, this.c, this.d, p2.b, p2.c, p2.d, p3.b, p3.c, p3.d);
    if (Math.abs(det) < eps) {
      return false;
    }
    return new _Quat(0, this.det3x3(this.a, this.c, this.d, p2.a, p2.c, p2.d, p3.a, p3.c, p3.d) / det, this.det3x3(this.b, this.a, this.d, p2.b, p2.a, p2.d, p3.b, p3.a, p3.d) / det, this.det3x3(this.b, this.c, this.a, p2.b, p2.c, p2.a, p3.b, p3.c, p3.a) / det);
  }
  side(x) {
    if (x > eps) {
      return 1;
    }
    if (x < -eps) {
      return -1;
    }
    return 0;
  }
  cutface(face) {
    const d = this.a;
    let seen = 0;
    let r = null;
    for (let i = 0;i < face.length; i++) {
      seen |= 1 << this.side(face[i].dot(this) - d) + 1;
    }
    if ((seen & 5) === 5) {
      r = [];
      const inout = face.map((_) => this.side(_.dot(this) - d));
      for (let s = -1;s <= 1; s += 2) {
        const nface = [];
        for (let k = 0;k < face.length; k++) {
          if (inout[k] === s || inout[k] === 0) {
            nface.push(face[k]);
          }
          const kk = (k + 1) % face.length;
          if (inout[k] + inout[kk] === 0 && inout[k] !== 0) {
            const vk = face[k].dot(this) - d;
            const vkk = face[kk].dot(this) - d;
            const r2 = vk / (vk - vkk);
            const pt = face[k].smul(1 - r2).sum(face[kk].smul(r2));
            nface.push(pt);
          }
        }
        r.push(nface);
      }
    }
    return r;
  }
  cutfaces(faces) {
    const nfaces = [];
    for (let j = 0;j < faces.length; j++) {
      const face = faces[j];
      const t = this.cutface(face);
      if (t) {
        nfaces.push(t[0]);
        nfaces.push(t[1]);
      } else {
        nfaces.push(face);
      }
    }
    return nfaces;
  }
  faceside(face) {
    const d = this.a;
    for (let i = 0;i < face.length; i++) {
      const s = this.side(face[i].dot(this) - d);
      if (s !== 0) {
        return s;
      }
    }
    throw new Error("Could not determine side of plane in faceside");
  }
  sameplane(p) {
    const a = this.normalize();
    const b = p.normalize();
    return a.dist(b) < eps || a.dist(b.smul(-1)) < eps;
  }
  makecut(r) {
    return new _Quat(r, this.b, this.c, this.d);
  }
}, eps2 = 0.000000001, FactoredNumber = class {
  mult;
  constructor() {
    this.mult = [];
  }
  multiply(n) {
    for (let f = 2;f * f <= n; f++) {
      while (n % f === 0) {
        if (this.mult[f] !== undefined) {
          this.mult[f]++;
        } else {
          this.mult[f] = 1;
        }
        n /= f;
      }
    }
    if (n > 1) {
      if (this.mult[n] !== undefined) {
        this.mult[n]++;
      } else {
        this.mult[n] = 1;
      }
    }
  }
  toString() {
    let r = "";
    for (let i = 0;i < this.mult.length; i++) {
      if (this.mult[i] !== undefined) {
        if (r !== "") {
          r += "*";
        }
        r += i;
        if (this.mult[i] > 1) {
          r += `^${this.mult[i]}`;
        }
      }
    }
    return r;
  }
}, Face = class _Face {
  coords;
  length;
  constructor(q) {
    this.coords = new Array(q.length * 3);
    for (let i = 0;i < q.length; i++) {
      this.coords[3 * i] = q[i].b;
      this.coords[3 * i + 1] = q[i].c;
      this.coords[3 * i + 2] = q[i].d;
    }
    this.length = q.length;
  }
  get(off) {
    return new Quat(0, this.coords[3 * off], this.coords[3 * off + 1], this.coords[3 * off + 2]);
  }
  centermass() {
    let sx = 0;
    let sy = 0;
    let sz = 0;
    for (let i = 0;i < this.length; i++) {
      sx += this.coords[3 * i];
      sy += this.coords[3 * i + 1];
      sz += this.coords[3 * i + 2];
    }
    return new Quat(0, sx / this.length, sy / this.length, sz / this.length);
  }
  rotate(q) {
    const a = [];
    for (let i = 0;i < this.length; i++) {
      a.push(this.get(i).rotatepoint(q));
    }
    return new _Face(a);
  }
  rotateforward() {
    const a = [];
    for (let i = 1;i < this.length; i++) {
      a.push(this.get(i));
    }
    a.push(this.get(0));
    return new _Face(a);
  }
}, FaceTree = class _FaceTree {
  constructor(face, left, right) {
    this.face = face;
    this.left = left;
    this.right = right;
  }
  split(q) {
    const t = q.cutface(this.face);
    if (t !== null) {
      if (this.left === undefined) {
        this.left = new _FaceTree(t[0]);
        this.right = new _FaceTree(t[1]);
      } else {
        this.left = this.left?.split(q);
        this.right = this.right?.split(q);
      }
    }
    return this;
  }
  collect(arr, leftfirst) {
    if (this.left === undefined) {
      arr.push(new Face(this.face));
    } else if (leftfirst) {
      this.left?.collect(arr, false);
      this.right?.collect(arr, true);
    } else {
      this.right?.collect(arr, false);
      this.left?.collect(arr, true);
    }
    return arr;
  }
}, eps3 = 0.000000001, copyright = "PuzzleGeometry 0.1 Copyright 2018 Tomas Rokicki.", permissivieMoveParsing = false, orientationDefaults, PUZZLE_BASE_SHAPES, PUZZLE_CUT_TYPES, PuzzleGeometry = class {
  constructor(puzzleDescription, options) {
    this.puzzleDescription = puzzleDescription;
    const t1 = tstart("genperms");
    this.options = new PuzzleGeometryFullOptions(options);
    if (this.options.verbosity > 0) {
      console.log(this.header("# "));
    }
    const { shape, cuts } = puzzleDescription;
    this.movePlanes = [];
    this.movePlanesFiltered = [];
    this.faces = [];
    this.cubies = [];
    let g = null;
    switch (shape) {
      case "c": {
        g = cube();
        break;
      }
      case "o": {
        g = octahedron();
        break;
      }
      case "i": {
        g = icosahedron();
        break;
      }
      case "t": {
        g = tetrahedron();
        break;
      }
      case "d": {
        g = dodecahedron();
        break;
      }
      default:
        throw Error(`Bad shape argument: ${shape}`);
    }
    this.rotations = closure(g);
    if (this.options.verbosity) {
      console.log(`# Rotations: ${this.rotations.length}`);
    }
    const baseplane = g[0];
    this.basePlaneRotations = uniqueplanes(baseplane, this.rotations);
    const baseplanes = this.basePlaneRotations.map((_) => baseplane.rotateplane(_));
    this.basePlanes = baseplanes;
    this.baseFaceCount = baseplanes.length;
    const net = defaultnets()[baseplanes.length];
    this.net = net;
    this.colors = defaultPlatonicColorSchemes()[baseplanes.length];
    if (this.options.verbosity > 0) {
      console.log(`# Base planes: ${baseplanes.length}`);
    }
    const baseface = getface(baseplanes);
    const zero = new Quat(0, 0, 0, 0);
    if (this.options.verbosity > 0) {
      console.log(`# Face vertices: ${baseface.length}`);
    }
    const facenormal = baseplanes[0].makenormal();
    const edgenormal = baseface[0].sum(baseface[1]).makenormal();
    const vertexnormal = baseface[0].makenormal();
    const boundary = new Quat(1, facenormal.b, facenormal.c, facenormal.d);
    if (this.options.verbosity > 0) {
      console.log(`# Boundary is ${boundary}`);
    }
    const planerot = uniqueplanes(boundary, this.rotations);
    const planes = planerot.map((_) => boundary.rotateplane(_));
    const firstface = getface(planes);
    this.edgeDistance = firstface[0].sum(firstface[1]).smul(0.5).dist(zero);
    this.vertexDistance = firstface[0].dist(zero);
    const cutplanes = [];
    const intersects = [];
    let sawface = false;
    let sawedge = false;
    let sawvertex = false;
    for (const cut of cuts) {
      let normal = null;
      let distance = 0;
      switch (cut.cutType) {
        case "f": {
          normal = facenormal;
          distance = 1;
          sawface = true;
          break;
        }
        case "v": {
          normal = vertexnormal;
          distance = this.vertexDistance;
          sawvertex = true;
          break;
        }
        case "e": {
          normal = edgenormal;
          distance = this.edgeDistance;
          sawedge = true;
          break;
        }
        default:
          throw Error(`Bad cut argument: ${cut.cutType}`);
      }
      cutplanes.push(normal.makecut(cut.distance));
      intersects.push(cut.distance < distance);
    }
    if (this.options.addRotations) {
      if (!sawface) {
        cutplanes.push(facenormal.makecut(10));
      }
      if (!sawvertex) {
        cutplanes.push(vertexnormal.makecut(10));
      }
      if (!sawedge) {
        cutplanes.push(edgenormal.makecut(10));
      }
    }
    this.baseFaces = [];
    for (const baseplanerot of this.basePlaneRotations) {
      const face = baseplanerot.rotateface(firstface);
      this.baseFaces.push(new Face(face));
    }
    const facenames = [];
    const faceplanes = [];
    const vertexnames = [];
    const edgenames = [];
    const edgesperface = firstface.length;
    function searchaddelement(a, p, name) {
      for (const el of a) {
        if (el[0].dist(p) < eps3) {
          el.push(name);
          return;
        }
      }
      a.push([p, name]);
    }
    for (let i = 0;i < this.basePlaneRotations.length; i++) {
      const face = this.basePlaneRotations[i].rotateface(firstface);
      for (let j = 0;j < face.length; j++) {
        const jj = (j + 1) % face.length;
        const midpoint = face[j].sum(face[jj]).smul(0.5);
        searchaddelement(edgenames, midpoint, i);
      }
    }
    const otherfaces = [];
    for (let i = 0;i < this.basePlaneRotations.length; i++) {
      const face = this.basePlaneRotations[i].rotateface(firstface);
      const facelist = [];
      for (let j = 0;j < face.length; j++) {
        const jj = (j + 1) % face.length;
        const midpoint = face[j].sum(face[jj]).smul(0.5);
        const el = edgenames[findelement(edgenames, midpoint)];
        if (i === el[1]) {
          facelist.push(el[2]);
        } else if (i === el[2]) {
          facelist.push(el[1]);
        } else {
          throw Error("Could not find edge");
        }
      }
      otherfaces.push(facelist);
    }
    const facenametoindex = {};
    const faceindextoname = [];
    faceindextoname.push(net[0][0]);
    facenametoindex[net[0][0]] = 0;
    faceindextoname[otherfaces[0][0]] = net[0][1];
    facenametoindex[net[0][1]] = otherfaces[0][0];
    for (const neti of net) {
      const f0 = neti[0];
      const fi = facenametoindex[f0];
      if (fi === undefined) {
        throw Error("Bad edge description; first edge not connected");
      }
      let ii = -1;
      for (let j = 0;j < otherfaces[fi].length; j++) {
        const fn2 = faceindextoname[otherfaces[fi][j]];
        if (fn2 !== undefined && fn2 === neti[1]) {
          ii = j;
          break;
        }
      }
      if (ii < 0) {
        throw Error("First element of a net not known");
      }
      for (let j = 2;j < neti.length; j++) {
        if (neti[j] === "") {
          continue;
        }
        const of = otherfaces[fi][(j + ii - 1) % edgesperface];
        const fn2 = faceindextoname[of];
        if (fn2 !== undefined && fn2 !== neti[j]) {
          throw Error("Face mismatch in net");
        }
        faceindextoname[of] = neti[j];
        facenametoindex[neti[j]] = of;
      }
    }
    for (let i = 0;i < this.basePlaneRotations.length; i++) {
      const face = this.basePlaneRotations[i].rotateface(firstface);
      const faceplane = boundary.rotateplane(this.basePlaneRotations[i]);
      const facename = faceindextoname[i];
      facenames.push([face, facename]);
      faceplanes.push([faceplane, facename]);
    }
    for (let i = 0;i < this.basePlaneRotations.length; i++) {
      const face = this.basePlaneRotations[i].rotateface(firstface);
      const facename = faceindextoname[i];
      for (let j = 0;j < face.length; j++) {
        const jj = (j + 1) % face.length;
        const midpoint = face[j].sum(face[jj]).smul(0.5);
        const jjj = (j + 2) % face.length;
        const midpoint2 = face[jj].sum(face[jjj]).smul(0.5);
        const e1 = findelement(edgenames, midpoint);
        const e2 = findelement(edgenames, midpoint2);
        searchaddelement(vertexnames, face[jj], [facename, e2, e1]);
      }
    }
    this.swizzler = new FaceNameSwizzler(facenames.map((_) => _[1]));
    const sep = this.swizzler.prefixFree ? "" : "_";
    const oridata = orientationDefaults[this.baseFaceCount];
    const markedface = [];
    for (let i = 0;i < this.baseFaceCount; i++) {
      markedface[1 << i] = i;
    }
    {
      const oriprefs = oridata["v"];
      for (const name of oriprefs) {
        const fn = this.swizzler.splitByFaceNames(name);
        let bits = 0;
        for (const i of fn) {
          bits |= 1 << i;
        }
        markedface[bits] = fn[0];
      }
    }
    {
      const oriprefs = oridata["e"];
      for (const name of oriprefs) {
        const fn = this.swizzler.splitByFaceNames(name);
        let bits = 0;
        for (const i of fn) {
          bits |= 1 << i;
        }
        markedface[bits] = fn[0];
      }
    }
    {
      const oriprefs = oridata["c"];
      for (const name of oriprefs) {
        const fn = this.swizzler.splitByFaceNames(name);
        const bits = 1 << fn[0] | 1 << this.baseFaceCount;
        markedface[bits] = fn[1];
      }
    }
    for (let i = 0;i < edgenames.length; i++) {
      if (edgenames[i].length !== 3) {
        throw Error(`Bad length in edge names ${edgenames[i]}`);
      }
      const f1 = edgenames[i][1];
      const f2 = edgenames[i][2];
      let c1 = faceindextoname[f1];
      const c2 = faceindextoname[f2];
      const bits = 1 << f1 | 1 << f2;
      if (markedface[bits] === f1) {
        c1 = c1 + sep + c2;
      } else {
        c1 = c2 + sep + c1;
      }
      edgenames[i] = [edgenames[i][0], c1];
    }
    for (let i = 0;i < vertexnames.length; i++) {
      let bits = 0;
      if (vertexnames[i].length < 4) {
        throw Error("Bad length in vertex names");
      }
      for (let j = 1;j < vertexnames[i].length; j++) {
        bits |= 1 << facenametoindex[vertexnames[i][j][0]];
      }
      const fi = markedface[bits];
      let st = -1;
      for (let j = 1;j < vertexnames[i].length; j++) {
        if (fi === facenametoindex[vertexnames[i][j][0]]) {
          st = j;
        }
      }
      if (st < 0) {
        throw Error("Internal error; couldn't find face name when fixing corners");
      }
      let r = "";
      for (let j = 1;j < vertexnames[i].length; j++) {
        if (j === 1) {
          r = vertexnames[i][st][0];
        } else {
          r = r + sep + vertexnames[i][st][0];
        }
        for (let k = 1;k < vertexnames[i].length; k++) {
          if (vertexnames[i][st][1] === vertexnames[i][k][2]) {
            st = k;
            break;
          }
        }
      }
      vertexnames[i] = [vertexnames[i][0], r];
    }
    this.markedFaceLookup = markedface;
    if (this.options.verbosity > 1) {
      console.log(`# Face names: ${facenames.map((_) => _[1]).join(" ")}`);
      console.log(`# Edge names: ${edgenames.map((_) => _[1]).join(" ")}`);
      console.log(`# Vertex names: ${vertexnames.map((_) => _[1]).join(" ")}`);
    }
    const geonormals = [];
    for (const faceplane of faceplanes) {
      geonormals.push([faceplane[0].makenormal(), faceplane[1], "f"]);
    }
    for (const edgename of edgenames) {
      geonormals.push([edgename[0].makenormal(), edgename[1], "e"]);
    }
    for (const vertexname of vertexnames) {
      geonormals.push([vertexname[0].makenormal(), vertexname[1], "v"]);
    }
    this.faceNames = facenames;
    this.facePlanes = faceplanes;
    this.edgeNames = edgenames;
    this.vertexNames = vertexnames;
    this.geometryNormals = geonormals;
    const geonormalnames = geonormals.map((_) => _[1]);
    this.swizzler.setGripNames(geonormalnames);
    if (this.options.verbosity > 0) {
      console.log(`# Distances: face ${1} edge ${this.edgeDistance} vertex ${this.vertexDistance}`);
    }
    for (let c = 0;c < cutplanes.length; c++) {
      for (const rotation of this.rotations) {
        const q = cutplanes[c].rotateplane(rotation);
        let wasseen = false;
        for (const moveplane of this.movePlanes) {
          if (q.sameplane(moveplane)) {
            wasseen = true;
            break;
          }
        }
        if (!wasseen) {
          this.movePlanes.push(q);
          if (intersects[c]) {
            this.movePlanesFiltered.push(q);
          }
        }
      }
    }
    let ft = new FaceTree(firstface);
    const tar = this.movePlanesFiltered.slice();
    let rval = 31;
    for (let i = 0;i < tar.length; i++) {
      const j = i + Math.floor((tar.length - i) * (rval / 65536));
      ft = ft.split(tar[j]);
      tar[j] = tar[i];
      rval = (rval * 1657 + 101) % 65536;
    }
    const faces = ft.collect([], true);
    this.faces = faces;
    if (this.options.verbosity > 0) {
      console.log(`# Faces is now ${faces.length}`);
    }
    this.stickersPerFace = faces.length;
    const simplerot = [];
    const cm = centermassface(firstface);
    for (const rotation of this.rotations) {
      const f = rotation.rotateface(firstface);
      if (cm.dist(centermassface(f)) < eps3) {
        simplerot.push(rotation);
      }
    }
    const finished = new Array(faces.length);
    const sortme = [];
    for (let i = 0;i < faces.length; i++) {
      const cm2 = faces[i].centermass();
      sortme.push([cm.dist(cm2), cm2, i]);
    }
    sortme.sort((a, b) => a[0] - b[0]);
    for (let ii = 0;ii < faces.length; ii++) {
      const i = sortme[ii][2];
      if (!finished[i]) {
        finished[i] = true;
        for (const rot of simplerot) {
          const f2 = faces[i].rotate(rot);
          const cm2 = f2.centermass();
          for (let kk = ii + 1;kk < faces.length; kk++) {
            if (sortme[kk][0] - sortme[ii][0] > eps3) {
              break;
            }
            const k = sortme[kk][2];
            if (!finished[k] && cm2.dist(sortme[kk][1]) < eps3) {
              finished[k] = true;
              faces[k] = f2;
              break;
            }
          }
        }
      }
    }
    this.shortestEdge = 1000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000;
    for (const face of faces) {
      for (let j = 0;j < face.length; j++) {
        const k = (j + 1) % face.length;
        const t = face.get(j).dist(face.get(k));
        if (t < this.shortestEdge) {
          this.shortestEdge = t;
        }
      }
    }
    if (this.options.verbosity > 0) {
      console.log(`# Short edge is ${this.shortestEdge}`);
    }
    if (shape === "c" && sawface && !sawedge && !sawvertex) {
      this.addNotationMapper = "NxNxNCubeMapper";
      this.setReidOrSpeffzOrder = true;
    }
    if (shape === "c" && sawvertex && !sawface && !sawedge) {
      this.addNotationMapper = "SkewbMapper";
    }
    if (shape === "t" && (sawvertex || sawface) && !sawedge) {
      this.addNotationMapper = "PyraminxOrTetraminxMapper";
    }
    if (shape === "o" && sawface) {
      this.notationMapper = new FaceRenamingMapper(this.swizzler, new FaceNameSwizzler(["F", "D", "L", "BL", "R", "U", "BR", "B"]));
      if (!(sawedge || sawvertex)) {
        this.addNotationMapper = "FTOMapper";
      }
    }
    if (shape === "d" && sawface) {
      this.addNotationMapper = "MegaminxMapper";
      this.notationMapper = new FaceRenamingMapper(this.swizzler, new FaceNameSwizzler([
        "U",
        "F",
        "L",
        "BL",
        "BR",
        "R",
        "FR",
        "FL",
        "DL",
        "B",
        "DR",
        "D"
      ]));
    }
    tend(t1);
  }
  rotations;
  basePlaneRotations;
  basePlanes;
  faceNames;
  facePlanes;
  edgeNames;
  vertexNames;
  geometryNormals;
  movePlanes;
  movePlanesFiltered;
  movePlaneSets;
  movePlaneNormals;
  movesetorders;
  movesetgeos;
  baseFaces;
  faces;
  faceCenterMass;
  baseFaceCount;
  stickersPerFace;
  shortestEdge;
  markedFaceLookup;
  cubies;
  vertexDistance;
  edgeDistance;
  faceToCubie;
  faceToCubieOrd;
  moveRotations;
  faceListHash;
  cubieSetNames;
  cubieOrbitSizes;
  cubieSetNums;
  cubieOrdNums;
  orbitOrientations;
  cubieValueMap;
  cubieSetCubies;
  cmovesBySlice = [];
  parsedMoveList;
  duplicatedFaces = [];
  duplicatedCubies = [];
  fixedCubie = -1;
  net = [];
  colors = [];
  swizzler;
  notationMapper = new NullMapper;
  addNotationMapper = "";
  setReidOrSpeffzOrder = false;
  options;
  keyface(face) {
    return this.keyface2(face.centermass());
  }
  keyface2(cm) {
    let s = "";
    const sfcc = String.fromCharCode;
    for (const moveplaneset of this.movePlaneSets) {
      if (moveplaneset.length > 0) {
        const dv = cm.dot(moveplaneset[0]);
        let t = 0;
        let b = 1;
        while (b * 2 <= moveplaneset.length) {
          b *= 2;
        }
        for (;b > 0; b >>= 1) {
          if (t + b <= moveplaneset.length && dv > moveplaneset[t + b - 1].a) {
            t += b;
          }
        }
        if (t < 47) {
          s = s + sfcc(33 + t);
        } else if (t < 47 + 47 * 47) {
          s = s + sfcc(33 + 47 + Math.floor(t / 47) - 1) + sfcc(33 + t % 47);
        } else if (t < 47 + 47 * 47 + 47 * 47 * 47) {
          s = s + sfcc(33 + 47 + Math.floor((t - 47) / (47 * 47) - 1)) + sfcc(33 + 47 + Math.floor((t - 47) / 47) % 47) + sfcc(33 + t % 47);
        } else {
          throw Error("Too many slices for cubie encoding");
        }
      }
    }
    return s;
  }
  keyface3(face) {
    const cm = face.centermass();
    const r = [];
    for (const moveplaneset of this.movePlaneSets) {
      if (moveplaneset.length > 0) {
        const dv = cm.dot(moveplaneset[0]);
        let t = 0;
        let b = 1;
        while (b * 2 <= moveplaneset.length) {
          b *= 2;
        }
        for (;b > 0; b >>= 1) {
          if (t + b <= moveplaneset.length && dv > moveplaneset[t + b - 1].a) {
            t += b;
          }
        }
        r.push(t);
      }
    }
    return r;
  }
  findface(cm) {
    const key = this.keyface2(cm);
    const arr = this.faceListHash.get(key);
    if (arr.length === 1) {
      return arr[0];
    }
    for (let i = 0;i + 1 < arr.length; i++) {
      const face2 = this.faceListHash.get(key)[i];
      if (Math.abs(cm.dist(this.faceCenterMass[face2])) < eps3) {
        return face2;
      }
    }
    return arr[arr.length - 1];
  }
  project2d(facen, edgen, targvec) {
    const face = this.faceNames[facen][0];
    const edgen2 = (edgen + 1) % face.length;
    const plane = this.basePlanes[facen];
    let x0 = face[edgen2].sub(face[edgen]);
    const olen = x0.len();
    x0 = x0.normalize();
    const y0 = x0.cross(plane).normalize();
    let delta = targvec[1].sub(targvec[0]);
    const len = delta.len() / olen;
    delta = delta.normalize();
    const cosr = delta.b;
    const sinr = delta.c;
    const x1 = x0.smul(cosr).sub(y0.smul(sinr)).smul(len);
    const y1 = y0.smul(cosr).sum(x0.smul(sinr)).smul(len);
    const off = new Quat(0, targvec[0].b - x1.dot(face[edgen]), targvec[0].c - y1.dot(face[edgen]), 0);
    return [x1, y1, off];
  }
  upperStringToBitSet(geo) {
    let r = 0;
    for (let i = 0;i < geo.length; i++) {
      r |= 1 << geo.charCodeAt(i) - 65;
    }
    return r;
  }
  allstickers() {
    const t1 = tstart("allstickers");
    this.faces = expandfaces(this.basePlaneRotations, this.faces);
    if (this.options.verbosity > 0) {
      console.log(`# Total stickers is now ${this.faces.length}`);
    }
    this.faceCenterMass = new Array(this.faces.length);
    for (let i = 0;i < this.faces.length; i++) {
      this.faceCenterMass[i] = this.faces[i].centermass();
    }
    const moveplanesets = [];
    const moveplanenormals = [];
    for (const q of this.movePlanes) {
      const qnormal = q.makenormal();
      let wasseen = false;
      for (const moveplanenormal of moveplanenormals) {
        if (qnormal.sameplane(moveplanenormal.makenormal())) {
          wasseen = true;
        }
      }
      if (!wasseen) {
        moveplanenormals.push(qnormal);
        moveplanesets.push([]);
      }
    }
    for (const q of this.movePlanesFiltered) {
      const qnormal = q.makenormal();
      for (let j = 0;j < moveplanenormals.length; j++) {
        if (qnormal.sameplane(moveplanenormals[j])) {
          moveplanesets[j].push(q);
          break;
        }
      }
    }
    for (let i = 0;i < moveplanesets.length; i++) {
      const q = moveplanesets[i].map((_) => _.normalizeplane());
      const goodnormal = moveplanenormals[i];
      for (let j = 0;j < q.length; j++) {
        if (q[j].makenormal().dist(goodnormal) > eps3) {
          q[j] = q[j].smul(-1);
        }
      }
      q.sort((a, b) => a.a - b.a);
      moveplanesets[i] = q;
    }
    this.movePlaneSets = moveplanesets;
    this.movePlaneNormals = moveplanenormals;
    const sizes = moveplanesets.map((_) => _.length);
    if (this.options.verbosity > 0) {
      console.log(`# Move plane sets: ${sizes}`);
    }
    const moverotations = [];
    for (let i = 0;i < moveplanesets.length; i++) {
      moverotations.push([]);
    }
    for (const q of this.rotations) {
      if (Math.abs(Math.abs(q.a) - 1) < eps3) {
        continue;
      }
      const qnormal = q.makenormal();
      for (let j = 0;j < moveplanesets.length; j++) {
        if (qnormal.sameplane(moveplanenormals[j])) {
          moverotations[j].push(q);
          break;
        }
      }
    }
    this.moveRotations = moverotations;
    for (let i = 0;i < moverotations.length; i++) {
      const r = moverotations[i];
      const goodnormal = r[0].makenormal();
      for (let j = 0;j < r.length; j++) {
        if (goodnormal.dist(r[j].makenormal()) > eps3) {
          r[j] = r[j].smul(-1);
        }
      }
      r.sort((a, b) => a.angle() - b.angle());
      if (moverotations[i][0].dot(moveplanenormals[i]) < 0) {
        r.reverse();
      }
    }
    const sizes2 = moverotations.map((_) => 1 + _.length);
    this.movesetorders = sizes2;
    const movesetgeos = [];
    let gtype = "?";
    for (let i = 0;i < moveplanesets.length; i++) {
      const p0 = moveplanenormals[i];
      let neg = null;
      let pos = null;
      for (const geonormal of this.geometryNormals) {
        const d = p0.dot(geonormal[0]);
        if (Math.abs(d - 1) < eps3) {
          pos = [geonormal[1], geonormal[2]];
          gtype = geonormal[2];
        } else if (Math.abs(d + 1) < eps3) {
          neg = [geonormal[1], geonormal[2]];
          gtype = geonormal[2];
        }
      }
      if (pos === null || neg === null) {
        throw Error("Saw positive or negative sides as null");
      }
      movesetgeos.push([
        pos[0],
        pos[1],
        neg[0],
        neg[1],
        1 + moveplanesets[i].length
      ]);
      if (this.addNotationMapper === "NxNxNCubeMapper" && gtype === "f") {
        this.notationMapper = new NxNxNCubeMapper(1 + moveplanesets[i].length);
        this.addNotationMapper = "";
      }
      if (this.addNotationMapper === "SkewbMapper" && moveplanesets[0].length === 1) {
        this.notationMapper = new SkewbNotationMapper(this.swizzler);
        this.addNotationMapper = "";
      }
      if (this.addNotationMapper === "PyraminxOrTetraminxMapper") {
        if (moveplanesets[0].length === 2 && moveplanesets[0][0].a === 0.333333333333333 && moveplanesets[0][1].a === 1.66666666666667) {
          this.notationMapper = new PyraminxNotationMapper(this.swizzler);
          this.addNotationMapper = "";
        } else {
          this.notationMapper = new TetraminxNotationMapper(this.swizzler);
          this.addNotationMapper = "";
        }
      }
      if (this.addNotationMapper === "MegaminxMapper" && gtype === "f") {
        if (1 + moveplanesets[i].length === 3) {
          this.notationMapper = new MegaminxScramblingNotationMapper(this.notationMapper);
        }
        this.addNotationMapper = "";
      }
      if (this.addNotationMapper === "FTOMapper" && gtype === "f") {
        if (1 + moveplanesets[i].length === 3) {
          this.notationMapper = new FTONotationMapper(this.notationMapper, this.swizzler);
        }
        this.addNotationMapper = "";
      }
    }
    this.movesetgeos = movesetgeos;
    const facelisthash = /* @__PURE__ */ new Map;
    const faces = this.faces;
    for (let i = 0;i < faces.length; i++) {
      const face = faces[i];
      const s = this.keyface(face);
      if (!facelisthash.get(s)) {
        facelisthash.set(s, [i]);
      } else {
        const arr = facelisthash.get(s);
        arr.push(i);
        if (arr.length === this.baseFaceCount) {
          if (this.options.verbosity > 0) {
            console.log("# Splitting core.");
          }
          for (let suff = 0;suff < arr.length; suff++) {
            const s2 = `${s} ${suff}`;
            facelisthash.set(s2, [arr[suff]]);
          }
        }
      }
    }
    this.faceListHash = facelisthash;
    if (this.options.verbosity > 0) {
      console.log(`# Cubies: ${facelisthash.size}`);
    }
    const cubies = [];
    const facetocubie = [];
    const facetoord = [];
    for (const facelist of facelisthash.values()) {
      if (facelist.length === this.baseFaceCount) {
        continue;
      }
      if (facelist.length > 1) {
        const cm = facelist.map((_) => faces[_].centermass());
        const cmall = centermassface(cm);
        for (let looplimit = 0;facelist.length > 2; looplimit++) {
          let changed = false;
          for (let i = 0;i < facelist.length; i++) {
            const j = (i + 1) % facelist.length;
            if (cmall.dot(cm[i].cross(cm[j])) < 0) {
              const u = cm[i];
              cm[i] = cm[j];
              cm[j] = u;
              const v = facelist[i];
              facelist[i] = facelist[j];
              facelist[j] = v;
              changed = true;
            }
          }
          if (!changed) {
            break;
          }
          if (looplimit > 1000) {
            throw Error("Bad epsilon math; too close to border");
          }
        }
        let bits = 0;
        for (const f of facelist) {
          bits |= 1 << Math.floor(f / this.stickersPerFace);
        }
        const markedface = this.markedFaceLookup[bits];
        let mini = -1;
        for (let i = 0;i < facelist.length; i++) {
          if (Math.floor(facelist[i] / this.stickersPerFace) === markedface) {
            mini = i;
          }
        }
        if (mini < 0) {
          throw Error("Could not find marked face in list");
        }
        if (mini !== 0) {
          const ofacelist = facelist.slice();
          for (let i = 0;i < facelist.length; i++) {
            facelist[i] = ofacelist[(mini + i) % facelist.length];
          }
        }
      }
      for (let j = 0;j < facelist.length; j++) {
        const k = facelist[j];
        facetocubie[k] = cubies.length;
        facetoord[k] = j;
      }
      cubies.push(facelist);
    }
    this.cubies = cubies;
    this.faceToCubie = facetocubie;
    this.faceToCubieOrd = facetoord;
    const typenames = ["?", "CENTERS", "EDGES", "CORNERS", "C4RNER", "C5RNER"];
    const cubiesetnames = [];
    const cubietypecounts = [0, 0, 0, 0, 0, 0];
    const orbitoris = [];
    const seen = [];
    let cubiesetnum = 0;
    const cubiesetnums = [];
    const cubieordnums = [];
    const cubieords = [];
    const cubievaluemap = [];
    const getcolorkey = (cubienum) => {
      return cubies[cubienum].map((_) => this.getfaceindex(_)).join(" ");
    };
    const cubiesetcubies = [];
    for (let i = 0;i < cubies.length; i++) {
      const cubie = cubies[i];
      if (cubie.length === 0) {
        continue;
      }
      if (seen[i]) {
        continue;
      }
      const cubiekeymap = {};
      let cubievalueid = 0;
      cubieords.push(0);
      cubiesetcubies.push([]);
      const facecnt = cubie.length;
      const typectr = cubietypecounts[facecnt]++;
      let typename = typenames[facecnt];
      if (typename === undefined || facecnt === this.baseFaceCount) {
        typename = "CORE";
      }
      typename = typename + (typectr === 0 ? "" : typectr + 1);
      cubiesetnames[cubiesetnum] = typename;
      orbitoris[cubiesetnum] = facecnt;
      const queue = [i];
      let qg = 0;
      seen[i] = true;
      while (qg < queue.length) {
        const cind = queue[qg++];
        const cubiecolorkey = getcolorkey(cind);
        if (cubie.length > 1 || cubiekeymap[cubiecolorkey] === undefined) {
          cubiekeymap[cubiecolorkey] = cubievalueid++;
        }
        cubievaluemap[cind] = cubiekeymap[cubiecolorkey];
        cubiesetnums[cind] = cubiesetnum;
        cubiesetcubies[cubiesetnum].push(cind);
        cubieordnums[cind] = cubieords[cubiesetnum]++;
        if (queue.length < this.rotations.length) {
          const cm = this.faceCenterMass[cubies[cind][0]];
          for (const moverotation of moverotations) {
            const tq = this.faceToCubie[this.findface(cm.rotatepoint(moverotation[0]))];
            if (!seen[tq]) {
              queue.push(tq);
              seen[tq] = true;
            }
          }
        }
      }
      cubiesetnum++;
    }
    if (this.setReidOrSpeffzOrder && 4 <= this.stickersPerFace) {
      const reidorder = [
        [
          "UF",
          "UR",
          "UB",
          "UL",
          "DF",
          "DR",
          "DB",
          "DL",
          "FR",
          "FL",
          "BR",
          "BL"
        ],
        ["UFR", "URB", "UBL", "ULF", "DRF", "DFL", "DLB", "DBR"],
        ["U", "L", "F", "R", "B", "D"]
      ];
      const spefffaceorder = ["U", "L", "F", "R", "B", "D"];
      const speffcornerorder = [
        "UBL",
        "URB",
        "UFR",
        "ULF",
        "UBL",
        "ULF",
        "DFL",
        "DLB",
        "ULF",
        "UFR",
        "DRF",
        "DFL",
        "UFR",
        "URB",
        "DBR",
        "DRF",
        "URB",
        "UBL",
        "DLB",
        "DBR",
        "DFL",
        "DRF",
        "DBR",
        "DLB"
      ];
      const reidmap = {};
      for (const cubie of reidorder) {
        for (let j = 0;j < cubie.length; j++) {
          reidmap[this.upperStringToBitSet(cubie[j])] = j;
        }
      }
      const cornerloc = {};
      const spefffacelookup = {};
      const speffcornerlocs = [];
      const speffuncorner = [
        -1,
        0,
        1,
        0,
        2,
        -1,
        1,
        -1,
        3,
        3,
        -1,
        -1,
        2,
        -1,
        -1,
        -1
      ];
      if (this.stickersPerFace > 9) {
        for (const vertex of this.vertexNames) {
          cornerloc[this.upperStringToBitSet(vertex[1])] = vertex[0];
        }
        for (let i = 0;i < 6; i++) {
          spefffacelookup[spefffaceorder[i]] = i;
        }
        for (const co of speffcornerorder) {
          speffcornerlocs.push(cornerloc[this.upperStringToBitSet(co)]);
        }
      }
      for (const cubieset of cubiesetcubies) {
        for (const cubienum of cubieset) {
          if (cubies[cubienum].length === 3 || this.stickersPerFace <= 9) {
            let mask = 0;
            for (const cubie of cubies[cubienum]) {
              mask |= 1 << this.faceNames[this.getfaceindex(cubie)][1].charCodeAt(0) - 65;
            }
            cubieordnums[cubienum] = reidmap[mask];
          } else {
            if (cubies[cubienum].length <= 2) {
              const ordset = [];
              for (let k = 0;k < cubies[cubienum].length; k++) {
                const sticker = cubies[cubienum][k];
                const facekey = spefffacelookup[this.faceNames[this.getfaceindex(sticker)][1]];
                let bestdist = 100000000000000000000;
                const cubieloc = this.faces[sticker].centermass();
                let bestmask = 0;
                for (let i = 0;i < 4; i++) {
                  const t = cubieloc.dist(speffcornerlocs[4 * facekey + i]);
                  if (t + eps3 < bestdist) {
                    bestdist = t;
                    bestmask = 1 << i;
                  } else if (t < bestdist + eps3) {
                    bestmask |= 1 << i;
                  }
                }
                bestmask = speffuncorner[bestmask];
                if (bestmask >= 0) {
                  const speffind = 4 * facekey + bestmask;
                  ordset.push([speffind, speffcornerorder[speffind]]);
                }
              }
              if (ordset.length > 0) {
                if (cubies[cubienum].length === 1) {
                  cubieordnums[cubienum] = ordset[0][0];
                } else if (ordset.length === 2 && ordset[0][1] === ordset[1][1]) {
                  let k = 0;
                  const f0c = spefffaceorder[ordset[0][0] >> 2];
                  const f1c = spefffaceorder[ordset[1][0] >> 2];
                  const corn = ordset[0][1];
                  while (k < 3 && (f0c === corn.charAt(k) || f1c === corn.charAt(k))) {
                    k++;
                  }
                  if (k === 3) {
                    throw Error("Internal error (2) in Speffz");
                  }
                  k = (k + 1) % 3;
                  if (f0c === corn.charAt(k)) {
                    cubieordnums[cubienum] = ordset[0][0];
                  } else if (f1c === corn.charAt(k)) {
                    cubieordnums[cubienum] = ordset[1][0];
                  } else {
                    console.log(f0c, f1c, corn, k, ordset);
                    throw Error("Internal error (3) in Speffz");
                  }
                }
              }
            }
          }
        }
      }
    }
    this.cubieSetNums = cubiesetnums;
    this.cubieOrdNums = cubieordnums;
    this.cubieSetNames = cubiesetnames;
    this.cubieOrbitSizes = cubieords;
    this.orbitOrientations = orbitoris;
    this.cubieValueMap = cubievaluemap;
    this.cubieSetCubies = cubiesetcubies;
    if (this.options.fixedPieceType !== null) {
      for (let i = 0;i < cubies.length; i++) {
        if (this.options.fixedPieceType === "v" && cubies[i].length > 2 || this.options.fixedPieceType === "e" && cubies[i].length === 2 || this.options.fixedPieceType === "f" && cubies[i].length === 1) {
          this.fixedCubie = i;
          break;
        }
      }
      if (this.fixedCubie < 0) {
        throw Error(`Could not find a cubie of type ${this.options.fixedPieceType} to fix.`);
      }
    }
    if (this.options.verbosity > 0) {
      console.log(`# Cubie orbit sizes ${cubieords}`);
    }
    tend(t1);
  }
  unswizzle(mv) {
    const newmv = this.notationMapper.notationToInternal(mv);
    if (newmv === null) {
      return null;
    }
    return newmv.modified({ family: this.swizzler.unswizzle(newmv.family) });
  }
  stringToBlockMove(mv) {
    const re = /^(([0-9]+)-)?([0-9]+)?([^0-9]+)([0-9]+'?)?$/;
    const p = mv.match(re);
    if (p === null) {
      throw Error(`Bad move passed ${mv}`);
    }
    const grip = p[4];
    let loslice;
    let hislice;
    if (p[2] !== undefined) {
      if (p[3] === undefined) {
        throw Error("Missing second number in range");
      }
      loslice = parseInt(p[2], 10);
    }
    if (p[3] !== undefined) {
      hislice = parseInt(p[3], 10);
    }
    let amountstr = "1";
    let amount = 1;
    if (p[5] !== undefined) {
      amountstr = p[5];
      if (amountstr[0] === "'") {
        amountstr = `-${amountstr.substring(1)}`;
      }
      amount = parseInt(amountstr, 10);
    }
    return new Move(new QuantumMove(grip, hislice, loslice), amount);
  }
  parseMove(move) {
    const bm = this.notationMapper.notationToInternal(move);
    if (bm === null) {
      throw Error(`Bad move ${move.family}`);
    }
    move = bm;
    let grip = move.family;
    let fullrotation = false;
    if (grip.endsWith("v") && grip[0] <= "Z") {
      if (move.innerLayer !== undefined || move.outerLayer !== undefined) {
        throw Error("Cannot use a prefix with full cube rotations");
      }
      grip = grip.slice(0, -1);
      fullrotation = true;
    }
    if (grip.endsWith("w") && grip[0] <= "Z") {
      grip = grip.slice(0, -1).toLowerCase();
    }
    let geo;
    let msi = -1;
    const geoname = this.swizzler.unswizzle(grip);
    let firstgrip = false;
    for (let i = 0;i < this.movesetgeos.length; i++) {
      const g = this.movesetgeos[i];
      if (geoname === g[0]) {
        firstgrip = true;
        geo = g;
        msi = i;
      }
      if (geoname === g[2]) {
        firstgrip = false;
        geo = g;
        msi = i;
      }
    }
    let loslice = 1;
    let hislice = 1;
    if (grip.toUpperCase() !== grip) {
      hislice = 2;
    }
    if (geo === undefined) {
      throw Error(`Bad grip in move ${move.family}`);
    }
    if (move.outerLayer !== undefined) {
      loslice = move.outerLayer;
    }
    if (move.innerLayer !== undefined) {
      if (move.outerLayer === undefined) {
        hislice = move.innerLayer;
        if (grip <= "Z") {
          loslice = hislice;
        } else {
          loslice = 1;
        }
      } else {
        hislice = move.innerLayer;
      }
    }
    loslice--;
    hislice--;
    const movePlaneSets = this.movePlaneSets;
    if (fullrotation) {
      loslice = 0;
      hislice = movePlaneSets[msi].length;
    }
    if (loslice < 0 || loslice > movePlaneSets[msi].length || hislice < 0 || hislice > movePlaneSets[msi].length) {
      throw Error(`Bad slice spec ${loslice} ${hislice} vs ${movePlaneSets[msi].length}`);
    }
    if (!permissivieMoveParsing && loslice === 0 && hislice === movePlaneSets[msi].length && !fullrotation) {
      throw Error("! full puzzle rotations must be specified with v suffix.");
    }
    return [undefined, msi, loslice, hislice, firstgrip, move.amount];
  }
  parsemove(mv) {
    const r = this.parseMove(this.stringToBlockMove(mv));
    r[0] = mv;
    return r;
  }
  genperms() {
    const t1 = tstart("genperms");
    if (this.cmovesBySlice.length > 0) {
      return;
    }
    const cmovesbyslice = [];
    if (this.options.orientCenters) {
      for (let k = 0;k < this.cubies.length; k++) {
        if (this.cubies[k].length === 1) {
          const kk = this.cubies[k][0];
          const i = this.getfaceindex(kk);
          const center = this.baseFaces[i].centermass();
          if (center.dist(this.faceCenterMass[kk]) < eps3) {
            const bits = 1 << i | 1 << this.baseFaceCount;
            const towards = this.markedFaceLookup[bits];
            const normal = this.basePlanes[towards].makenormal();
            let hiv = -1;
            let hii = -1;
            for (let ii = 0;ii < this.faces[kk].length; ii++) {
              const pt = this.faces[kk].get(ii);
              const t = normal.dot(pt.sub(center));
              if (t > hiv) {
                hiv = t;
                hii = ii;
              }
            }
            const hii2 = (hii + 1) % this.faces[kk].length;
            if (Math.abs(normal.dot(this.faces[kk].get(hii2).sub(center)) - hiv) < eps3) {
              hii = hii2;
            }
            if (hii !== 0) {
              const qs = [];
              for (let ii = 0;ii < this.faces[kk].length; ii++) {
                qs.push(this.faces[kk].get((ii + hii) % this.faces[kk].length));
              }
              this.faces[kk] = new Face(qs);
            }
            const o = this.baseFaces[i].length;
            for (let m = 1;m < o; m++) {
              this.cubies[k].push(this.cubies[k][m - 1]);
            }
            this.duplicatedFaces[kk] = o;
            this.duplicatedCubies[k] = o;
            this.orbitOrientations[this.cubieSetNums[k]] = o;
          }
        }
      }
    }
    for (let k = 0;k < this.movePlaneSets.length; k++) {
      const moveplaneset = this.movePlaneSets[k];
      const slicenum = [];
      const slicecnts = [moveplaneset.length + 1, 0];
      let bhi = 1;
      while (bhi * 2 <= moveplaneset.length) {
        bhi *= 2;
      }
      for (let i = 0;i < this.faces.length; i++) {
        let t = 0;
        if (moveplaneset.length > 0) {
          const dv = this.faceCenterMass[i].dot(moveplaneset[0]);
          for (let b = bhi;b > 0; b >>= 1) {
            if (t + b <= moveplaneset.length && dv > moveplaneset[t + b - 1].a) {
              t += b;
            }
          }
          t = moveplaneset.length - t;
        }
        slicenum.push(t);
        while (slicecnts.length <= t) {
          slicecnts.push(0);
        }
        slicecnts[t]++;
      }
      const axiscmoves = new Array(slicecnts.length);
      for (let sc = 0;sc < slicecnts.length; sc++) {
        axiscmoves[sc] = [];
      }
      const cubiedone = [];
      for (let i = 0;i < this.faces.length; i++) {
        if (slicenum[i] < 0) {
          continue;
        }
        const b = [this.faceToCubie[i], this.faceToCubieOrd[i]];
        let cm = this.faceCenterMass[i];
        const ocm = cm;
        let fi2 = i;
        const sc = slicenum[fi2];
        for (;; ) {
          slicenum[fi2] = -1;
          const cm2 = cm.rotatepoint(this.moveRotations[k][0]);
          if (cm2.dist(ocm) < eps3) {
            break;
          }
          fi2 = this.findface(cm2);
          b.push(this.faceToCubie[fi2], this.faceToCubieOrd[fi2]);
          cm = cm2;
        }
        if (b.length > 2 && this.options.orientCenters && (this.cubies[b[0]].length === 1 || this.duplicatedCubies[b[0]] > 1)) {
          if (this.faceCenterMass[i].dist(this.baseFaces[this.getfaceindex(i)].centermass()) < eps3) {
            let face1 = this.faces[this.cubies[b[0]][0]];
            for (let ii = 0;ii < b.length; ii += 2) {
              const face0 = this.faces[this.cubies[b[ii]][0]];
              let o = -1;
              for (let jj = 0;jj < face1.length; jj++) {
                if (face0.get(jj).dist(face1.get(0)) < eps3) {
                  o = jj;
                  break;
                }
              }
              if (o < 0) {
                throw Error("Couldn't find rotation of center faces; ignoring for now.");
              } else {
                b[ii + 1] = o;
                face1 = face1.rotate(this.moveRotations[k][0]);
              }
            }
          }
        }
        if (b.length === 2 && this.options.orientCenters) {
          const dir = this.faceCenterMass[i].dot(this.movePlaneNormals[k]);
          for (let ii = 1;ii < this.movesetorders[k]; ii++) {
            if (dir > 0) {
              b.push(b[0], ii);
            } else {
              b.push(b[0], (this.movesetorders[k] - ii) % this.movesetorders[k]);
            }
          }
        }
        if (b.length > 2 && !cubiedone[b[0]]) {
          if (b.length !== 2 * this.movesetorders[k]) {
            throw Error("Bad length in perm gen");
          }
          for (const v of b) {
            axiscmoves[sc].push(v);
          }
        }
        for (let j = 0;j < b.length; j += 2) {
          cubiedone[b[j]] = true;
        }
      }
      for (let kk = 0;kk < axiscmoves.length; kk++) {
        axiscmoves[kk] = axiscmoves[kk].slice();
      }
      cmovesbyslice.push(axiscmoves);
    }
    this.cmovesBySlice = cmovesbyslice;
    if (this.options.moveList) {
      const parsedmovelist = [];
      for (const moveString of this.options.moveList) {
        parsedmovelist.push(this.parsemove(moveString));
      }
      this.parsedMoveList = parsedmovelist;
    }
    this.faceListHash.clear();
    this.faceCenterMass = [];
    tend(t1);
  }
  getboundarygeometry() {
    return {
      baseplanes: this.basePlanes,
      facenames: this.faceNames,
      faceplanes: this.facePlanes,
      vertexnames: this.vertexNames,
      edgenames: this.edgeNames,
      geonormals: this.geometryNormals
    };
  }
  getmovesets(k) {
    const slices = this.movePlaneSets[k].length;
    let r = [];
    if (this.parsedMoveList !== undefined) {
      for (const parsedmove of this.parsedMoveList) {
        if (parsedmove[1] !== k) {
          continue;
        }
        if (parsedmove[4]) {
          r.push([parsedmove[2], parsedmove[3]]);
        } else {
          r.push([slices - parsedmove[3], slices - parsedmove[2]]);
        }
        r.push(parsedmove[5]);
      }
    } else {
      const msg = this.movesetgeos[k];
      const isTetrahedron = msg[1] !== msg[3];
      if (this.options.vertexMoves && isTetrahedron && !this.options.allMoves) {
        if (msg[1] !== msg[3]) {
          for (let i = 0;i < slices; i++) {
            if (msg[1] !== "v") {
              if (this.options.outerBlockMoves) {
                r.push([i + 1, slices]);
              } else {
                r.push([i + 1, i + 1]);
              }
              r.push(1);
            } else {
              if (this.options.outerBlockMoves) {
                r.push([0, i]);
              } else {
                r.push([i, i]);
              }
              r.push(1);
            }
          }
        }
      } else {
        for (let i = 0;i <= slices; i++) {
          if (!this.options.allMoves && i + i === slices) {
            continue;
          }
          if (this.options.outerBlockMoves) {
            if (i + i > slices) {
              r.push([i, slices]);
            } else {
              r.push([0, i]);
            }
          } else {
            r.push([i, i]);
          }
          r.push(1);
        }
      }
    }
    if (this.fixedCubie >= 0) {
      const dep = this.keyface3(this.faces[this.cubies[this.fixedCubie][0]])[k];
      const newr = [];
      for (let i = 0;i < r.length; i += 2) {
        let o = r[i];
        if (dep >= o[0] && dep <= o[1]) {
          if (o[0] === 0) {
            o = [o[1] + 1, slices];
          } else if (slices === o[1]) {
            o = [0, o[0] - 1];
          } else {
            throw Error("fixed cubie option would disconnect move");
          }
        }
        let found = false;
        for (let j = 0;j < newr.length; j += 2) {
          if (newr[j][0] === o[0] && newr[j][1] === o[1] && newr[j + 1] === r[i + 1]) {
            found = true;
            break;
          }
        }
        if (!found) {
          newr.push(o);
          newr.push(r[i + 1]);
        }
      }
      r = newr;
    }
    return r;
  }
  graybyori(cubie) {
    let ori = this.cubies[cubie].length;
    if (this.duplicatedCubies[cubie]) {
      ori = 1;
    }
    return ori === 1 && (this.options.grayCenters || !this.options.includeCenterOrbits) || ori === 2 && (this.options.grayEdges || !this.options.includeEdgeOrbits) || ori > 2 && (this.options.grayCorners || !this.options.includeCornerOrbits);
  }
  skipbyori(cubie) {
    let ori = this.cubies[cubie].length;
    if (this.duplicatedCubies[cubie]) {
      ori = 1;
    }
    return ori === 1 && !this.options.includeCenterOrbits || ori === 2 && !this.options.includeEdgeOrbits || ori > 2 && !this.options.includeCornerOrbits;
  }
  skipcubie(fi) {
    return this.skipbyori(fi);
  }
  header(comment) {
    return `${comment + copyright}
${comment}
`;
  }
  writegap() {
    const os = this.getOrbitsDef(false);
    const r = [];
    const mvs = [];
    for (let i = 0;i < os.moveops.length; i++) {
      let movename = os.movenames[i];
      if (!os.forcenames[i]) {
        movename = `M_${externalName(this.notationMapper, movename)}`;
      }
      movename = `M_${movename}`;
      let doinv = false;
      if (movename[movename.length - 1] === "'") {
        movename = movename.substring(0, movename.length - 1);
        doinv = true;
      }
      mvs.push(movename);
      if (doinv) {
        r.push(`${movename}:=${os.moveops[i].toPerm().inv().toGap()};`);
      } else {
        r.push(`${movename}:=${os.moveops[i].toPerm().toGap()};`);
      }
    }
    r.push("Gen:=[");
    r.push(mvs.join(","));
    r.push("];");
    const ip = os.solved.identicalPieces();
    r.push(`ip:=[${ip.map((_) => `[${_.map((__) => __ + 1).join(",")}]`).join(",")}];`);
    r.push("# Size(Group(Gen));");
    r.push("# Size(Stabilizer(Group(Gen), ip, OnTuplesSets));");
    r.push("");
    return this.header("# ") + r.join(`
`);
  }
  writemathematica() {
    const os = this.getOrbitsDef(false);
    const r = [];
    const mvs = [];
    r.push(`(* ${this.header("").trim()} *)`);
    for (let i = 0;i < os.moveops.length; i++) {
      let movename = `m${externalName(this.notationMapper, os.movenames[i])}`;
      let doinv = false;
      if (movename[movename.length - 1] === "'") {
        movename = movename.substring(0, movename.length - 1);
        doinv = true;
      }
      mvs.push(movename);
      if (doinv) {
        r.push(`${movename}=${os.moveops[i].toPerm().inv().toMathematica()};`);
      } else {
        r.push(`${movename}=${os.moveops[i].toPerm().toMathematica()};`);
      }
    }
    r.push(`gen={${mvs.join(",")}};`);
    return r.join(`
`);
  }
  writeksolve(name = "PuzzleGeometryPuzzle") {
    const od = this.getOrbitsDef(false);
    return this.header("# ") + od.toKsolve(name, this.notationMapper).join(`
`);
  }
  getKPuzzleDefinition(fortwisty = true, includemoves = true) {
    const od = this.getOrbitsDef(fortwisty, includemoves);
    const internalDefinition = od.toKPuzzleDefinition(includemoves);
    internalDefinition.experimentalPuzzleDescription = this.puzzleDescription;
    if (!internalDefinition) {
      throw Error("Missing definition!");
    }
    return internalDefinition;
  }
  getMoveFromBits(moverange, amount, inverted, axiscmoves, setmoves, movesetorder) {
    const moveorbits = [];
    const perms = [];
    const oris = [];
    for (const len of this.cubieOrbitSizes) {
      perms.push(iota(len));
      oris.push(zeros(len));
    }
    for (let m = moverange[0];m <= moverange[1]; m++) {
      const slicecmoves = axiscmoves[m];
      for (let j = 0;j < slicecmoves.length; j += 2 * movesetorder) {
        const mperm = slicecmoves.slice(j, j + 2 * movesetorder);
        const setnum = this.cubieSetNums[mperm[0]];
        for (let ii = 0;ii < mperm.length; ii += 2) {
          mperm[ii] = this.cubieOrdNums[mperm[ii]];
        }
        let inc = 2;
        let oinc = 3;
        if (inverted) {
          inc = mperm.length - 2;
          oinc = mperm.length - 1;
        }
        if (perms[setnum] === iota(this.cubieOrbitSizes[setnum])) {
          perms[setnum] = perms[setnum].slice();
          if (this.orbitOrientations[setnum] > 1 && !this.options.fixedOrientation) {
            oris[setnum] = oris[setnum].slice();
          }
        }
        for (let ii = 0;ii < mperm.length; ii += 2) {
          perms[setnum][mperm[(ii + inc) % mperm.length]] = mperm[ii];
          if (this.orbitOrientations[setnum] > 1 && !this.options.fixedOrientation) {
            oris[setnum][mperm[ii]] = (mperm[(ii + oinc) % mperm.length] - mperm[(ii + 1) % mperm.length] + 2 * this.orbitOrientations[setnum]) % this.orbitOrientations[setnum];
          }
        }
      }
    }
    let lastId = new PGOrbit(iota(24), zeros(24), 1);
    for (let ii = 0;ii < this.cubieSetNames.length; ii++) {
      if (setmoves && !setmoves[ii]) {
        continue;
      }
      if (this.orbitOrientations[ii] === 1 || this.options.fixedOrientation) {
        if (perms[ii] === iota(lastId.perm.length)) {
          if (perms[ii] !== lastId.perm) {
            lastId = new PGOrbit(perms[ii], oris[ii], 1);
          }
          moveorbits.push(lastId);
        } else {
          moveorbits.push(new PGOrbit(perms[ii], oris[ii], 1));
        }
      } else {
        const no = new Array(oris[ii].length);
        for (let jj = 0;jj < perms[ii].length; jj++) {
          no[jj] = oris[ii][perms[ii][jj]];
        }
        moveorbits.push(new PGOrbit(perms[ii], no, this.orbitOrientations[ii]));
      }
    }
    let mv = new PGTransform(moveorbits);
    if (amount !== 1) {
      mv = mv.mulScalar(amount);
    }
    return mv;
  }
  omitSet(name) {
    for (const excludedSet of this.options.excludeOrbits) {
      if (excludedSet === name) {
        return true;
      }
    }
    return false;
  }
  diffmvsets(a, b, slices, neg) {
    for (let i = 0;i < a.length; i += 2) {
      let found = false;
      for (let j = 0;!found && j < b.length; j += 2) {
        if (neg) {
          if (a[i][0] + b[j][1] === slices && a[i][1] + b[j][0] === slices && a[i + 1] === b[j + 1]) {
            found = true;
          }
        } else {
          if (a[i][0] === b[j][0] && a[i][1] === b[j][1] && a[i + 1] === b[j + 1]) {
            found = true;
          }
        }
      }
      if (!found) {
        return true;
      }
    }
    return false;
  }
  getOrbitsDef(fortwisty, includemoves = true) {
    const setmoves = [];
    if (fortwisty) {
      for (let i = 0;i < this.cubieSetNames.length; i++) {
        setmoves.push(1);
      }
    }
    const setnames = [];
    const setdefs = [];
    const mps = [];
    const addrot = [];
    for (let k = 0;k < this.movePlaneSets.length; k++) {
      const moveset = this.getmovesets(k);
      mps.push(moveset);
      if (this.options.addRotations) {
        addrot.push(1);
      } else {
        addrot.push(0);
      }
    }
    const hasrotation = [];
    for (let k = 0;k < this.movePlaneSets.length; k++) {
      const slices = this.movePlaneSets[k].length;
      let sawone = false;
      const moveset = mps[k];
      for (let i = 0;i < moveset.length; i += 2) {
        if (moveset[i][0] === 0 && moveset[i][1] === slices) {
          sawone = true;
        }
      }
      hasrotation[k] = sawone;
    }
    if (this.options.addRotations && (this.options.moveList || this.options.fixedPieceType !== null)) {
      for (let i = 0;i < this.moveRotations.length; i++) {
        addrot[i] = 0;
      }
      for (let k = 0;k < this.movePlaneSets.length; k++) {
        if (hasrotation[k]) {
          addrot[k] = 3;
          continue;
        }
        for (let i = 0;i < this.moveRotations.length; i++) {
          let nn = this.movePlaneNormals[k];
          for (let ii = 1;ii * 2 <= this.movesetorders[i]; ii++) {
            nn = nn.rotatepoint(this.moveRotations[i][0]);
            if (addrot[i] & ii) {
              continue;
            }
            let found = -1;
            let neg = false;
            for (let j = 0;j < this.movePlaneNormals.length; j++) {
              if (nn.dist(this.movePlaneNormals[j]) < eps3) {
                found = j;
                break;
              } else if (nn.dist(this.movePlaneNormals[j].smul(-1)) < eps3) {
                found = j;
                neg = true;
                break;
              }
            }
            if (found < 0) {
              throw Error("Could not find rotation");
            }
            const cmp = mps[found];
            if (cmp.length !== mps[k].length || this.movePlaneSets[k].length !== this.movePlaneSets[found].length || this.diffmvsets(cmp, mps[k], this.movePlaneSets[found].length, neg)) {
              addrot[i] |= ii;
            }
          }
        }
      }
      for (let i = 0;i < this.moveRotations.length; i++) {
        if (addrot[i] === 0) {
          addrot[i] = 1;
        } else if (addrot[i] === 1) {
          if (this.movesetorders[i] > 3) {
            addrot[i] = 2;
          } else {
            addrot[i] = 0;
          }
        } else if (addrot[i] === 3) {
          addrot[i] = 0;
        } else {
          throw Error("Impossible addrot val");
        }
      }
    }
    for (let k = 0;k < this.movePlaneSets.length; k++) {
      if (addrot[k] !== 0 && !hasrotation[k]) {
        mps[k].push([0, this.movePlaneSets[k].length]);
        mps[k].push(addrot[k]);
      }
    }
    for (let k = 0;k < this.movePlaneSets.length; k++) {
      const moveset = mps[k];
      const movesetorder = this.movesetorders[k];
      for (let i = 0;i < moveset.length; i += 2) {
        for (let j = 0;j < i; j += 2) {
          if (moveset[i][0] === moveset[j][0] && moveset[i][1] === moveset[j][1]) {
            throw Error("Redundant moves in moveset.");
          }
        }
      }
      const allbits = [];
      for (let i = 0;i < moveset.length; i += 2) {
        for (let j = moveset[i][0];j <= moveset[i][1]; j++) {
          allbits[j] = 1;
        }
      }
      const axiscmoves = this.cmovesBySlice[k];
      for (let i = 0;i < axiscmoves.length; i++) {
        if (allbits[i] !== 1) {
          continue;
        }
        const slicecmoves = axiscmoves[i];
        for (let j = 0;j < slicecmoves.length; j += 2 * movesetorder) {
          if (this.skipcubie(slicecmoves[j])) {
            continue;
          }
          const ind = this.cubieSetNums[slicecmoves[j]];
          setmoves[ind] = 1;
        }
      }
    }
    for (let i = 0;i < this.cubieSetNames.length; i++) {
      if (!setmoves[i]) {
        continue;
      }
      if (this.omitSet(this.cubieSetNames[i])) {
        setmoves[i] = 0;
        continue;
      }
      setnames.push(this.cubieSetNames[i]);
      setdefs.push(new PGOrbitDef(this.cubieOrbitSizes[i], this.options.fixedOrientation ? 1 : this.orbitOrientations[i]));
    }
    const solved = [];
    for (let i = 0;i < this.cubieSetNames.length; i++) {
      if (!setmoves[i]) {
        continue;
      }
      if (this.omitSet(this.cubieSetNames[i])) {
        continue;
      }
      const p = Array(this.cubieOrbitSizes[i]).fill(-1);
      const o = [];
      for (let j = 0;j < this.cubieOrbitSizes[i]; j++) {
        if (fortwisty) {
          p[j] = j;
        } else {
          const cubie = this.cubieSetCubies[i][j];
          p[this.cubieOrdNums[cubie]] = this.cubieValueMap[cubie];
        }
        o.push(0);
      }
      solved.push(new PGOrbit(p, o, this.options.fixedOrientation ? 1 : this.orbitOrientations[i]));
    }
    const movenames = [];
    const forcenames = [];
    const moves = [];
    const isrots = [];
    if (includemoves) {
      for (let k = 0;k < this.movePlaneSets.length; k++) {
        const moveplaneset = this.movePlaneSets[k];
        const slices = moveplaneset.length;
        const moveset = mps[k];
        const movesetgeo = this.movesetgeos[k];
        for (let i = 0;i < moveset.length; i += 2) {
          const movebits = moveset[i];
          let nameoverride;
          let inverted = false;
          if (this.parsedMoveList !== undefined) {
            for (const parsedmove of this.parsedMoveList) {
              if (parsedmove[1] !== k) {
                continue;
              }
              let r2 = [];
              if (parsedmove[4]) {
                r2 = [parsedmove[2], parsedmove[3]];
              } else {
                r2 = [slices - parsedmove[3], slices - parsedmove[2]];
              }
              if (r2[0] === movebits[0] && r2[1] === movebits[1]) {
                nameoverride = parsedmove[0];
                inverted = !parsedmove[4];
              }
            }
          }
          if (nameoverride) {
            movenames.push(nameoverride);
            forcenames.push(true);
          } else {
            const mna = getmovename(movesetgeo, movebits, slices);
            inverted = mna[1];
            const movename = mna[0];
            if (moveset[i + 1] === 1) {
              movenames.push(movename);
            } else {
              movenames.push(movename + moveset[i + 1]);
            }
            forcenames.push(false);
          }
          isrots.push(movebits[0] === 0 && movebits[1] === slices);
          const mv = this.getMoveFromBits(movebits, moveset[i + 1], inverted, this.cmovesBySlice[k], setmoves, this.movesetorders[k]);
          moves.push(mv);
        }
      }
    }
    let r = new PGOrbitsDef(setnames, setdefs, new VisibleState(solved), movenames, moves, isrots, forcenames);
    if (this.options.optimizeOrbits) {
      r = r.optimize();
    }
    if (this.options.scrambleAmount !== 0) {
      r.scramble(this.options.scrambleAmount);
    }
    return r;
  }
  getScramble(n = 0) {
    const od = this.getOrbitsDef(false);
    return od.toKTransformationData(od.getScrambleTransformation(n));
  }
  getMovesAsPerms() {
    return this.getOrbitsDef(false).moveops.map((_) => _.toPerm());
  }
  showcanon(disp) {
    showcanon(this.getOrbitsDef(false), disp);
  }
  getsolved() {
    const r = [];
    for (let i = 0;i < this.baseFaceCount; i++) {
      for (let j = 0;j < this.stickersPerFace; j++) {
        r.push(i);
      }
    }
    return new Perm(r);
  }
  getOrientationRotation(desiredRotation) {
    const [feature1name, [x1, y1, z1]] = desiredRotation[0];
    const direction1 = new Quat(0, x1, -y1, z1);
    const [feature2name, [x2, y2, z2]] = desiredRotation[1];
    const direction2 = new Quat(0, x2, -y2, z2);
    let feature1 = null;
    let feature2 = null;
    const feature1geoname = this.swizzler.unswizzle(feature1name);
    const feature2geoname = this.swizzler.unswizzle(feature2name);
    for (const gn of this.geometryNormals) {
      if (feature1geoname === gn[1]) {
        feature1 = gn[0];
      }
      if (feature2geoname === gn[1]) {
        feature2 = gn[0];
      }
    }
    if (!feature1) {
      throw Error(`Could not find feature ${feature1name}`);
    }
    if (!feature2) {
      throw Error(`Could not find feature ${feature2name}`);
    }
    const r1 = feature1.pointrotation(direction1);
    const feature2rot = feature2.rotatepoint(r1);
    const r2 = feature2rot.unproject(direction1).pointrotation(direction2.unproject(direction1));
    return r2.mul(r1);
  }
  getInitial3DRotation() {
    const basefacecount = this.baseFaceCount;
    let orientationDescription = null;
    if (this.options.puzzleOrientation) {
      orientationDescription = this.options.puzzleOrientation;
    } else if (this.options.puzzleOrientations) {
      orientationDescription = this.options.puzzleOrientations[basefacecount];
    }
    if (!orientationDescription) {
      orientationDescription = defaultOrientations()[basefacecount];
    }
    if (!orientationDescription) {
      throw Error("No default orientation?");
    }
    return this.getOrientationRotation(orientationDescription);
  }
  generate2dmapping(w = 800, h = 500, trim = 10, threed = false, twodshrink = 0.92) {
    w -= 2 * trim;
    h -= 2 * trim;
    function extendedges(a, n) {
      let dx = a[1][0] - a[0][0];
      let dy = a[1][1] - a[0][1];
      const ang = 2 * Math.PI / n;
      const cosa = Math.cos(ang);
      const sina = Math.sin(ang);
      for (let i = 2;i < n; i++) {
        const ndx = dx * cosa + dy * sina;
        dy = dy * cosa - dx * sina;
        dx = ndx;
        a.push([a[i - 1][0] + dx, a[i - 1][1] + dy]);
      }
    }
    this.genperms();
    const boundarygeo = this.getboundarygeometry();
    const face0 = boundarygeo.facenames[0][0];
    const polyn = face0.length;
    const net = this.net;
    if (net === null) {
      throw Error("No net?");
    }
    const edges2 = {};
    let minx = 0;
    let miny = 0;
    let maxx = 1;
    let maxy = 0;
    edges2[net[0][0]] = [
      [1, 0],
      [0, 0]
    ];
    extendedges(edges2[net[0][0]], polyn);
    for (const neti of net) {
      const f0 = neti[0];
      if (!edges2[f0]) {
        throw Error("Bad edge description; first edge not connected.");
      }
      for (let j = 1;j < neti.length; j++) {
        const f1 = neti[j];
        if (f1 === "" || edges2[f1]) {
          continue;
        }
        edges2[f1] = [edges2[f0][j % polyn], edges2[f0][(j + polyn - 1) % polyn]];
        extendedges(edges2[f1], polyn);
      }
    }
    for (const f in edges2) {
      const es = edges2[f];
      for (const esi of es) {
        minx = Math.min(minx, esi[0]);
        maxx = Math.max(maxx, esi[0]);
        miny = Math.min(miny, esi[1]);
        maxy = Math.max(maxy, esi[1]);
      }
    }
    const sc = Math.min(w / (maxx - minx), h / (maxy - miny));
    const xoff = 0.5 * (w - sc * (maxx + minx));
    const yoff = 0.5 * (h - sc * (maxy + miny));
    const geos = {};
    const bg = this.getboundarygeometry();
    const edges22 = {};
    const initv = [
      [sc + xoff, yoff],
      [xoff, yoff]
    ];
    edges22[net[0][0]] = initv;
    extendedges(edges22[net[0][0]], polyn);
    geos[this.faceNames[0][1]] = this.project2d(0, 0, [
      new Quat(0, initv[0][0], initv[0][1], 0),
      new Quat(0, initv[1][0], initv[1][1], 0)
    ]);
    const connectat = [];
    connectat[0] = 0;
    for (const neti of net) {
      const f0 = neti[0];
      if (!edges22[f0]) {
        throw Error("Bad edge description; first edge not connected.");
      }
      let gfi = -1;
      for (let j = 0;j < bg.facenames.length; j++) {
        if (f0 === bg.facenames[j][1]) {
          gfi = j;
          break;
        }
      }
      if (gfi < 0) {
        throw Error(`Could not find first face name ${f0}`);
      }
      const thisface = bg.facenames[gfi][0];
      for (let j = 1;j < neti.length; j++) {
        const f1 = neti[j];
        if (f1 === "" || edges22[f1]) {
          continue;
        }
        edges22[f1] = [
          edges22[f0][j % polyn],
          edges22[f0][(j + polyn - 1) % polyn]
        ];
        extendedges(edges22[f1], polyn);
        const caf0 = connectat[gfi];
        const mp = thisface[(caf0 + j) % polyn].sum(thisface[(caf0 + j + polyn - 1) % polyn]).smul(0.5);
        const epi = findelement(bg.edgenames, mp);
        const edgename = bg.edgenames[epi][1];
        const el = splitByFaceNames(edgename, this.faceNames);
        const gf1 = el[f0 === el[0] ? 1 : 0];
        let gf1i = -1;
        for (let k = 0;k < bg.facenames.length; k++) {
          if (gf1 === bg.facenames[k][1]) {
            gf1i = k;
            break;
          }
        }
        if (gf1i < 0) {
          throw Error("Could not find second face name");
        }
        const otherface = bg.facenames[gf1i][0];
        for (let k = 0;k < otherface.length; k++) {
          const mp2 = otherface[k].sum(otherface[(k + 1) % polyn]).smul(0.5);
          if (mp2.dist(mp) <= eps3) {
            const p1 = edges22[f0][(j + polyn - 1) % polyn];
            const p2 = edges22[f0][j % polyn];
            connectat[gf1i] = k;
            geos[gf1] = this.project2d(gf1i, k, [
              new Quat(0, p2[0], p2[1], 0),
              new Quat(0, p1[0], p1[1], 0)
            ]);
            break;
          }
        }
      }
    }
    let hix = 0;
    let hiy = 0;
    const rot = this.getInitial3DRotation();
    for (let face of this.faces) {
      if (threed) {
        face = face.rotate(rot);
      }
      for (let j = 0;j < face.length; j++) {
        hix = Math.max(hix, Math.abs(face.get(j).b));
        hiy = Math.max(hiy, Math.abs(face.get(j).c));
      }
    }
    const sc2 = Math.min(h / hiy / 2, (w - trim) / hix / 4);
    const mappt2d = (fn, q) => {
      if (threed) {
        q = q.rotatepoint(rot);
        const xoff2 = 0.5 * trim + 0.25 * w;
        const xmul = this.basePlanes[fn].rotateplane(rot).d < 0 ? 1 : -1;
        return [
          trim + w * 0.5 + xmul * (xoff2 - q.b * sc2),
          trim + h * 0.5 + q.c * sc2
        ];
      } else {
        const g = geos[this.faceNames[fn][1]];
        return [
          trim + twodshrink * q.dot(g[0]) + g[2].b,
          trim + h - twodshrink * q.dot(g[1]) - g[2].c
        ];
      }
    };
    return mappt2d;
  }
  generatesvg(w = 800, h = 500, trim = 10, threed = false) {
    const mappt2d = this.generate2dmapping(w, h, trim, threed);
    function drawedges(id, pts, color) {
      return `<polygon id="${id}" class="sticker" style="fill: ${color}" points="${pts.map((p) => `${p[0]} ${p[1]}`).join(" ")}"/>
`;
    }
    const pos = this.getsolved();
    const colormap = [];
    const facegeo = [];
    for (let i = 0;i < this.baseFaceCount; i++) {
      colormap[i] = this.colors[this.faceNames[i][1]];
    }
    for (let i = 0;i < this.faces.length; i++) {
      const face = this.faces[i];
      const facenum = Math.floor(i / this.stickersPerFace);
      const fg = [];
      for (let j = 0;j < face.length; j++) {
        fg.push(mappt2d(facenum, face.get(j)));
      }
      facegeo.push(fg);
    }
    const svg = [];
    for (let j = 0;j < this.baseFaceCount; j++) {
      svg.push("<g>");
      svg.push(`<title>${this.faceNames[j][1]}</title>
`);
      for (let ii = 0;ii < this.stickersPerFace; ii++) {
        const i = j * this.stickersPerFace + ii;
        const cubie = this.faceToCubie[i];
        const cubieori = this.faceToCubieOrd[i];
        const cubiesetnum = this.cubieSetNums[cubie];
        const cubieord = this.cubieOrdNums[cubie];
        const color = this.graybyori(cubie) ? "#808080" : colormap[pos.p[i]];
        let id = `${this.cubieSetNames[cubiesetnum]}-l${cubieord}-o${cubieori}`;
        svg.push(drawedges(id, facegeo[i], color));
        if (this.duplicatedFaces[i]) {
          for (let jj = 1;jj < this.duplicatedFaces[i]; jj++) {
            id = `${this.cubieSetNames[cubiesetnum]}-l${cubieord}-o${jj}`;
            svg.push(drawedges(id, facegeo[i], color));
          }
        }
      }
      svg.push("</g>");
    }
    const html = `<svg id="svg" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 800 500">
<style type="text/css"><![CDATA[.sticker { stroke: #000000; stroke-width: 1px; }]]></style>
${svg.join("")}</svg>`;
    return html;
  }
  get3d(options) {
    const stickers = [];
    const rot = this.getInitial3DRotation();
    const faces = [];
    const maxdist = 0.52 * this.baseFaces[0].get(0).len();
    for (let i = 0;i < this.baseFaces.length; i++) {
      const coords = this.baseFaces[i].rotate(rot);
      const name = this.faceNames[i][1];
      faces.push({ coords: toFaceCoords(coords, maxdist), name });
    }
    for (let i = 0;i < this.faces.length; i++) {
      const facenum = Math.floor(i / this.stickersPerFace);
      const cubie = this.faceToCubie[i];
      const cubieori = this.faceToCubieOrd[i];
      const cubiesetnum = this.cubieSetNums[cubie];
      const cubieord = this.cubieOrdNums[cubie];
      let color = this.graybyori(cubie) ? options?.darkIgnoredOrbits ? "#222222" : "#808080" : this.colors[this.faceNames[facenum][1]];
      if (options?.stickerColors) {
        color = options.stickerColors[i];
      }
      const coords = this.faces[i].rotate(rot);
      stickers.push({
        coords: toFaceCoords(coords, maxdist),
        color,
        orbit: this.cubieSetNames[cubiesetnum],
        ord: cubieord,
        ori: cubieori,
        face: facenum
      });
      let fcoords = coords;
      if (this.duplicatedFaces[i]) {
        const rotdist = fcoords.length / this.duplicatedFaces[i];
        for (let jj = 1;jj < this.duplicatedFaces[i]; jj++) {
          for (let k = 0;k < rotdist; k++) {
            fcoords = fcoords.rotateforward();
          }
          stickers.push({
            coords: toFaceCoords(fcoords, maxdist),
            color,
            orbit: this.cubieSetNames[cubiesetnum],
            ord: cubieord,
            ori: jj,
            face: facenum,
            isDup: true
          });
        }
      }
    }
    const grips = [];
    for (let i = 0;i < this.movesetgeos.length; i++) {
      const msg = this.movesetgeos[i];
      const order = this.movesetorders[i];
      for (const gn of this.geometryNormals) {
        if (msg[0] === gn[1] && msg[1] === gn[2]) {
          grips.push({
            coordinates: toCoords(gn[0].rotatepoint(rot), 1),
            quantumMove: new Move(msg[0]),
            order
          });
          grips.push({
            coordinates: toCoords(gn[0].rotatepoint(rot).smul(-1), 1),
            quantumMove: new Move(msg[2]),
            order
          });
        }
      }
    }
    const twodmapper = this.generate2dmapping(2880, 2160, 0, false, 1);
    const g = (() => {
      const irot = rot.invrot();
      return (facenum, coords) => {
        let q = new Quat(0, coords[0] * maxdist, -coords[1] * maxdist, coords[2] * maxdist);
        q = q.rotatepoint(irot);
        const x = twodmapper(facenum, q);
        x[0] /= 2880;
        x[1] = 1 - x[1] / 2160;
        return x;
      };
    })().bind(this);
    return {
      stickers,
      faces,
      axis: grips,
      unswizzle: this.unswizzle.bind(this),
      notationMapper: this.notationMapper,
      textureMapper: { getuv: g }
    };
  }
  getGeoNormal(geoname) {
    const rot = this.getInitial3DRotation();
    const grip = this.swizzler.unswizzle(geoname);
    for (const gn of this.geometryNormals) {
      if (grip === gn[1]) {
        const r = toCoords(gn[0].rotatepoint(rot), 1);
        if (Math.abs(r[0]) < eps3 && Math.abs(r[2]) < eps3) {
          r[0] = 0;
          r[2] = 0.000001;
        }
        return r;
      }
    }
    return;
  }
  getfaceindex(facenum) {
    const divid = this.stickersPerFace;
    return Math.floor(facenum / divid);
  }
  textForTwizzleExplorer() {
    return `Faces ${this.basePlaneRotations.length}
Stickers per face ${this.stickersPerFace}
Short edge ${this.shortestEdge}
Cubies ${this.cubies.length}
Edge distance ${this.edgeDistance}
Vertex distance ${this.vertexDistance}`;
  }
  writeSchreierSims(tw) {
    const os = this.getOrbitsDef(false);
    const as = os.reassemblySize();
    tw(`Reassembly size is ${as}`);
    const ss = schreierSims(this.getMovesAsPerms(), tw);
    const r = as / ss;
    tw(`Ratio is ${r}`);
  }
}, PGNotation = class {
  constructor(pg, od) {
    this.pg = pg;
    this.orbitNames = od.orbitnames;
  }
  orbitNames;
  lookupMove(move) {
    const mv = this.pg.parseMove(move);
    if (this.pg.parsedMoveList) {
      let found = false;
      for (const parsedmove of this.pg.parsedMoveList) {
        if (parsedmove[1] === mv[1] && parsedmove[2] === mv[2] && parsedmove[3] === mv[3] && parsedmove[4] === mv[4]) {
          found = true;
        }
      }
      if (!found) {
        return null;
      }
    }
    let bits = [mv[2], mv[3]];
    if (!mv[4]) {
      const slices = this.pg.movePlaneSets[mv[1]].length;
      bits = [slices - mv[3], slices - mv[2]];
    }
    const pgmv = this.pg.getMoveFromBits(bits, mv[5], !mv[4], this.pg.cmovesBySlice[mv[1]], undefined, this.pg.movesetorders[mv[1]]);
    const r = PGOrbitsDef.transformToKTransformationData(this.orbitNames, pgmv);
    return r;
  }
  remapKPuzzleDefinition(kpuzzleDefinition) {
    return remapKPuzzleDefinition(kpuzzleDefinition, this.pg.notationMapper);
  }
}, PuzzleGeometryFullOptions = class {
  verbosity = 0;
  allMoves = false;
  outerBlockMoves = false;
  vertexMoves = false;
  addRotations = false;
  moveList = null;
  fixedOrientation = false;
  fixedPieceType = null;
  orientCenters = false;
  includeCornerOrbits = true;
  includeCenterOrbits = true;
  includeEdgeOrbits = true;
  excludeOrbits = [];
  optimizeOrbits = false;
  grayCorners = false;
  grayCenters = false;
  grayEdges = false;
  puzzleOrientation = null;
  puzzleOrientations = null;
  scrambleAmount = 0;
  constructor(options = {}) {
    Object.assign(this, options);
  }
};
var init_puzzle_geometry = __esm(() => {
  init_chunk_SWKNZGJF();
  pyraminxFamilyMap = {
    U: "frl",
    L: "fld",
    R: "fdr",
    B: "dlr",
    u: "FRL",
    l: "FLD",
    r: "FDR",
    b: "DLR",
    Uv: "FRLv",
    Lv: "FLDv",
    Rv: "FDRv",
    Bv: "DLRv",
    D: "D",
    F: "F",
    BL: "L",
    BR: "R"
  };
  tetraminxFamilyMap = {
    U: "FRL",
    L: "FLD",
    R: "FDR",
    B: "DLR",
    u: "frl",
    l: "fld",
    r: "fdr",
    b: "dlr",
    Uv: "FRLv",
    Lv: "FLDv",
    Rv: "FDRv",
    Bv: "DLRv",
    D: "D",
    F: "F",
    BL: "L",
    BR: "R",
    d: "d",
    f: "f",
    bl: "l",
    br: "r"
  };
  pyraminxFamilyMapWCA = {
    U: "FRL",
    L: "FLD",
    R: "FDR",
    B: "DLR"
  };
  pyraminxExternalQuantumY = new QuantumMove("y");
  pyraminxInternalQuantumY = new QuantumMove("Dv");
  TetraminxNotationMapper = class extends PyraminxNotationMapper {
    wcaHack = true;
    constructor(child) {
      super(child);
      this.map = tetraminxFamilyMap;
    }
  };
  skewbFamilyMap = {
    U: "UBL",
    UL: "ULF",
    F: "UFR",
    UR: "URB",
    B: "DBL",
    D: "DFR",
    L: "DLF",
    R: "DRB",
    Uv: "UBLv",
    ULv: "ULFv",
    Fv: "UFRv",
    URv: "URBv",
    Bv: "DBLv",
    Dv: "DFRv",
    Lv: "DLFv",
    Rv: "DRBv"
  };
  skewbExternalQuantumX = new QuantumMove("x");
  skewbInternalQuantumX = new QuantumMove("Rv");
  skewbInternalQuantumXPrime = new QuantumMove("Lv");
  skewbExternalQuantumY = new QuantumMove("y");
  skewbInternalQuantumY = new QuantumMove("Uv");
  skewbInternalQuantumYPrime = new QuantumMove("Dv");
  skewbExternalQuantumZ = new QuantumMove("z");
  skewbInternalQuantumZ = new QuantumMove("Fv");
  skewbInternalQuantumZPrime = new QuantumMove("Bv");
  zeroCache = [];
  iotaCache = [];
  PGOrbit = class _PGOrbit {
    constructor(perm, ori, orimod) {
      this.perm = perm;
      this.ori = ori;
      this.orimod = orimod;
    }
    static ktransformationCache = [];
    static e(n, mod) {
      return new _PGOrbit(iota(n), zeros(n), mod);
    }
    mul(b) {
      const n = this.perm.length;
      const newPerm = new Array(n);
      if (this.orimod === 1) {
        for (let i = 0;i < n; i++) {
          newPerm[i] = this.perm[b.perm[i]];
        }
        return new _PGOrbit(newPerm, this.ori, this.orimod);
      } else {
        const newOri = new Array(n);
        for (let i = 0;i < n; i++) {
          newPerm[i] = this.perm[b.perm[i]];
          newOri[i] = (this.ori[b.perm[i]] + b.ori[i]) % this.orimod;
        }
        return new _PGOrbit(newPerm, newOri, this.orimod);
      }
    }
    inv() {
      const n = this.perm.length;
      const newPerm = new Array(n);
      const newOri = new Array(n);
      for (let i = 0;i < n; i++) {
        newPerm[this.perm[i]] = i;
        newOri[this.perm[i]] = (this.orimod - this.ori[i]) % this.orimod;
      }
      return new _PGOrbit(newPerm, newOri, this.orimod);
    }
    equal(b) {
      const n = this.perm.length;
      for (let i = 0;i < n; i++) {
        if (this.perm[i] !== b.perm[i] || this.ori[i] !== b.ori[i]) {
          return false;
        }
      }
      return true;
    }
    killOri() {
      const n = this.perm.length;
      for (let i = 0;i < n; i++) {
        this.ori[i] = 0;
      }
      this.orimod = 1;
      return this;
    }
    toPerm() {
      const o = this.orimod;
      if (o === 1) {
        return new Perm(this.perm);
      }
      const n = this.perm.length;
      const newPerm = new Array(n * o);
      for (let i = 0;i < n; i++) {
        for (let j = 0;j < o; j++) {
          newPerm[i * o + j] = o * this.perm[i] + (this.ori[i] + j) % o;
        }
      }
      return new Perm(newPerm);
    }
    identicalPieces() {
      const done = [];
      const n = this.perm.length;
      const r = [];
      for (let i = 0;i < n; i++) {
        const v = this.perm[i];
        if (done[v] === undefined) {
          const s = [i];
          done[v] = true;
          for (let j = i + 1;j < n; j++) {
            if (this.perm[j] === v) {
              s.push(j);
            }
          }
          r.push(s);
        }
      }
      return r;
    }
    order() {
      return this.toPerm().order();
    }
    isIdentity() {
      const n = this.perm.length;
      if (this.perm === iota(n) && this.ori === zeros(n)) {
        return true;
      }
      for (let i = 0;i < n; i++) {
        if (this.perm[i] !== i || this.ori[i] !== 0) {
          return false;
        }
      }
      return true;
    }
    zeroOris() {
      const n = this.perm.length;
      if (this.ori === zeros(n)) {
        return true;
      }
      for (let i = 0;i < n; i++) {
        if (this.ori[i] !== 0) {
          return false;
        }
      }
      return true;
    }
    remap(no, on, nv) {
      const newPerm = new Array(nv);
      const newOri = new Array(nv);
      for (let i = 0;i < nv; i++) {
        newPerm[i] = on[this.perm[no[i]]];
        newOri[i] = this.ori[no[i]];
      }
      return new _PGOrbit(newPerm, newOri, this.orimod);
    }
    remapVS(no, nv) {
      const newPerm = new Array(nv);
      const newOri = new Array(nv);
      let nextNew = 0;
      const reassign = [];
      for (let i = 0;i < nv; i++) {
        const ov = this.perm[no[i]];
        if (reassign[ov] === undefined) {
          reassign[ov] = nextNew++;
        }
        newPerm[i] = reassign[ov];
        newOri[i] = this.ori[no[i]];
      }
      return new _PGOrbit(newPerm, newOri, this.orimod);
    }
    appendDefinition(result, name, useVS, concise = true) {
      if (concise && this.isIdentity()) {
        return;
      }
      result.push(name);
      result.push(this.perm.map((_) => _ + 1).join(" "));
      if (!this.zeroOris()) {
        if (useVS) {
          const newori = new Array(this.ori.length);
          for (let i = 0;i < newori.length; i++) {
            newori[this.perm[i]] = this.ori[i];
          }
          result.push(newori.join(" "));
        } else {
          result.push(this.ori.join(" "));
        }
      }
    }
    toKTransformationOrbitData() {
      const n = this.perm.length;
      if (this.isIdentity()) {
        if (!_PGOrbit.ktransformationCache[n]) {
          _PGOrbit.ktransformationCache[n] = {
            permutation: iota(n),
            orientationDelta: zeros(n)
          };
        }
        return _PGOrbit.ktransformationCache[n];
      } else {
        return { permutation: this.perm, orientationDelta: this.ori };
      }
    }
    toKPatternOrbitData() {
      const n = this.perm.length;
      return {
        pieces: this.perm,
        orientation: this.ori,
        orientationMod: zeros(n)
      };
    }
  };
  PGTransform = class _PGTransform extends PGTransformBase {
    mul(b) {
      return new _PGTransform(this.internalMul(b));
    }
    mulScalar(n) {
      if (n === 0) {
        return this.e();
      }
      let t = this;
      if (n < 0) {
        t = t.inv();
        n = -n;
      }
      while ((n & 1) === 0) {
        t = t.mul(t);
        n >>= 1;
      }
      if (n === 1) {
        return t;
      }
      let s = t;
      let r = this.e();
      while (n > 0) {
        if (n & 1) {
          r = r.mul(s);
        }
        if (n > 1) {
          s = s.mul(s);
        }
        n >>= 1;
      }
      return r;
    }
    inv() {
      return new _PGTransform(this.internalInv());
    }
    e() {
      return new _PGTransform(this.orbits.map((_) => PGOrbit.e(_.perm.length, _.orimod)));
    }
  };
  VisibleState = class _VisibleState extends PGTransformBase {
    mul(b) {
      return new _VisibleState(this.internalMul(b));
    }
  };
  PGPuzzles = {
    "2x2x2": "c f 0",
    "3x3x3": "c f 0.333333333333333",
    "4x4x4": "c f 0.5 f 0",
    "5x5x5": "c f 0.6 f 0.2",
    "6x6x6": "c f 0.666666666666667 f 0.333333333333333 f 0",
    "7x7x7": "c f 0.714285714285714 f 0.428571428571429 f 0.142857142857143",
    "8x8x8": "c f 0.75 f 0.5 f 0.25 f 0",
    "9x9x9": "c f 0.777777777777778 f 0.555555555555556 f 0.333333333333333 f 0.111111111111111",
    "10x10x10": "c f 0.8 f 0.6 f 0.4 f 0.2 f 0",
    "11x11x11": "c f 0.818181818181818 f 0.636363636363636 f 0.454545454545455 f 0.272727272727273 f 0.0909090909090909",
    "12x12x12": "c f 0.833333333333333 f 0.666666666666667 f 0.5 f 0.333333333333333 f 0.166666666666667 f 0",
    "13x13x13": "c f 0.846153846153846 f 0.692307692307692 f 0.538461538461538 f 0.384615384615385 f 0.230769230769231 f 0.0769230769230769",
    "20x20x20": "c f 0 f .1 f .2 f .3 f .4 f .5 f .6 f .7 f .8 f .9",
    "30x30x30": "c f 0 f .066667 f .133333 f .2 f .266667 f .333333 f .4 f .466667 f .533333 f .6 f .666667 f .733333 f .8 f .866667 f .933333",
    "40x40x40": "c f 0 f .05 f .1 f .15 f .2 f .25 f .3 f .35 f .4 f .45 f .5 f .55 f .6 f .65 f .7 f .75 f .8 f .85 f .9 f .95",
    skewb: "c v 0",
    "master skewb": "c v 0.275",
    "professor skewb": "c v 0 v 0.38",
    "compy cube": "c v 0.915641442663986",
    helicopter: "c e 0.707106781186547",
    "curvy copter": "c e 0.83",
    dino: "c v 0.577350269189626",
    "little chop": "c e 0",
    pyramorphix: "t e 0",
    mastermorphix: "t e 0.346184634065199",
    pyraminx: "t v 0.333333333333333 v 1.66666666666667",
    tetraminx: "t v 0.333333333333333",
    "master pyraminx": "t v 0 v 1 v 2",
    "master tetraminx": "t v 0 v 1",
    "professor pyraminx": "t v -0.2 v 0.6 v 1.4 v 2.2",
    "professor tetraminx": "t v -0.2 v 0.6 v 1.4",
    "royal pyraminx": "t v -0.333333333333333 v 0.333333333333333 v 1 v 1.66666666666667 v 2.33333333333333",
    "royal tetraminx": "t v -0.333333333333333 v 0.333333333333333 v 1 v 1.66666666666667",
    "emperor pyraminx": "t v -0.428571428571429 v 0.142857142857143 v 0.714285714285714 v 1.28571428571429 v 1.85714285714286 v 2.42857142857143",
    "emperor tetraminx": "t v -0.428571428571429 v 0.142857142857143 v 0.714285714285714 v 1.28571428571429 v 1.85714285714286",
    "Jing pyraminx": "t f 0",
    "master pyramorphix": "t e 0.866025403784437",
    megaminx: "d f 0.7",
    gigaminx: "d f 0.64 f 0.82",
    teraminx: "d f 0.64 f 0.76 f 0.88",
    petaminx: "d f 0.64 f 0.73 f 0.82 f 0.91",
    examinx: "d f 0.64 f 0.712 f 0.784 f 0.856 f 0.928",
    zetaminx: "d f 0.64 f 0.7 f 0.76 f 0.82 f 0.88 f 0.94",
    yottaminx: "d f 0.64 f 0.6914 f 0.7429 f 0.7943 f 0.8457 f 0.8971 f 0.9486",
    pentultimate: "d f 0",
    "master pentultimate": "d f 0.1",
    "elite pentultimate": "d f 0 f 0.145905",
    starminx: "d v 0.937962370425399",
    "starminx 2": "d f 0.23606797749979",
    "pyraminx crystal": "d f 0.447213595499989",
    chopasaurus: "d v 0",
    "big chop": "d e 0",
    "skewb diamond": "o f 0",
    FTO: "o f 0.333333333333333",
    "master FTO": "o f 0.5 f 0",
    "Christopher's jewel": "o v 0.577350269189626",
    octastar: "o e 0",
    "Trajber's octahedron": "o v 0.433012701892219",
    "radio chop": "i f 0",
    icosamate: "i v 0",
    "Regular Astrominx": "i v 0.18759247376021",
    "Regular Astrominx + Big Chop": "i v 0.18759247376021 e 0",
    Redicosahedron: "i v 0.794654472291766",
    "Redicosahedron with centers": "i v 0.84",
    Icosaminx: "i v 0.73",
    "Eitan's star": "i f 0.61803398874989",
    "2x2x2 + dino": "c f 0 v 0.577350269189626",
    "2x2x2 + little chop": "c f 0 e 0",
    "dino + little chop": "c v 0.577350269189626 e 0",
    "2x2x2 + dino + little chop": "c f 0 v 0.577350269189626 e 0",
    "megaminx + chopasaurus": "d f 0.61803398875 v 0",
    "starminx combo": "d f 0.23606797749979 v 0.937962370425399"
  };
  orientationDefaults = {
    4: {
      v: ["DFR", "DLF", "DRL", "FLR"],
      e: ["FR", "LF", "DF", "DL", "RD", "RL"],
      c: ["DF", "FD", "RL", "LR"]
    },
    6: {
      v: ["URF", "UBR", "ULB", "UFL", "DFR", "DRB", "DBL", "DLF"],
      e: ["UF", "UR", "UB", "UL", "DF", "DR", "DB", "DL", "FR", "FL", "BR", "BL"],
      c: ["UB", "LU", "FU", "RU", "BU", "DF"]
    },
    8: {
      v: ["UBBBRR", "URFL", "ULBLBB", "DBRBBBL", "DBLLF", "DFRBR"],
      e: [
        "UL",
        "UBB",
        "UR",
        "BRD",
        "BLD",
        "FD",
        "BRR",
        "FR",
        "FL",
        "BLL",
        "BLBB",
        "BRBB"
      ],
      c: ["BBU", "LU", "RU", "BRD", "FD", "BLD", "DF", "UBB"]
    },
    12: {
      v: [
        "URF",
        "UFL",
        "ULBL",
        "UBLBR",
        "UBRR",
        "DEBF",
        "DBFI",
        "DIA",
        "DAC",
        "DCE",
        "LAI",
        "ALF",
        "FCA",
        "CFR",
        "REC",
        "ERBR",
        "BRBFE",
        "BFBRBL",
        "BLIBF",
        "IBLL"
      ],
      e: [
        "UF",
        "UR",
        "UBR",
        "UBL",
        "UL",
        "ER",
        "EBR",
        "EBF",
        "ED",
        "EC",
        "IBF",
        "IBL",
        "IL",
        "IA",
        "ID",
        "AC",
        "CF",
        "FA",
        "BFBR",
        "BRBL",
        "BLBF",
        "CD",
        "AD",
        "AL",
        "FL",
        "FR",
        "CR",
        "BFD",
        "BRR",
        "BLL"
      ],
      c: [
        "UF",
        "FU",
        "DBF",
        "BFD",
        "AD",
        "CD",
        "BRU",
        "BLU",
        "LA",
        "RA",
        "EBR",
        "IBL"
      ]
    },
    20: {
      v: [
        "FLPQU",
        "FUGER",
        "FRCAL",
        "HCREI",
        "ISBDH",
        "JSIEG",
        "BSJMK",
        "MQPOK",
        "ONDBK",
        "NOPLA",
        "UQMJG",
        "DNACH"
      ],
      e: [
        "FU",
        "FL",
        "FR",
        "EG",
        "ER",
        "EI",
        "SJ",
        "SI",
        "SB",
        "KM",
        "KB",
        "KO",
        "PQ",
        "PO",
        "PL",
        "UG",
        "JG",
        "MQ",
        "UQ",
        "HC",
        "HD",
        "ND",
        "NA",
        "JM",
        "CA",
        "AL",
        "CR",
        "HI",
        "DB",
        "NO"
      ],
      c: [
        "FU",
        "UF",
        "GE",
        "EG",
        "JS",
        "SJ",
        "MK",
        "KM",
        "QP",
        "PQ",
        "LA",
        "AL",
        "RC",
        "CR",
        "IH",
        "HI",
        "BD",
        "DB",
        "ON",
        "NO"
      ]
    }
  };
  PUZZLE_BASE_SHAPES = ["c", "t", "o", "d", "i"];
  PUZZLE_CUT_TYPES = ["f", "v", "e"];
});

// node_modules/cubing/dist/lib/cubing/chunks/big-puzzle-orientation-SKZG73EB.js
var exports_big_puzzle_orientation_SKZG73EB = {};
__export(exports_big_puzzle_orientation_SKZG73EB, {
  puzzleOrientationBigCubeIdx: () => puzzleOrientationBigCubeIdx,
  puzzleOrientationBigCubeCache: () => puzzleOrientationBigCubeCache,
  normalizeBigCubeOrientation: () => normalizeBigCubeOrientation,
  experimentalIsBigCubeSolved: () => experimentalIsBigCubeSolved
});
function puzzleOrientationBigCubeIdx(pattern) {
  const idxUFR = pattern.patternData["CORNERS"].pieces[0];
  const oriUFR = pattern.patternData["CORNERS"].orientation[0];
  return [idxUFR, oriUFR];
}
function puzzleOrientationBigCubeCache(bigCubeKPuzzle) {
  if (!puzzleOrientationBigCubeCacheInitialized) {
    {
      const uAlgs = [
        "",
        "y",
        "y2",
        "y'",
        "x2",
        "x2 y",
        "x2 y2",
        "x2 y'"
      ].map((s) => Alg.fromString(s));
      const UFRAlg = new Alg("Rv Uv");
      for (const uAlg of uAlgs) {
        let transformation = bigCubeKPuzzle.algToTransformation(uAlg);
        for (let i = 0;i < 4; i++) {
          const [idxUFR, oriUFR] = puzzleOrientationBigCubeIdx(transformation.toKPattern());
          puzzleOrientationBigCubeCacheRaw[idxUFR][oriUFR] = new Alg([
            ...uAlg.childAlgNodes(),
            new Grouping(UFRAlg, i)
          ]).invert();
          if (i === 3) {
            break;
          }
          transformation = transformation.applyAlg(UFRAlg);
        }
      }
    }
  }
  return puzzleOrientationBigCubeCacheRaw;
}
function normalizeBigCubeOrientation(pattern) {
  const [idxUFR, oriUFR] = puzzleOrientationBigCubeIdx(pattern);
  const orientationAlg = puzzleOrientationBigCubeCache(pattern.kpuzzle)[idxUFR][oriUFR];
  return pattern.applyAlg(orientationAlg);
}
function experimentalIsBigCubeSolved(pattern, options) {
  if (options.ignorePuzzleOrientation) {
    pattern = normalizeBigCubeOrientation(pattern);
  }
  return pattern.isIdentical(pattern.kpuzzle.defaultPattern());
}
var puzzleOrientationBigCubeCacheRaw, puzzleOrientationBigCubeCacheInitialized = false;
var init_big_puzzle_orientation_SKZG73EB = __esm(() => {
  init_chunk_SWKNZGJF();
  puzzleOrientationBigCubeCacheRaw = new Array(8).fill(0).map(() => {
    return new Array(3);
  });
});

// node_modules/cubing/dist/lib/cubing/chunks/puzzles-dynamic-side-events-BOGUHF4Q.js
var exports_puzzles_dynamic_side_events_BOGUHF4Q = {};
__export(exports_puzzles_dynamic_side_events_BOGUHF4Q, {
  triQuadSVG: () => triQuadSVG,
  triQuadJSON: () => triQuadJSON,
  sq1HyperOrbitSVG: () => sq1HyperOrbitSVG,
  sq1HyperOrbitJSON: () => sq1HyperOrbitJSON,
  pyraminxSVG: () => pyraminxSVG,
  melindas2x2x2x2OrbitSVG: () => melindas2x2x2x2OrbitSVG,
  melindas2x2x2x2OrbitJSON: () => melindas2x2x2x2OrbitJSON,
  cube2x2x2SVG: () => cube2x2x2SVG,
  cube2x2x2LLSVG: () => cube2x2x2LLSVG,
  cube2x2x2JSON: () => cube2x2x2JSON,
  clockSVG: () => clockSVG,
  clockJSON: () => clockJSON
});
var cube2x2x2JSON, cube2x2x2SVG = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.0//EN"
       "http://www.w3.org/TR/2001/REC-SVG-20050904/DTD/svg11.dtd">
<svg xmlns="http://www.w3.org/2000/svg" version="1.1" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 530 394" preserveAspectRatio="xMidYMid meet">
  <title>2x2x2</title>
  <defs>
    <g id="sticker">
        <rect x="0" y="0" width="1" height="1" stroke="black" stroke-width="0.04px" />
    </g>
  </defs>
  <g id="puzzle" transform="translate(5, 5) scale(60)">
    <use id="CORNERS-l0-o0" href="#sticker" transform="translate(3.2, 1)" style="fill: white"/>
    <use id="CORNERS-l0-o1" href="#sticker" transform="translate(4.4, 2.2)" style="fill: red"/>
    <use id="CORNERS-l0-o2" href="#sticker" transform="translate(3.2, 2.2)" style="fill: limegreen"/>

    <use id="CORNERS-l1-o0" href="#sticker" transform="translate(3.2, 0)" style="fill: white"/>
    <use id="CORNERS-l1-o1" href="#sticker" transform="translate(6.6, 2.2)" style="fill: #26f"/>
    <use id="CORNERS-l1-o2" href="#sticker" transform="translate(5.4, 2.2)" style="fill: red"/>

    <use id="CORNERS-l2-o0" href="#sticker" transform="translate(2.2, 0)" style="fill: white"/>
    <use id="CORNERS-l2-o1" href="#sticker" transform="translate(0, 2.2)" style="fill: orange"/>
    <use id="CORNERS-l2-o2" href="#sticker" transform="translate(7.6, 2.2)" style="fill: #26f"/>

    <use id="CORNERS-l3-o0" href="#sticker" transform="translate(2.2, 1)" style="fill: white"/>
    <use id="CORNERS-l3-o1" href="#sticker" transform="translate(2.2, 2.2)" style="fill: limegreen"/>
    <use id="CORNERS-l3-o2" href="#sticker" transform="translate(1, 2.2)" style="fill: orange"/>

    <use id="CORNERS-l4-o0" href="#sticker" transform="translate(3.2, 4.4)" style="fill: yellow"/>
    <use id="CORNERS-l4-o1" href="#sticker" transform="translate(3.2, 3.2)" style="fill: limegreen"/>
    <use id="CORNERS-l4-o2" href="#sticker" transform="translate(4.4, 3.2)" style="fill: red"/>

    <use id="CORNERS-l5-o0" href="#sticker" transform="translate(2.2, 4.4)" style="fill: yellow"/>
    <use id="CORNERS-l5-o1" href="#sticker" transform="translate(1, 3.2)" style="fill: orange"/>
    <use id="CORNERS-l5-o2" href="#sticker" transform="translate(2.2, 3.2)" style="fill: limegreen"/>

    <use id="CORNERS-l6-o0" href="#sticker" transform="translate(2.2, 5.4)" style="fill: yellow"/>
    <use id="CORNERS-l6-o1" href="#sticker" transform="translate(7.6, 3.2)" style="fill: #26f"/>
    <use id="CORNERS-l6-o2" href="#sticker" transform="translate(0, 3.2)"  style="fill: orange"/>

    <use id="CORNERS-l7-o0" href="#sticker" transform="translate(3.2, 5.4)" style="fill: yellow"/>
    <use id="CORNERS-l7-o1" href="#sticker" transform="translate(5.4, 3.2)" style="fill: red"/>
    <use id="CORNERS-l7-o2" href="#sticker" transform="translate(6.6, 3.2)" style="fill: #26f"/>
  </g>

</svg>`, cube2x2x2LLSVG = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.0//EN"
       "http://www.w3.org/TR/2001/REC-SVG-20050904/DTD/svg11.dtd">
    <svg width="288px" height="288px" viewBox="-16 -16 288 288" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
       <title>2x2x2 LL</title>
  <defs>
    <g id="sticker">
        <rect x="0" y="0" width="1" height="1" stroke="black" stroke-width="0.04px" />
    </g>
  </defs>
  <g id="2x2x2-LL" stroke="#000000" stroke-width="4" style="none" stroke-linejoin="round">
    <rect    id="CORNERS-l0-o0" style="fill: white" x="128" y="128" width="76" height="76"></rect>
    <polygon id="CORNERS-l0-o1" style="fill: red" points="204 128 252 128 252 252 204 204"></polygon>
    <polygon id="CORNERS-l0-o2" style="fill: limegreen" transform="translate(206, 238) scale(1, -1) rotate(-90) translate(-206, -238) " points="172 160 220 160 220 284 172 236"></polygon>
    <rect    id="CORNERS-l1-o0" style="fill: white" x="128" y="52" width="76" height="76"></rect>
    <polygon id="CORNERS-l1-o1" style="fill: #26f" transform="translate(206, 18) rotate(-90) translate(-206, -18) " points="172 -60 220 -60 220 64 172 16"></polygon>
    <polygon id="CORNERS-l1-o2" style="fill: red" transform="translate(238, 50) scale(1, -1) translate(-238, -50) " points="204 -28 252 -28 252 96 204 48"></polygon>
    <rect    id="CORNERS-l2-o0" style="fill: white" x="52" y="52" width="76" height="76"></rect>
    <polygon id="CORNERS-l2-o1" style="fill: orange" transform="translate(18, 50) scale(-1, -1) translate(-18, -50) " points="-16 -28 32 -28 32 96 -16 48"></polygon>
    <polygon id="CORNERS-l2-o2" style="fill: #26f" transform="translate(50, 18) scale(1, -1) rotate(90) translate(-50, -18) " points="16 -60 64 -60 64 64 16 16"></polygon>
    <rect    id="CORNERS-l3-o0" style="fill: white" x="52" y="128" width="76" height="76"></rect>
    <polygon id="CORNERS-l3-o1" style="fill: limegreen" transform="translate(50, 238) rotate(90) translate(-50, -238) " points="16 160 64 160 64 284 16 236"></polygon>
    <polygon id="CORNERS-l3-o2" style="fill: orange" transform="translate(18, 206) scale(-1, 1) translate(-18, -206) " points="-16 128 32 128 32 252 -16 204"></polygon>
  </g>
  <g style="opacity: 0">
    <use id="CORNERS-l4-o0" href="#sticker" style="fill: yellow"/>
    <use id="CORNERS-l4-o1" href="#sticker" style="fill: limegreen"/>
    <use id="CORNERS-l4-o2" href="#sticker" style="fill: red"/>

    <use id="CORNERS-l5-o0" href="#sticker" style="fill: yellow"/>
    <use id="CORNERS-l5-o1" href="#sticker" style="fill: orange"/>
    <use id="CORNERS-l5-o2" href="#sticker" style="fill: limegreen"/>

    <use id="CORNERS-l6-o0" href="#sticker" style="fill: yellow"/>
    <use id="CORNERS-l6-o1" href="#sticker" style="fill: #26f"/>
    <use id="CORNERS-l6-o2" href="#sticker"  style="fill: orange"/>

    <use id="CORNERS-l7-o0" href="#sticker" style="fill: yellow"/>
    <use id="CORNERS-l7-o1" href="#sticker" style="fill: red"/>
    <use id="CORNERS-l7-o2" href="#sticker" style="fill: #26f"/>
  </g>
</svg>`, p18, o18, t18, clockJSON, clockSVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 480 240" preserveAspectRatio="xMidYMid meet">
  <title>clock</title>
  <defs>
    <g id="hand" transform="translate(-20, -20)">
      <path d="M19.9995197,2.22079449 L23.8791657,19.0203611 C23.9580836,19.3338406 24,19.6620253 24,20 C24,22.209139 22.209139,24 20,24 C17.790861,24 16,22.209139 16,20 C16,19.6620253 16.0419164,19.3338406 16.1208343,19.0203611 L19.9995197,2.22079449 Z"></path>
    </g>
    <g id="cardinal_hour">
      <circle cx="0" cy="-24" r="3"></circle>
    </g>
    <g id="background_cardinal_hours" style="fill: #77889999">
      <circle cx="0" cy="24" r="1.5"></circle>
      <circle cx="-24" cy="0" r="1.5"></circle>
      <circle cx="24" cy="0" r="1.5"></circle>
      <circle cx="0" cy="-24" r="1.5"></circle>
    </g>
    <g id="background_face_hours">
      <g>
        <use href="#background_cardinal_hours"/>
      </g>
      <g transform="rotate(30)">
        <use href="#background_cardinal_hours"/>
      </g>
      <g  transform="rotate(60)">
        <use href="#background_cardinal_hours"/>
      </g>
    </g>
    <g id="peg">
      <circle id="PEG4" cx="0" cy="0" r="8"></circle>
    </g>
    <g id="frame" transform="translate(-24, -24)">
      <path stroke="#000000" d="M120,20 C137.495665,20 153.941932,24.4930026 168.247913,32.3881183 C171.855881,30.8514056 175.828512,30 180,30 C196.568542,30 210,43.4314575 210,60 C210,64.1714878 209.148594,68.1441192 207.610077,71.7536009 C215.506997,86.0580678 220,102.504335 220,120 C220,137.495665 215.506997,153.941932 207.611882,168.247913 C209.148594,171.855881 210,175.828512 210,180 C210,196.568542 196.568542,210 180,210 C175.828512,210 171.855881,209.148594 168.246399,207.610077 C153.941932,215.506997 137.495665,220 120,220 C102.504335,220 86.0580678,215.506997 71.7520869,207.611882 C68.1441192,209.148594 64.1714878,210 60,210 C43.4314575,210 30,196.568542 30,180 C30,175.828512 30.8514056,171.855881 32.3899234,168.246399 C24.4930026,153.941932 20,137.495665 20,120 C20,102.504335 24.4930026,86.0580678 32.3881183,71.7520869 C30.8514056,68.1441192 30,64.1714878 30,60 C30,43.4314575 43.4314575,30 60,30 C64.1714878,30 68.1441192,30.8514056 71.7536009,32.3899234 C86.0580678,24.4930026 102.504335,20 120,20 Z"></path>
    </g>
  </defs>
  <g>
    <g transform="translate(24, 24)">
      <use href="#frame" id="FRAME-l0-o0" style="fill: #113366"/>
      <use href="#peg" transform="translate(66, 66)" style="fill: #446699"/>
      <use href="#peg" transform="translate(126, 66)" style="fill: #446699"/>
      <use href="#peg" transform="translate(126, 126)" style="fill: #446699"/>
      <use href="#peg" transform="translate(66, 126)" style="fill: #446699"/>

      <g transform="translate(36, 36)">
        <circle id="FACES-l0-o0" stroke="#000000" style="fill: #CCDDEE" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l0-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="HOUR_MARKS-l0-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l0-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l0-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l0-o0"  href="#hand" transform="rotate(0)" style="fill: #CC0000"/>
          <use id="DIALS-l0-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l0-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l0-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l0-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l0-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l0-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l0-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l0-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l0-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l0-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l0-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(96, 36)">
        <circle id="FACES-l1-o0" stroke="#000000" style="fill: #CCDDEE" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l1-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="HOUR_MARKS-l1-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l1-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l1-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l1-o0"  href="#hand" transform="rotate(0)" style="fill: #CC0000"/>
          <use id="DIALS-l1-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l1-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l1-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l1-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l1-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l1-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l1-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l1-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l1-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l1-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l1-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(156, 36)">
        <circle id="FACES-l2-o0" stroke="#000000" style="fill: #CCDDEE" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l2-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="HOUR_MARKS-l2-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l2-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l2-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l2-o0"  href="#hand" transform="rotate(0)" style="fill: #CC0000"/>
          <use id="DIALS-l2-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l2-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l2-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l2-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l2-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l2-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l2-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l2-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l2-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l2-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l2-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(36, 96)">
        <circle id="FACES-l3-o0" stroke="#000000" style="fill: #CCDDEE" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l3-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="HOUR_MARKS-l3-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l3-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l3-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l3-o0"  href="#hand" transform="rotate(0)" style="fill: #CC0000"/>
          <use id="DIALS-l3-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l3-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l3-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l3-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l3-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l3-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l3-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l3-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l3-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l3-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l3-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(96, 96)">
        <circle id="FACES-l4-o0" stroke="#000000" style="fill: #CCDDEE" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l4-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="HOUR_MARKS-l4-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l4-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l4-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l4-o0"  href="#hand" transform="rotate(0)" style="fill: #CC0000"/>
          <use id="DIALS-l4-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l4-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l4-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l4-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l4-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l4-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l4-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l4-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l4-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l4-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l4-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(156, 96)">
        <circle id="FACES-l5-o0" stroke="#000000" style="fill: #CCDDEE" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l5-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="HOUR_MARKS-l5-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l5-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l5-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l5-o0"  href="#hand" transform="rotate(0)" style="fill: #CC0000"/>
          <use id="DIALS-l5-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l5-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l5-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l5-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l5-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l5-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l5-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l5-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l5-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l5-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l5-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(36, 156)">
        <circle id="FACES-l6-o0" stroke="#000000" style="fill: #CCDDEE" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l6-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="HOUR_MARKS-l6-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l6-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l6-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l6-o0"  href="#hand" transform="rotate(0)" style="fill: #CC0000"/>
          <use id="DIALS-l6-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l6-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l6-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l6-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l6-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l6-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l6-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l6-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l6-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l6-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l6-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(96, 156)">
        <circle id="FACES-l7-o0" stroke="#000000" style="fill: #CCDDEE" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l7-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="HOUR_MARKS-l7-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l7-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l7-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l7-o0"  href="#hand" transform="rotate(0)" style="fill: #CC0000"/>
          <use id="DIALS-l7-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l7-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l7-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l7-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l7-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l7-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l7-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l7-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l7-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l7-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l7-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(156, 156)">
        <circle id="FACES-l8-o0" stroke="#000000" style="fill: #CCDDEE" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l8-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="HOUR_MARKS-l8-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l8-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l8-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l8-o0"  href="#hand" transform="rotate(0)" style="fill: #CC0000"/>
          <use id="DIALS-l8-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l8-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l8-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l8-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l8-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l8-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l8-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l8-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l8-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l8-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l8-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
    </g>
    <g transform="translate(264, 24) scale(0.8)" transform-origin="96 96">
      <g transform="translate(32, 200)">
        <rect width="128" height="24" fill="#D9D9D9"/>
        <path d="M25.965 19.16C25.2317 19.16 24.4917 19.1333 23.745 19.08C22.9983 19.04 22.345 18.9467 21.785 18.8V5.34C22.0783 5.28667 22.3917 5.24 22.725 5.2C23.0583 5.14667 23.3983 5.10667 23.745 5.08C24.0917 5.05333 24.4317 5.03333 24.765 5.02C25.1117 5.00667 25.4383 5 25.745 5C26.585 5 27.365 5.06667 28.085 5.2C28.805 5.32 29.425 5.52667 29.945 5.82C30.4783 6.11333 30.8917 6.5 31.185 6.98C31.4783 7.46 31.625 8.05333 31.625 8.76C31.625 9.41333 31.465 9.97333 31.145 10.44C30.8383 10.9067 30.405 11.28 29.845 11.56C30.685 11.84 31.305 12.2533 31.705 12.8C32.105 13.3467 32.305 14.04 32.305 14.88C32.305 16.3067 31.785 17.38 30.745 18.1C29.705 18.8067 28.1117 19.16 25.965 19.16ZM24.265 12.76V16.98C24.545 17.0067 24.845 17.0267 25.165 17.04C25.485 17.0533 25.7783 17.06 26.045 17.06C26.565 17.06 27.045 17.0267 27.485 16.96C27.9383 16.8933 28.325 16.78 28.645 16.62C28.9783 16.4467 29.2383 16.22 29.425 15.94C29.625 15.66 29.725 15.3 29.725 14.86C29.725 14.0733 29.4383 13.5267 28.865 13.22C28.2917 12.9133 27.4983 12.76 26.485 12.76H24.265ZM24.265 10.78H26.045C27.005 10.78 27.7583 10.6467 28.305 10.38C28.8517 10.1 29.125 9.60667 29.125 8.9C29.125 8.23333 28.8383 7.76 28.265 7.48C27.705 7.2 26.9717 7.06 26.065 7.06C25.6783 7.06 25.3317 7.06667 25.025 7.08C24.7317 7.09333 24.4783 7.11333 24.265 7.14V10.78ZM41.9735 19C41.8562 18.616 41.7229 18.2213 41.5735 17.816C41.4349 17.4107 41.2962 17.0053 41.1575 16.6H36.8375C36.6989 17.0053 36.5549 17.4107 36.4055 17.816C36.2669 18.2213 36.1389 18.616 36.0215 19H33.4295C33.8455 17.8053 34.2402 16.7013 34.6135 15.688C34.9869 14.6747 35.3495 13.72 35.7015 12.824C36.0642 11.928 36.4162 11.08 36.7575 10.28C37.1095 9.46933 37.4722 8.68 37.8455 7.912H40.2295C40.5922 8.68 40.9495 9.46933 41.3015 10.28C41.6535 11.08 42.0055 11.928 42.3575 12.824C42.7202 13.72 43.0882 14.6747 43.4615 15.688C43.8349 16.7013 44.2295 17.8053 44.6455 19H41.9735ZM38.9815 10.424C38.9282 10.584 38.8482 10.8027 38.7415 11.08C38.6349 11.3573 38.5122 11.6773 38.3735 12.04C38.2349 12.4027 38.0802 12.8027 37.9095 13.24C37.7495 13.6773 37.5842 14.136 37.4135 14.616H40.5655C40.3949 14.136 40.2295 13.6773 40.0695 13.24C39.9095 12.8027 39.7549 12.4027 39.6055 12.04C39.4669 11.6773 39.3442 11.3573 39.2375 11.08C39.1309 10.8027 39.0455 10.584 38.9815 10.424ZM50.7305 19.224C48.9279 19.224 47.5519 18.7227 46.6025 17.72C45.6639 16.7173 45.1945 15.2933 45.1945 13.448C45.1945 12.5307 45.3385 11.7147 45.6265 11C45.9145 10.2747 46.3092 9.66667 46.8105 9.176C47.3119 8.67467 47.9092 8.296 48.6025 8.04C49.2959 7.784 50.0479 7.656 50.8585 7.656C51.3279 7.656 51.7545 7.69333 52.1385 7.768C52.5225 7.832 52.8585 7.912 53.1465 8.008C53.4345 8.09333 53.6745 8.184 53.8665 8.28C54.0585 8.376 54.1972 8.45067 54.2825 8.504L53.5625 10.52C53.2212 10.3387 52.8212 10.184 52.3625 10.056C51.9145 9.928 51.4025 9.864 50.8265 9.864C50.4425 9.864 50.0639 9.928 49.6905 10.056C49.3279 10.184 49.0025 10.392 48.7145 10.68C48.4372 10.9573 48.2132 11.32 48.0425 11.768C47.8719 12.216 47.7865 12.76 47.7865 13.4C47.7865 13.912 47.8399 14.392 47.9465 14.84C48.0639 15.2773 48.2452 15.656 48.4905 15.976C48.7465 16.296 49.0772 16.552 49.4825 16.744C49.8879 16.9253 50.3785 17.016 50.9545 17.016C51.3172 17.016 51.6425 16.9947 51.9305 16.952C52.2185 16.9093 52.4745 16.8613 52.6985 16.808C52.9225 16.744 53.1199 16.6747 53.2905 16.6C53.4612 16.5253 53.6159 16.456 53.7545 16.392L54.4425 18.392C54.0905 18.6053 53.5945 18.7973 52.9545 18.968C52.3145 19.1387 51.5732 19.224 50.7305 19.224ZM62.5935 19C62.3695 18.6373 62.1029 18.248 61.7935 17.832C61.4949 17.4053 61.1642 16.984 60.8015 16.568C60.4495 16.1413 60.0815 15.736 59.6975 15.352C59.3135 14.9573 58.9295 14.6107 58.5455 14.312V19H56.0495V7.912H58.5455V12.104C59.1962 11.4213 59.8469 10.712 60.4975 9.976C61.1589 9.22933 61.7722 8.54133 62.3375 7.912H65.2975C64.5402 8.808 63.7775 9.672 63.0095 10.504C62.2522 11.336 61.4522 12.1733 60.6095 13.016C61.4949 13.752 62.3482 14.6267 63.1695 15.64C64.0015 16.6533 64.7962 17.7733 65.5535 19H62.5935ZM75.5317 17.12C76.4384 17.12 77.0984 16.9667 77.5117 16.66C77.9251 16.3533 78.1317 15.92 78.1317 15.36C78.1317 15.0267 78.0584 14.74 77.9117 14.5C77.7784 14.26 77.5784 14.0467 77.3117 13.86C77.0584 13.66 76.7451 13.48 76.3717 13.32C75.9984 13.1467 75.5717 12.98 75.0917 12.82C74.6117 12.6467 74.1451 12.46 73.6917 12.26C73.2517 12.0467 72.8584 11.7867 72.5117 11.48C72.1784 11.1733 71.9051 10.8067 71.6917 10.38C71.4917 9.95333 71.3917 9.44 71.3917 8.84C71.3917 7.58667 71.8251 6.60667 72.6917 5.9C73.5584 5.18 74.7384 4.82 76.2317 4.82C77.0984 4.82 77.8651 4.92 78.5317 5.12C79.2117 5.30667 79.7451 5.51333 80.1317 5.74L79.3517 7.78C78.8984 7.52667 78.3984 7.33333 77.8517 7.2C77.3184 7.06667 76.7651 7 76.1917 7C75.5117 7 74.9784 7.14 74.5917 7.42C74.2184 7.7 74.0317 8.09333 74.0317 8.6C74.0317 8.90667 74.0917 9.17333 74.2117 9.4C74.3451 9.61333 74.5251 9.80667 74.7517 9.98C74.9917 10.1533 75.2651 10.3133 75.5717 10.46C75.8917 10.6067 76.2384 10.7467 76.6117 10.88C77.2651 11.12 77.8451 11.3667 78.3517 11.62C78.8717 11.86 79.3051 12.1533 79.6517 12.5C80.0117 12.8333 80.2851 13.2333 80.4717 13.7C80.6584 14.1533 80.7517 14.7067 80.7517 15.36C80.7517 16.6133 80.3051 17.5867 79.4117 18.28C78.5317 18.96 77.2384 19.3 75.5317 19.3C74.9584 19.3 74.4317 19.26 73.9517 19.18C73.4851 19.1133 73.0651 19.0267 72.6917 18.92C72.3317 18.8133 72.0184 18.7067 71.7517 18.6C71.4851 18.48 71.2717 18.3733 71.1117 18.28L71.8517 16.22C72.2117 16.42 72.6984 16.62 73.3117 16.82C73.9251 17.02 74.6651 17.12 75.5317 17.12ZM82.5925 7.912H85.0885V19H82.5925V7.912ZM90.151 16.968C90.2683 16.9787 90.4017 16.9893 90.551 17C90.711 17 90.8977 17 91.111 17C92.359 17 93.2817 16.6853 93.879 16.056C94.487 15.4267 94.791 14.5573 94.791 13.448C94.791 12.2853 94.503 11.4053 93.927 10.808C93.351 10.2107 92.439 9.912 91.191 9.912C91.0203 9.912 90.8443 9.91733 90.663 9.928C90.4817 9.928 90.311 9.93867 90.151 9.96V16.968ZM97.367 13.448C97.367 14.408 97.2177 15.2453 96.919 15.96C96.6203 16.6747 96.1937 17.2667 95.639 17.736C95.095 18.2053 94.4283 18.5573 93.639 18.792C92.8497 19.0267 91.9643 19.144 90.983 19.144C90.535 19.144 90.0123 19.1227 89.415 19.08C88.8177 19.048 88.231 18.9733 87.655 18.856V8.056C88.231 7.94933 88.8283 7.88 89.447 7.848C90.0763 7.80533 90.615 7.784 91.063 7.784C92.0123 7.784 92.871 7.89067 93.639 8.104C94.4177 8.31733 95.0843 8.65333 95.639 9.112C96.1937 9.57067 96.6203 10.1573 96.919 10.872C97.2177 11.5867 97.367 12.4453 97.367 13.448ZM99.4519 19V7.912H106.94V10.008H101.948V12.184H106.38V14.232H101.948V16.904H107.308V19H99.4519Z" fill="black"/>
      </g>
      <use href="#frame" id="FRAME-l0-o1" style="fill: #CCDDEE"/>

      <use href="#peg" transform="translate(66, 66)" style="fill: #88AACC"/>
      <use href="#peg" transform="translate(126, 66)" style="fill: #88AACC"/>
      <use href="#peg" transform="translate(126, 126)" style="fill: #88AACC"/>
      <use href="#peg" transform="translate(66, 126)" style="fill: #88AACC"/>

      <g transform="translate(36, 36)">
        <circle id="FACES-l9-o0" stroke="#000000" style="fill: #113366" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l9-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #CC6600"/>
          <use id="HOUR_MARKS-l9-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l9-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l9-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l9-o0"  href="#hand" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="DIALS-l9-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l9-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l9-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l9-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l9-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l9-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l9-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l9-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l9-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l9-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l9-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(96, 36)">
        <circle id="FACES-l10-o0" stroke="#000000" style="fill: #113366" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l10-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #CC6600"/>
          <use id="HOUR_MARKS-l10-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l10-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l10-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l10-o0"  href="#hand" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="DIALS-l10-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l10-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l10-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l10-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l10-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l10-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l10-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l10-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l10-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l10-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l10-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(156, 36)">
        <circle id="FACES-l11-o0" stroke="#000000" style="fill: #113366" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l11-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #CC6600"/>
          <use id="HOUR_MARKS-l11-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l11-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l11-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l11-o0"  href="#hand" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="DIALS-l11-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l11-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l11-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l11-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l11-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l11-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l11-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l11-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l11-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l11-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l11-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(36, 96)">
        <circle id="FACES-l12-o0" stroke="#000000" style="fill: #113366" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l12-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #CC6600"/>
          <use id="HOUR_MARKS-l12-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l12-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l12-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l12-o0"  href="#hand" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="DIALS-l12-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l12-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l12-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l12-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l12-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l12-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l12-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l12-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l12-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l12-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l12-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(96, 96)">
        <circle id="FACES-l13-o0" stroke="#000000" style="fill: #113366" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l13-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #CC6600"/>
          <use id="HOUR_MARKS-l13-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l13-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l13-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l13-o0"  href="#hand" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="DIALS-l13-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l13-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l13-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l13-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l13-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l13-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l13-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l13-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l13-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l13-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l13-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(156, 96)">
        <circle id="FACES-l14-o0" stroke="#000000" style="fill: #113366" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l14-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #CC6600"/>
          <use id="HOUR_MARKS-l14-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l14-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l14-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l14-o0"  href="#hand" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="DIALS-l14-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l14-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l14-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l14-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l14-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l14-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l14-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l14-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l14-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l14-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l14-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(36, 156)">
        <circle id="FACES-l15-o0" stroke="#000000" style="fill: #113366" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l15-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #CC6600"/>
          <use id="HOUR_MARKS-l15-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l15-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l15-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l15-o0"  href="#hand" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="DIALS-l15-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l15-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l15-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l15-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l15-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l15-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l15-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l15-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l15-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l15-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l15-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(96, 156)">
        <circle id="FACES-l16-o0" stroke="#000000" style="fill: #113366" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l16-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #CC6600"/>
          <use id="HOUR_MARKS-l16-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l16-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l16-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l16-o0"  href="#hand" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="DIALS-l16-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l16-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l16-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l16-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l16-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l16-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l16-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l16-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l16-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l16-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l16-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
      <g transform="translate(156, 156)">
        <circle id="FACES-l17-o0" stroke="#000000" style="fill: #113366" r="20"></circle>
        <use href="#background_face_hours"/>
        <g>
          <use id="HOUR_MARKS-l17-o0" href="#cardinal_hour" transform="rotate(0)" style="fill: #CC6600"/>
          <use id="HOUR_MARKS-l17-o1" href="#cardinal_hour" transform="rotate(90)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l17-o2" href="#cardinal_hour" transform="rotate(180)" style="fill: #0000"/>
          <use id="HOUR_MARKS-l17-o3" href="#cardinal_hour" transform="rotate(270)" style="fill: #0000"/>
        </g>
        <g>
          <use id="DIALS-l17-o0"  href="#hand" transform="rotate(0)" style="fill: #FFCC44"/>
          <use id="DIALS-l17-o1"  href="#hand" transform="rotate(30)" style="fill: #0000"/>
          <use id="DIALS-l17-o2"  href="#hand" transform="rotate(60)" style="fill: #0000"/>
          <use id="DIALS-l17-o3"  href="#hand" transform="rotate(90)" style="fill: #0000"/>
          <use id="DIALS-l17-o4"  href="#hand" transform="rotate(120)" style="fill: #0000"/>
          <use id="DIALS-l17-o5"  href="#hand" transform="rotate(150)" style="fill: #0000"/>
          <use id="DIALS-l17-o6"  href="#hand" transform="rotate(180)" style="fill: #0000"/>
          <use id="DIALS-l17-o7"  href="#hand" transform="rotate(210)" style="fill: #0000"/>
          <use id="DIALS-l17-o8"  href="#hand" transform="rotate(240)" style="fill: #0000"/>
          <use id="DIALS-l17-o9"  href="#hand" transform="rotate(270)" style="fill: #0000"/>
          <use id="DIALS-l17-o10" href="#hand" transform="rotate(300)" style="fill: #0000"/>
          <use id="DIALS-l17-o11" href="#hand" transform="rotate(330)" style="fill: #0000"/>
        </g>
      </g>
    </g>
  </g>
</svg>`, orientation, range, melindas2x2x2x2OrbitJSON, melindas2x2x2x2OrbitSVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg viewBox="0 0 180 80" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
<title>melindas2x2x2x2</title>
<defs>
  <g id="sticker-UL">
    <path d="m 0,0 10,0 -10,10 z" stroke-width="0.75px" stroke="black" stroke-linecap="butt" stroke-linejoin="round" />
  </g>
  <g id="sticker-UR">
    <path d="m 0,0 10,0 0,10 z" stroke-width="0.75px" stroke="black" stroke-linecap="butt" stroke-linejoin="round" />
  </g>
  <g id="sticker-DR">
    <path d="m 10,0 0,10 -10,0 z" stroke-width="0.75px" stroke="black" stroke-linecap="butt" stroke-linejoin="round" />
  </g>
  <g id="sticker-DL">
    <path d="m 00,0 10,10 -10,0 z" stroke-width="0.75px" stroke="black" stroke-linecap="butt" stroke-linejoin="round" />
  </g>
  <g id="squished-sticker-UL">
    <path d="m 0,0 5,0 -5,10 z" stroke-width="0.75px" stroke="black" stroke-linecap="butt" stroke-linejoin="round" />
  </g>
  <g id="squished-sticker-UR">
    <path d="m 0,0 5,0 0,10 z" stroke-width="0.75px" stroke="black" stroke-linecap="butt" stroke-linejoin="round" />
  </g>
  <g id="squished-sticker-DR">
    <path d="m 5,0 0,10 -5,0 z" stroke-width="0.75px" stroke="black" stroke-linecap="butt" stroke-linejoin="round" />
  </g>
  <g id="squished-sticker-DL">
    <path d="m 00,0 5,10 -5,0 z" stroke-width="0.75px" stroke="black" stroke-linecap="butt" stroke-linejoin="round" />
  </g>
</defs>
<g>
<g id="UL" transform="translate(45, 10)">
  <use id="CORNERS-l40-o0" href="#sticker-UL" transform="translate( 0,  0)" style="fill: orange"/>
  <use id="CORNERS-l41-o0" href="#sticker-DR" transform="translate( 0,  0)" style="fill: white"/>
  <use id="CORNERS-l45-o0" href="#sticker-DL" transform="translate(10,  0)" style="fill: white"/>
  <use id="CORNERS-l44-o0" href="#sticker-UR" transform="translate(10,  0)" style="fill: orange"/>
  <use id="CORNERS-l36-o0" href="#sticker-DL" transform="translate( 0, 10)" style="fill: orange"/>
  <use id="CORNERS-l37-o0" href="#sticker-UR" transform="translate( 0, 10)" style="fill: white"/>
  <use id="CORNERS-l33-o0" href="#sticker-UL" transform="translate(10, 10)" style="fill: white"/>
  <use id="CORNERS-l32-o0" href="#sticker-DR" transform="translate(10, 10)" style="fill: orange"/>
</g>
<g id="UR" transform="translate(65, 10)">
  <use id="CORNERS-l8-o0" href="#sticker-UL" transform="translate( 0,  0)" style="fill: red"/>
  <use id="CORNERS-l9-o0" href="#sticker-DR" transform="translate( 0,  0)" style="fill: white"/>
  <use id="CORNERS-l13-o0" href="#sticker-DL" transform="translate(10,  0)" style="fill: white"/>
  <use id="CORNERS-l12-o0" href="#sticker-UR" transform="translate(10,  0)" style="fill: red"/>
  <use id="CORNERS-l4-o0" href="#sticker-DL" transform="translate( 0, 10)" style="fill: red"/>
  <use id="CORNERS-l5-o0" href="#sticker-UR" transform="translate( 0, 10)" style="fill: white"/>
  <use id="CORNERS-l1-o0" href="#sticker-UL" transform="translate(10, 10)" style="fill: white"/>
  <use id="CORNERS-l0-o0" href="#sticker-DR" transform="translate(10, 10)" style="fill: red"/>
</g>

<g id="L" transform="translate(10, 35)">
  <use data-copy-id="CORNERS-l40-o0" href="#sticker-UL" transform="translate( 0,  0)" style="fill: orange"/>
  <use id="CORNERS-l43-o0" href="#sticker-DR" transform="translate( 0,  0)" style="fill: pink"/>
  <use id="CORNERS-l38-o0" href="#sticker-DL" transform="translate(10,  0)" style="fill: pink"/>
  <use data-copy-id="CORNERS-l36-o0" href="#sticker-UR" transform="translate(10,  0)" style="fill: orange"/>
  <use id="CORNERS-l56-o0" href="#sticker-DL" transform="translate( 0, 10)" style="fill: orange"/>
  <use id="CORNERS-l58-o0" href="#sticker-UR" transform="translate( 0, 10)" style="fill: pink"/>
  <use id="CORNERS-l55-o0" href="#sticker-UL" transform="translate(10, 10)" style="fill: pink"/>
  <use id="CORNERS-l52-o0" href="#sticker-DR" transform="translate(10, 10)" style="fill: orange"/>
</g>

<g id="FL" transform="translate(35, 35)">
  <use data-copy-id="CORNERS-l36-o0" href="#sticker-UL" transform="translate( 0,  0)" style="fill: orange"/>
  <use id="CORNERS-l39-o0" href="#sticker-DR" transform="translate( 0,  0)" style="fill: limegreen"/>
  <use id="CORNERS-l34-o0" href="#sticker-DL" transform="translate(10,  0)" style="fill: limegreen"/>
  <use data-copy-id="CORNERS-l32-o0" href="#sticker-UR" transform="translate(10,  0)" style="fill: orange"/>
  <use data-copy-id="CORNERS-l52-o0" href="#sticker-DL" transform="translate( 0, 10)" style="fill: orange"/>
  <use id="CORNERS-l54-o0" href="#sticker-UR" transform="translate( 0, 10)" style="fill: limegreen"/>
  <use id="CORNERS-l51-o0" href="#sticker-UL" transform="translate(10, 10)" style="fill: limegreen"/>
  <use id="CORNERS-l48-o0" href="#sticker-DR" transform="translate(10, 10)" style="fill: orange"/>
</g>
<g id="FR" transform="translate(75, 35)">
  <use data-copy-id="CORNERS-l4-o0" href="#sticker-UL" transform="translate( 0,  0)" style="fill: red"/>
  <use id="CORNERS-l7-o0" href="#sticker-DR" transform="translate( 0,  0)" style="fill: limegreen"/>
  <use id="CORNERS-l2-o0" href="#sticker-DL" transform="translate(10,  0)" style="fill: limegreen"/>
  <use data-copy-id="CORNERS-l0-o0" href="#sticker-UR" transform="translate(10,  0)" style="fill: red"/>
  <use id="CORNERS-l20-o0" href="#sticker-DL" transform="translate( 0, 10)" style="fill: red"/>
  <use id="CORNERS-l22-o0" href="#sticker-UR" transform="translate( 0, 10)" style="fill: limegreen"/>
  <use id="CORNERS-l19-o0" href="#sticker-UL" transform="translate(10, 10)" style="fill: limegreen"/>
  <use id="CORNERS-l16-o0" href="#sticker-DR" transform="translate(10, 10)" style="fill: red"/>
</g>

<g id="R" transform="translate(100, 35)">
  <use data-copy-id="CORNERS-l0-o0" href="#sticker-UL" transform="translate( 0,  0)" style="fill: red"/>
  <use id="CORNERS-l3-o0" href="#sticker-DR" transform="translate( 0,  0)" style="fill: pink"/>
  <use id="CORNERS-l14-o0" href="#sticker-DL" transform="translate(10,  0)" style="fill: pink"/>
  <use data-copy-id="CORNERS-l12-o0" href="#sticker-UR" transform="translate(10,  0)" style="fill: red"/>
  <use data-copy-id="CORNERS-l16-o0" href="#sticker-DL" transform="translate( 0, 10)" style="fill: red"/>
  <use id="CORNERS-l18-o0" href="#sticker-UR" transform="translate( 0, 10)" style="fill: pink"/>
  <use id="CORNERS-l31-o0" href="#sticker-UL" transform="translate(10, 10)" style="fill: pink"/>
  <use id="CORNERS-l28-o0" href="#sticker-DR" transform="translate(10, 10)" style="fill: red"/>
</g>

<g id="BR" transform="translate(125, 35)">
  <use data-copy-id="CORNERS-l12-o0" href="#sticker-UL" transform="translate( 0,  0)" style="fill: red"/>
  <use id="CORNERS-l15-o0" href="#sticker-DR" transform="translate( 0,  0)" style="fill: #26f"/>
  <use id="CORNERS-l10-o0" href="#sticker-DL" transform="translate(10,  0)" style="fill: #26f"/>
  <use data-copy-id="CORNERS-l8-o0" href="#sticker-UR" transform="translate(10,  0)" style="fill: red"/>
  <use data-copy-id="CORNERS-l28-o0" href="#sticker-DL" transform="translate( 0, 10)" style="fill: red"/>
  <use id="CORNERS-l30-o0" href="#sticker-UR" transform="translate( 0, 10)" style="fill: #26f"/>
  <use id="CORNERS-l27-o0" href="#sticker-UL" transform="translate(10, 10)" style="fill: #26f"/>
  <use id="CORNERS-l24-o0" href="#sticker-DR" transform="translate(10, 10)" style="fill: red"/>
</g>
<g id="BL" transform="translate(145, 35)">
  <use data-copy-id="CORNERS-l44-o0" href="#sticker-UL" transform="translate( 0,  0)" style="fill: orange"/>
  <use id="CORNERS-l47-o0" href="#sticker-DR" transform="translate( 0,  0)" style="fill: #26f"/>
  <use id="CORNERS-l42-o0" href="#sticker-DL" transform="translate(10,  0)" style="fill: #26f"/>
  <use data-copy-id="CORNERS-l40-o0" href="#sticker-UR" transform="translate(10,  0)" style="fill: orange"/>
  <use id="CORNERS-l60-o0" href="#sticker-DL" transform="translate( 0, 10)" style="fill: orange"/>
  <use id="CORNERS-l62-o0" href="#sticker-UR" transform="translate( 0, 10)" style="fill: #26f"/>
  <use id="CORNERS-l59-o0" href="#sticker-UL" transform="translate(10, 10)" style="fill: #26f"/>
  <use data-copy-id="CORNERS-l56-o0" href="#sticker-DR" transform="translate(10, 10)" style="fill: orange"/>
</g>

<g id="DL" transform="translate(45, 60)">
  <use data-copy-id="CORNERS-l52-o0" href="#sticker-UL" transform="translate( 0,  0)" style="fill: orange"/>
  <use id="CORNERS-l53-o0" href="#sticker-DR" transform="translate( 0,  0)" style="fill: yellow"/>
  <use id="CORNERS-l49-o0" href="#sticker-DL" transform="translate(10,  0)" style="fill: yellow"/>
  <use data-copy-id="CORNERS-l48-o0" href="#sticker-UR" transform="translate(10,  0)" style="fill: orange"/>
  <use data-copy-id="CORNERS-l56-o0" href="#sticker-DL" transform="translate( 0, 10)" style="fill: orange"/>
  <use id="CORNERS-l57-o0" href="#sticker-UR" transform="translate( 0, 10)" style="fill: yellow"/>
  <use id="CORNERS-l61-o0" href="#sticker-UL" transform="translate(10, 10)" style="fill: yellow"/>
  <use data-copy-id="CORNERS-l60-o0" href="#sticker-DR" transform="translate(10, 10)" style="fill: orange"/>
</g>
<g id="DR" transform="translate(65, 60)">
  <use data-copy-id="CORNERS-l20-o0" href="#sticker-UL" transform="translate( 0,  0)" style="fill: red"/>
  <use id="CORNERS-l21-o0" href="#sticker-DR" transform="translate( 0,  0)" style="fill: yellow"/>
  <use id="CORNERS-l17-o0" href="#sticker-DL" transform="translate(10,  0)" style="fill: yellow"/>
  <use data-copy-id="CORNERS-l16-o0" href="#sticker-UR" transform="translate(10,  0)" style="fill: red"/>
  <use data-copy-id="CORNERS-l24-o0" href="#sticker-DL" transform="translate( 0, 10)" style="fill: red"/>
  <use id="CORNERS-l25-o0" href="#sticker-UR" transform="translate( 0, 10)" style="fill: yellow"/>
  <use id="CORNERS-l29-o0" href="#sticker-UL" transform="translate(10, 10)" style="fill: yellow"/>
  <use data-copy-id="CORNERS-l28-o0" href="#sticker-DR" transform="translate(10, 10)" style="fill: red"/>
</g>

<g style="opacity: 0.3;">
<g id="IL" transform="translate(55, 35)">
  <use data-copy-id="CORNERS-l32-o0" href="#squished-sticker-UL" transform="translate( 0,  0)" style="fill: orange"/>
  <use id="CORNERS-l35-o0" href="#squished-sticker-DR" transform="translate( 0,  0)" style="fill: purple"/>
  <use id="CORNERS-l46-o0" href="#squished-sticker-DL" transform="translate(5,  0)" style="fill: purple"/>
  <use data-copy-id="CORNERS-l44-o0" href="#squished-sticker-UR" transform="translate(5,  0)" style="fill: orange"/>
  <use data-copy-id="CORNERS-l48-o0" href="#squished-sticker-DL" transform="translate( 0, 10)" style="fill: orange"/>
  <use id="CORNERS-l50-o0" href="#squished-sticker-UR" transform="translate( 0, 10)" style="fill: purple"/>
  <use id="CORNERS-l63-o0" href="#squished-sticker-UL" transform="translate(5, 10)" style="fill: purple"/>
  <use data-copy-id="CORNERS-l60-o0" href="#squished-sticker-DR" transform="translate(5, 10)" style="fill: orange"/>
</g>
<g id="IR" transform="translate(65, 35)">
  <use data-copy-id="CORNERS-l8-o0" href="#squished-sticker-UL" transform="translate( 0,  0)" style="fill: red"/>
  <use id="CORNERS-l11-o0" href="#squished-sticker-DR" transform="translate( 0,  0)" style="fill: purple"/>
  <use id="CORNERS-l6-o0" href="#squished-sticker-DL" transform="translate(5,  0)" style="fill: purple"/>
  <use data-copy-id="CORNERS-l4-o0" href="#squished-sticker-UR" transform="translate(5,  0)" style="fill: red"/>
  <use data-copy-id="CORNERS-l24-o0" href="#squished-sticker-DL" transform="translate( 0, 10)" style="fill: red"/>
  <use id="CORNERS-l26-o0" href="#squished-sticker-UR" transform="translate( 0, 10)" style="fill: purple"/>
  <use id="CORNERS-l23-o0" href="#squished-sticker-UL" transform="translate(5, 10)" style="fill: purple"/>
  <use data-copy-id="CORNERS-l20-o0" href="#squished-sticker-DR" transform="translate(5, 10)" style="fill: red"/>
</g>
</g>
</g>
</svg>`, pyraminxSVG = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.0//EN"
       "http://www.w3.org/TR/2001/REC-SVG-20050904/DTD/svg11.dtd">
<svg xmlns="http://www.w3.org/2000/svg" version="1.1" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-20 -20 546 480" preserveAspectRatio="xMidYMid meet">
  <defs>
  </defs>
  <title>pyraminx</title>
  <defs>
    <g id="stickerA" transform="scale(1, 0.577350269)">
      <path
         d="m 0,1.732050808 1,-1.732050808 1,1.732050808 z"
         stroke="black" stroke-width="0.04px" stroke-linecap="butt" stroke-linejoin="round"
      />
    </g>
    <g id="stickerV" transform="scale(1, 0.577350269)">
      <path
         d="m 0,0 1,1.732050808 1,-1.732050808 z"
         stroke="black" stroke-width="0.04px" stroke-linecap="butt" stroke-linejoin="round"
      />
    </g>
  </defs>

<!--        0 1 2 3 4 5 6 7 8 9 10   -->
<!--        | | | | | | | | | | |    -->
<!--    0 - L L L L L F R R R R R    -->
<!--    1 -   L L L F F F R R R      -->
<!--    2 -     L F F F F F R        -->
<!--    3 -       D D D D D          -->
<!--    4 -         D D D            -->
<!--    5 -           D              -->

  <g id="puzzle" transform="translate(5, 5) scale(40, 69.28203232)">
    <!-- CORNERS -->
    <use id="CORNERS-l0-o0" href="#stickerV" transform="translate(5.2, 1.066666667)" style="fill: limegreen"/>
    <use id="CORNERS-l0-o1" href="#stickerA" transform="translate(3, 0)" style="fill: red"/>
    <use id="CORNERS-l0-o2" href="#stickerA" transform="translate(7.4, 0)" style="fill: #26f"/>

    <use id="CORNERS-l3-o0" href="#stickerA" transform="translate(4.2, 3.2)" style="fill: yellow"/>
    <use id="CORNERS-l3-o1" href="#stickerA" transform="translate(2, 1)" style="fill: red"/>
    <use id="CORNERS-l3-o2" href="#stickerV" transform="translate(4.2, 2.066666667)" style="fill: limegreen"/>

    <use id="CORNERS-l2-o0" href="#stickerA" transform="translate(6.2, 3.2)" style="fill: yellow"/>
    <use id="CORNERS-l2-o1" href="#stickerV" transform="translate(6.2, 2.066666667)" style="fill: limegreen"/>
    <use id="CORNERS-l2-o2" href="#stickerA" transform="translate(8.4, 1)" style="fill: #26f"/>

    <use id="CORNERS-l1-o1" href="#stickerA" transform="translate(9.4, 0)" style="fill: #26f"/>
    <use id="CORNERS-l1-o2" href="#stickerA" transform="translate(1, 0)" style="fill: red"/>
    <use id="CORNERS-l1-o0" href="#stickerA" transform="translate(5.2, 4.2)" style="fill: yellow"/>

    <!-- "TIPS" -->
    <!-- CORNERS2 -->
    <use id="CORNERS2-l0-o0" href="#stickerA" transform="translate(5.2, 0.066666667)" style="fill: limegreen"/>
    <use id="CORNERS2-l0-o1" href="#stickerV" transform="translate(4, 0)" style="fill: red"/>
    <use id="CORNERS2-l0-o2" href="#stickerV" transform="translate(6.4, 0)" style="fill: #26f"/>

    <use id="CORNERS2-l3-o0" href="#stickerV" transform="translate(3.2, 3.2)" style="fill: yellow"/>
    <use id="CORNERS2-l3-o1" href="#stickerV" transform="translate(2, 2)" style="fill: red"/>
    <use id="CORNERS2-l3-o2" href="#stickerA" transform="translate(3.2, 2.066666667)" style="fill: limegreen"/>

    <use id="CORNERS2-l2-o0" href="#stickerV" transform="translate(7.2, 3.2)" style="fill: yellow"/>
    <use id="CORNERS2-l2-o1" href="#stickerA" transform="translate(7.2, 2.066666667)" style="fill: limegreen"/>
    <use id="CORNERS2-l2-o2" href="#stickerV" transform="translate(8.4, 2)" style="fill: #26f"/>

    <use id="CORNERS2-l1-o1" href="#stickerV" transform="translate(10.4,0)" style="fill: #26f"/>
    <use id="CORNERS2-l1-o2" href="#stickerV" transform="translate(0, 0)" style="fill: red"/>
    <use id="CORNERS2-l1-o0" href="#stickerV" transform="translate(5.2, 5.2)" style="fill: yellow"/>

    <!-- EDGES -->
    <use id="EDGES-l0-o0" href="#stickerV" transform="translate(3, 1)" style="fill: red"/>
    <use id="EDGES-l0-o1" href="#stickerA" transform="translate(4.2, 1.066666667)" style="fill: limegreen"/>

    <use id="EDGES-l5-o0" href="#stickerA" transform="translate(6.2, 1.066666667)" style="fill: limegreen"/>
    <use id="EDGES-l5-o1" href="#stickerV" transform="translate(7.4, 1)" style="fill: #26f"/>

    <use id="EDGES-l1-o0" href="#stickerV" transform="translate(8.4, 0)" style="fill: #26f"/>
    <use id="EDGES-l1-o1" href="#stickerV" transform="translate(2, 0)" style="fill: red"/>

    <use id="EDGES-l2-o0" href="#stickerV" transform="translate(5.2, 3.2)" style="fill: yellow"/>
    <use id="EDGES-l2-o1" href="#stickerA" transform="translate(5.2, 2.066666667)" style="fill: limegreen"/>

    <use id="EDGES-l3-o0" href="#stickerV" transform="translate(9.4, 1)" style="fill: #26f"/>
    <use id="EDGES-l3-o1" href="#stickerV" transform="translate(6.2, 4.2)" style="fill: yellow"/>

    <use id="EDGES-l4-o0" href="#stickerV" transform="translate(4.2, 4.2)" style="fill: yellow"/>
    <use id="EDGES-l4-o1" href="#stickerV" transform="translate(1, 1)" style="fill: red"/>
  </g>

</svg>`, sq1HyperOrbitJSON, sq1HyperOrbitSVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="360px" height="552px" viewBox="0 0 360 552" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
    <!-- Generator: Sketch 59.1 (86144) - https://sketch.com -->
    <title>sq1-fancy</title>
    <desc>Created with Sketch.</desc>
    <!-- stroke="none" -->
    <g id="sq1-fancy" stroke="#888" stroke-width="0.25" fill="none" fill-rule="evenodd">
        <g id="EQUATOR" transform="translate(24.000000, 264.000000)">
            <rect id="EQUATOR-l1-o3" style="fill: red" x="168" y="0" width="24" height="24"></rect>
            <rect id="EQUATOR-l1-o4" style="fill: red" x="192" y="0" width="24" height="24"></rect>
            <rect id="EQUATOR-l1-o5" style="fill: limegreen" x="216" y="0" width="24" height="24"></rect>
            <rect id="EQUATOR-l1-o2" style="fill: limegreen" x="240" y="0" width="24" height="24"></rect>
            <rect id="EQUATOR-l1-o1" style="fill: limegreen" x="264" y="0" width="24" height="24"></rect>
            <rect id="EQUATOR-l1-o0" style="fill: orange" x="288" y="0" width="24" height="24"></rect>
            <rect id="EQUATOR-l0-o3" style="fill: orange" x="0" y="0" width="24" height="24"></rect>
            <rect id="EQUATOR-l0-o4" style="fill: orange" x="24" y="0" width="24" height="24"></rect>
            <rect id="EQUATOR-l0-o5" style="fill: #26f" x="48" y="0" width="24" height="24"></rect>
            <rect id="EQUATOR-l0-o2" style="fill: #26f" x="72" y="0" width="24" height="24"></rect>
            <rect id="EQUATOR-l0-o1" style="fill: #26f" x="96" y="0" width="24" height="24"></rect>
            <rect id="EQUATOR-l0-o0" style="fill: red" x="120" y="0" width="24" height="24"></rect>
        </g>
        <g id="BOTTOM" transform="translate(41.000000, 257.000000)" stroke-linejoin="round">
            <g id="WEDGES-23" transform="translate(130.000000, 88.588457) rotate(120.000000) translate(-130.000000, -88.588457) translate(82.000000, 22.588457)">
                <polygon id="WEDGES-l23-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l23-o7" style="fill: red" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l23-o6" style="fill: red" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l23-o5" style="fill: red" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l23-o4" style="fill: red" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l23-o3" style="fill: white" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l23-o2" style="fill: white" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l23-o1" style="fill: white" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l23-o0" style="fill: red" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-22" transform="translate(97.157677, 115.157677) rotate(90.000000) translate(-97.157677, -115.157677) translate(49.157677, 49.157677)">
                <polygon id="WEDGES-l22-o8" style="fill: #26f" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l22-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l22-o6" style="fill: #26f" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l22-o5" style="fill: #26f" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l22-o4" style="fill: white" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l22-o3" style="fill: #26f" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l22-o2" style="fill: white" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l22-o1" style="fill: white" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l22-o0" style="fill: #26f" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-21" transform="translate(82.000000, 154.588457) rotate(60.000000) translate(-82.000000, -154.588457) translate(34.000000, 88.588457)">
                <polygon id="WEDGES-l21-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l21-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l21-o6" style="fill: #D8D8D8" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l21-o5" style="fill: #26f" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l21-o4" style="fill: #26f" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l21-o3" style="fill: #26f" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l21-o2" style="fill: #26f" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l21-o1" style="fill: white" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l21-o0" style="fill: #26f" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-20" transform="translate(88.588457, 196.315353) rotate(30.000000) translate(-88.588457, -196.315353) translate(40.588457, 130.315353)">
                <polygon id="WEDGES-l20-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l20-o7" style="fill: #26f" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l20-o6" style="fill: #26f" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l20-o5" style="fill: #26f" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l20-o4" style="fill: #26f" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l20-o3" style="fill: white" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l20-o2" style="fill: white" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l20-o1" style="fill: white" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l20-o0" style="fill: #26f" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-19" transform="translate(67.157677, 163.157677)">
                <polygon id="WEDGES-l19-o8" style="fill: orange" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l19-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l19-o6" style="fill: orange" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l19-o5" style="fill: orange" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l19-o4" style="fill: white" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l19-o3" style="fill: orange" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l19-o2" style="fill: white" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l19-o1" style="fill: white" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l19-o0" style="fill: orange" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-18" transform="translate(154.588457, 244.315353) scale(-1, -1) rotate(150.000000) translate(-154.588457, -244.315353) translate(106.588457, 178.315353)">
                <polygon id="WEDGES-l18-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l18-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l18-o6" style="fill: #D8D8D8" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l18-o5" style="fill: orange" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l18-o4" style="fill: orange" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l18-o3" style="fill: orange" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l18-o2" style="fill: orange" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l18-o1" style="fill: white" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l18-o0" style="fill: orange" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-17" transform="translate(196.315353, 237.726896) scale(-1, -1) rotate(120.000000) translate(-196.315353, -237.726896) translate(148.315353, 171.726896)">
                <polygon id="WEDGES-l17-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l17-o7" style="fill: orange" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l17-o6" style="fill: orange" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l17-o5" style="fill: orange" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l17-o4" style="fill: orange" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l17-o3" style="fill: white" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l17-o2" style="fill: white" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l17-o1" style="fill: white" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l17-o0" style="fill: orange" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-16" transform="translate(229.157677, 211.157677) scale(-1, -1) rotate(90.000000) translate(-229.157677, -211.157677) translate(181.157677, 145.157677)">
                <polygon id="WEDGES-l16-o8" style="fill: limegreen" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l16-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l16-o6" style="fill: limegreen" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l16-o5" style="fill: limegreen" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l16-o4" style="fill: white" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l16-o3" style="fill: limegreen" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l16-o2" style="fill: white" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l16-o1" style="fill: white" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l16-o0" style="fill: limegreen" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-15" transform="translate(244.315353, 171.726896) scale(-1, -1) rotate(60.000000) translate(-244.315353, -171.726896) translate(196.315353, 105.726896)">
                <polygon id="WEDGES-l15-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l15-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l15-o6" style="fill: #D8D8D8" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l15-o5" style="fill: limegreen" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l15-o4" style="fill: limegreen" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l15-o3" style="fill: limegreen" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l15-o2" style="fill: limegreen" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l15-o1" style="fill: white" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l15-o0" style="fill: limegreen" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-14" transform="translate(237.726896, 130.000000) scale(-1, -1) rotate(30.000000) translate(-237.726896, -130.000000) translate(189.726896, 64.000000)">
                <polygon id="WEDGES-l14-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l14-o7" style="fill: limegreen" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l14-o6" style="fill: limegreen" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l14-o5" style="fill: limegreen" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l14-o4" style="fill: limegreen" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l14-o3" style="fill: white" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l14-o2" style="fill: white" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l14-o1" style="fill: white" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l14-o0" style="fill: limegreen" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-13" transform="translate(211.157677, 97.157677) scale(-1, -1) translate(-211.157677, -97.157677) translate(163.157677, 31.157677)">
                <polygon id="WEDGES-l13-o8" style="fill: red" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l13-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l13-o6" style="fill: red" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l13-o5" style="fill: red" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l13-o4" style="fill: white" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l13-o3" style="fill: red" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l13-o2" style="fill: white" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l13-o1" style="fill: white" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l13-o0" style="fill: red" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-12" transform="translate(171.726896, 82.000000) rotate(150.000000) translate(-171.726896, -82.000000) translate(123.726896, 16.000000)">
                <polygon id="WEDGES-l12-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l12-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l12-o6" style="fill: #D8D8D8" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l12-o5" style="fill: red" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l12-o4" style="fill: red" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l12-o3" style="fill: red" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l12-o2" style="fill: red" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l12-o1" style="fill: white" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l12-o0" style="fill: red" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
        </g>
        <g id="TOP" transform="translate(41.000000, -31.000000)" stroke-linejoin="round">
            <g id="WEDGES-11" transform="translate(154.588457, 244.315353) scale(-1, -1) rotate(150.000000) translate(-154.588457, -244.315353) translate(106.588457, 178.315353)">
                <polygon id="WEDGES-l11-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l11-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l11-o6" style="fill: #D8D8D8" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l11-o5" style="fill: red" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l11-o4" style="fill: red" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l11-o3" style="fill: red" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l11-o2" style="fill: red" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l11-o1" style="fill: yellow" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l11-o0" style="fill: red" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-10" transform="translate(196.315353, 237.726896) scale(-1, -1) rotate(120.000000) translate(-196.315353, -237.726896) translate(148.315353, 171.726896)">
                <polygon id="WEDGES-l10-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l10-o7" style="fill: red" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l10-o6" style="fill: red" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l10-o5" style="fill: red" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l10-o4" style="fill: red" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l10-o3" style="fill: yellow" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l10-o2" style="fill: yellow" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l10-o1" style="fill: yellow" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l10-o0" style="fill: red" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-9" transform="translate(229.157677, 211.157677) scale(-1, -1) rotate(90.000000) translate(-229.157677, -211.157677) translate(181.157677, 145.157677)">
                <polygon id="WEDGES-l9-o8" style="fill: limegreen" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l9-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l9-o6" style="fill: limegreen" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l9-o5" style="fill: limegreen" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l9-o4" style="fill: yellow" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l9-o3" style="fill: limegreen" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l9-o2" style="fill: yellow" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l9-o1" style="fill: yellow" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l9-o0" style="fill: limegreen" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-8" transform="translate(244.315353, 171.726896) scale(-1, -1) rotate(60.000000) translate(-244.315353, -171.726896) translate(196.315353, 105.726896)">
                <polygon id="WEDGES-l8-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l8-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l8-o6" style="fill: #D8D8D8" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l8-o5" style="fill: limegreen" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l8-o4" style="fill: limegreen" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l8-o3" style="fill: limegreen" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l8-o2" style="fill: limegreen" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l8-o1" style="fill: yellow" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l8-o0" style="fill: limegreen" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-7" transform="translate(237.726896, 130.000000) scale(-1, -1) rotate(30.000000) translate(-237.726896, -130.000000) translate(189.726896, 64.000000)">
                <polygon id="WEDGES-l7-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l7-o7" style="fill: limegreen" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l7-o6" style="fill: limegreen" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l7-o5" style="fill: limegreen" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l7-o4" style="fill: limegreen" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l7-o3" style="fill: yellow" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l7-o2" style="fill: yellow" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l7-o1" style="fill: yellow" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l7-o0" style="fill: limegreen" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-6" transform="translate(211.157677, 97.157677) scale(-1, -1) translate(-211.157677, -97.157677) translate(163.157677, 31.157677)">
                <polygon id="WEDGES-l6-o8" style="fill: orange" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l6-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l6-o6" style="fill: orange" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l6-o5" style="fill: orange" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l6-o4" style="fill: yellow" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l6-o3" style="fill: orange" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l6-o2" style="fill: yellow" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l6-o1" style="fill: yellow" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l6-o0" style="fill: orange" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-5" transform="translate(171.726896, 82.000000) rotate(150.000000) translate(-171.726896, -82.000000) translate(123.726896, 16.000000)">
                <polygon id="WEDGES-l5-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l5-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l5-o6" style="fill: #D8D8D8" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l5-o5" style="fill: orange" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l5-o4" style="fill: orange" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l5-o3" style="fill: orange" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l5-o2" style="fill: orange" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l5-o1" style="fill: yellow" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l5-o0" style="fill: orange" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-4" transform="translate(130.000000, 88.588457) rotate(120.000000) translate(-130.000000, -88.588457) translate(82.000000, 22.588457)">
                <polygon id="WEDGES-l4-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l4-o7" style="fill: orange" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l4-o6" style="fill: orange" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l4-o5" style="fill: orange" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l4-o4" style="fill: orange" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l4-o3" style="fill: yellow" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l4-o2" style="fill: yellow" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l4-o1" style="fill: yellow" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l4-o0" style="fill: orange" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-3" transform="translate(97.157677, 115.157677) rotate(90.000000) translate(-97.157677, -115.157677) translate(49.157677, 49.157677)">
                <polygon id="WEDGES-l3-o8" style="fill: #26f" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l3-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l3-o6" style="fill: #26f" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l3-o5" style="fill: #26f" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l3-o4" style="fill: yellow" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l3-o3" style="fill: #26f" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l3-o2" style="fill: yellow" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l3-o1" style="fill: yellow" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l3-o0" style="fill: #26f" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-2" transform="translate(82.000000, 154.588457) rotate(60.000000) translate(-82.000000, -154.588457) translate(34.000000, 88.588457)">
                <polygon id="WEDGES-l2-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l2-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l2-o6" style="fill: #D8D8D8" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l2-o5" style="fill: #26f" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l2-o4" style="fill: #26f" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l2-o3" style="fill: #26f" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l2-o2" style="fill: #26f" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l2-o1" style="fill: yellow" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l2-o0" style="fill: #26f" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-1" transform="translate(88.588457, 196.315353) rotate(30.000000) translate(-88.588457, -196.315353) translate(40.588457, 130.315353)">
                <polygon id="WEDGES-l1-o8" style="fill: #D8D8D8" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l1-o7" style="fill: #26f" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l1-o6" style="fill: #26f" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l1-o5" style="fill: #26f" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l1-o4" style="fill: #26f" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l1-o3" style="fill: yellow" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l1-o2" style="fill: yellow" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l1-o1" style="fill: yellow" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l1-o0" style="fill: #26f" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
            <g id="WEDGES-0" transform="translate(67.157677, 163.157677)">
                <polygon id="WEDGES-l0-o8" style="fill: red" points="25.723 70.277 40.574 95.999 -2.27373675e-13 96"></polygon>
                <polygon id="WEDGES-l0-o7" style="fill: #D8D8D8" points="70.2768775 96 60.8615612 131.138439 40.5741225 95.9988775"></polygon>
                <polygon id="WEDGES-l0-o6" style="fill: red" points="70.2768775 96 40.574 95.999 25.7231225 70.2768775"></polygon>
                <polygon id="WEDGES-l0-o5" style="fill: red" points="48.0001225 47.9995 68.287 47.9995 78.4307806 65.5692194"></polygon>
                <polygon id="WEDGES-l0-o4" style="fill: yellow" points="60.8615 35.1385 68.287 47.9995 48 48"></polygon>
                <polygon id="WEDGES-l0-o3" style="fill: red" points="83.1384388 48 78.4307806 65.5692194 68.2870612 47.9994388"></polygon>
                <polygon id="WEDGES-l0-o2" style="fill: yellow" points="83.1384388 48 68.287 47.9995 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l0-o1" style="fill: yellow" points="96 0 83.1384388 48 60.8615612 35.1384388"></polygon>
                <polygon id="WEDGES-l0-o0" style="fill: red" points="70.2768775 96 25.7231225 70.2768775 48.0001225 47.9995 78.4307806 65.5692194"></polygon>
            </g>
        </g>
        <g id="DIAGONALS" transform="translate(168.861561, 1.019238)" stroke="#000000" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">
            <line x1="0" y1="287.842323" x2="70.2768775" y2="550.119201" id="BOTTOM"></line>
            <line x1="0.15767665" y1="262.276878" x2="70.4345542" y2="2.27488928e-16" id="TOP"></line>
        </g>
    </g>
</svg>`, triQuadJSON, triQuadSVG = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<!-- Created with Inkscape (http://www.inkscape.org/) -->

<svg
   width="320"
   height="250"
   viewBox="0 0 84.666665 66.145831"
   version="1.1"
   id="svg5"
   inkscape:version="1.2.2 (b0a84865, 2022-12-01)"
   sodipodi:docname="TriQuad.svg"
   xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape"
   xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd"
   xmlns="http://www.w3.org/2000/svg"
   xmlns:svg="http://www.w3.org/2000/svg">
  <sodipodi:namedview
     id="namedview7"
     pagecolor="#ffffff"
     bordercolor="#000000"
     borderopacity="0.25"
     inkscape:showpageshadow="2"
     inkscape:pageopacity="0.0"
     inkscape:pagecheckerboard="0"
     inkscape:deskcolor="#d1d1d1"
     inkscape:document-units="mm"
     showgrid="false"
     inkscape:zoom="2.8284271"
     inkscape:cx="202.93965"
     inkscape:cy="135.23417"
     inkscape:window-width="1728"
     inkscape:window-height="945"
     inkscape:window-x="0"
     inkscape:window-y="38"
     inkscape:window-maximized="0"
     inkscape:current-layer="layer1" />
  <defs
     id="defs2" />
  <g stroke="black" stroke-width="0.36px" >
    <rect
       style="fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       id="rect15738"
       width="11.707812"
       height="4.0348959"
       x="24.27552"
       y="16.734896" />
    <rect
       style="fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       id="rect15740"
       width="11.90625"
       height="3.6380208"
       x="24.606249"
       y="44.846874" />
    <rect
       style="fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       id="rect15742"
       width="3.96875"
       height="11.641666"
       x="43.65625"
       y="27.516666" />
    <rect
       style="fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       id="rect15744"
       width="10.318749"
       height="7.4744792"
       x="63.63229"
       y="42.664062" />
    <rect
       style="fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       id="rect15746"
       width="10.583333"
       height="8.2020836"
       x="65.021355"
       y="16.536459" />
    <rect
       style="fill:#000000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       id="rect15736"
       width="5.8869791"
       height="10.847917"
       x="13.295312"
       y="27.252083" />
    <path
       style="fill:#ffff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 26.625856,38.003684 8.676292,0.11123 -3.89321,-5.33926 z"
       id="CORNER_U-l0-o3" />
    <path
       id="BIG_CENTERS-l3-o0"
       style="fill:#ffff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 35.191134 37.892261 L 26.514661 38.22609 L 26.796297 45.144014 A 1.4187645 1.4461632 0 0 1 26.980782 45.131095 A 1.4187645 1.4461632 0 0 1 28.3993 46.577002 A 1.4187645 1.4461632 0 0 1 26.980782 48.023425 A 1.4187645 1.4461632 0 0 1 26.913603 48.020841 L 27.293424 57.358256 L 32.187699 57.469877 L 33.669263 47.813619 A 1.4187645 1.4461632 0 0 1 33.666679 47.812585 A 1.4187645 1.4461632 0 0 1 33.468758 47.726286 A 1.4187645 1.4461632 0 0 1 33.464624 47.723702 A 1.4187645 1.4461632 0 0 1 33.281689 47.606913 A 1.4187645 1.4461632 0 0 1 33.278589 47.604329 A 1.4187645 1.4461632 0 0 1 33.113741 47.458602 A 1.4187645 1.4461632 0 0 1 32.973698 47.28962 A 1.4187645 1.4461632 0 0 1 32.970597 47.284969 A 1.4187645 1.4461632 0 0 1 32.861043 47.100484 A 1.4187645 1.4461632 0 0 1 32.855876 47.091182 A 1.4187645 1.4461632 0 0 1 32.775777 46.892745 A 1.4187645 1.4461632 0 0 1 32.773193 46.88396 A 1.4187645 1.4461632 0 0 1 32.724618 46.678288 A 1.4187645 1.4461632 0 0 1 32.722034 46.663818 A 1.4187645 1.4461632 0 0 1 32.705497 46.44471 A 1.4187645 1.4461632 0 0 1 32.725651 46.205448 A 1.4187645 1.4461632 0 0 1 32.729785 46.184261 A 1.4187645 1.4461632 0 0 1 32.78818 45.962052 A 1.4187645 1.4461632 0 0 1 32.792314 45.950167 A 1.4187645 1.4461632 0 0 1 32.892049 45.728992 A 1.4187645 1.4461632 0 0 1 33.030025 45.52487 A 1.4187645 1.4461632 0 0 1 33.032609 45.522286 A 1.4187645 1.4461632 0 0 1 33.19849 45.350203 A 1.4187645 1.4461632 0 0 1 33.206759 45.342969 A 1.4187645 1.4461632 0 0 1 33.401579 45.201375 A 1.4187645 1.4461632 0 0 1 33.857365 45.025675 A 1.4187645 1.4461632 0 0 1 34.100761 44.999837 L 35.191134 37.892261 z " />
    <path
       style="fill:#ffff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 32.410048,57.136014 5.89543,0.44494 2.8921,-12.5695 -7.00778,-1.44605 z"
       id="SMALL_CENTERS-l7-o0" />
    <path
       style="fill:#ffff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 35.524618,38.337384 -1.00111,5.00555 6.67407,1.55729 z"
       id="EDGES-l0-o1" />
    <path
       style="fill:#ffff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 38.305478,57.247244 3.00333,-11.79085 4.78308,5.78419 z"
       id="CORNERS-l0-o2" />
    <path
       style="fill:#ffff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 22.51018,57.358484 -3.003333,-12.5695 7.119009,-1.44605 0.667406,14.23802 z"
       id="SMALL_CENTERS-l6-o0" />
    <path
       style="fill:#ffff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 16.442944,47.349782 22.51018,57.358484 19.395614,44.900224 Z"
       id="CORNERS-l3-o1"
       sodipodi:nodetypes="cccc" />
    <path
       style="fill:#ffff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 19.506848,44.566524 6.896539,-6.67407 -0.111236,5.56172 z"
       id="EDGES-l3-o0" />
    <path
       style="fill:#ffff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 29.295488,64.255014 -6.674074,-6.89653 h 9.677404 l 0.3337,4.11567 z"
       id="path999"
       sodipodi:nodetypes="ccccc" />
    <path
       style="fill:#ffff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 32.521288,61.362924 -0.11124,-3.89321 5.45049,0.11124 z"
       id="EDGES-l4-o0"
       sodipodi:nodetypes="cccc" />
    <path
       style="fill:#8800dd;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 26.848325,27.509764 8.676293,-0.11123 -3.89321,5.33926 z"
       id="CORNER_U-l0-o1" />
    <path
       id="BIG_CENTERS-l1-o0"
       style="fill:#8800dd;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 32.409908 8.0439535 L 27.515633 8.1550578 L 27.124959 17.753955 A 1.4187645 1.4461632 0 0 1 28.3993 19.192627 A 1.4187645 1.4461632 0 0 1 27.007654 20.638017 L 26.736869 27.287223 L 35.413342 27.621053 L 34.305916 20.403923 A 1.4187645 1.4461632 0 0 1 33.99224 20.440613 A 1.4187645 1.4461632 0 0 1 32.573206 18.994189 A 1.4187645 1.4461632 0 0 1 33.868734 17.553967 L 32.409908 8.0439535 z " />
    <path
       style="fill:#8800dd;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 32.632518,8.3774337 5.89543,-0.44494 2.8921,12.5695003 -7.00778,1.44605 z"
       id="SMALL_CENTERS-l2-o0" />
    <path
       style="fill:#8800dd;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 35.747088,27.176064 -1.00111,-5.00555 6.67407,-1.55729 z"
       id="EDGES-l1-o0" />
    <path
       style="fill:#8800dd;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 38.527948,8.2662037 3.00333,11.7908503 4.78308,-5.78419 z"
       id="CORNERS-l1-o1" />
    <path
       style="fill:#8800dd;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 22.732649,8.1549637 -3.003333,12.5695003 7.119009,1.44605 0.667403,-14.2380203 z"
       id="SMALL_CENTERS-l3-o0" />
    <path
       style="fill:#8800dd;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 16.665413,18.631388 22.732649,8.1549637 19.618083,21.548667 Z"
       id="CORNERS-l2-o2"
       sodipodi:nodetypes="cccc" />
    <path
       style="fill:#8800dd;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 19.729317,20.946924 6.896539,6.67407 -0.111236,-5.56172 z"
       id="EDGES-l2-o1" />
    <path
       style="fill:#8800dd;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 29.517958,1.2584335 22.843883,8.154963 h 9.677405 l 0.3337,-4.1156695 z"
       id="path1220"
       sodipodi:nodetypes="ccccc" />
    <path
       style="fill:#8800dd;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 32.743758,4.1505235 -0.11124,3.8932095 5.45049,-0.11124 z"
       id="EDGES-l7-o1"
       sodipodi:nodetypes="cccc" />
    <path
       style="fill:#ffa500;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 25.457888,37.131548 -0.11123,-8.676293 5.33926,3.89321 z"
       id="CORNER_U-l0-o2" />
    <path
       id="BIG_CENTERS-l2-o0"
       style="fill:#ffa500;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 25.568982 28.566732 L 17.670239 29.778544 A 1.4187645 1.4461632 0 0 1 17.683675 29.974398 A 1.4187645 1.4461632 0 0 1 16.265157 31.420821 A 1.4187645 1.4461632 0 0 1 14.865759 30.208492 L 5.9918823 31.569649 L 6.1029867 36.463924 L 15.111739 36.830827 A 1.4187645 1.4461632 0 0 1 16.52974 35.407658 A 1.4187645 1.4461632 0 0 1 17.948258 36.853564 A 1.4187645 1.4461632 0 0 1 17.944641 36.946065 L 25.235669 37.242688 L 25.568982 28.566732 z " />
    <path
       style="fill:#ffa500;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 6.3255586,31.347355 -0.44494,-5.89543 12.5694994,-2.8921 1.44605,7.00778 z"
       id="SMALL_CENTERS-l4-o0" />
    <path
       style="fill:#ffa500;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 25.124188,28.232785 -5.00555,1.00111 -1.55729,-6.67407 z"
       id="EDGES-l2-o0" />
    <path
       style="fill:#ffa500;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 6.2143286,25.451925 19.12771,21.980873 16.804661,19.255769 Z"
       id="CORNERS-l2-o1"
       sodipodi:nodetypes="cccc" />
    <path
       style="fill:#ffa500;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 6.1030886,41.247224 18.672588,44.250557 20.118638,37.131548 5.8806186,36.464145 Z"
       id="SMALL_CENTERS-l5-o0" />
    <path
       style="fill:#ffa500;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 16.766601,46.846738 6.1030886,41.247224 18.561348,44.36179 Z"
       id="CORNERS-l3-o2"
       sodipodi:nodetypes="cccc" />
    <path
       style="fill:#ffa500;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 18.895048,44.250556 6.67407,-6.896539 -5.56172,0.111236 z"
       id="EDGES-l3-o1" />
    <path
       style="fill:#ff0000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 37.339636,37.020296 0.11123,-8.676293 -5.33926,3.89321 z"
       id="CORNER_U-l0-o0" />
    <path
       id="BIG_CENTERS-l0-o0"
       style="fill:#ff0000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 37.228219 28.455111 L 37.562048 37.131584 L 44.151827 36.863383 A 1.4187645 1.4461632 0 0 1 44.148726 36.787419 A 1.4187645 1.4461632 0 0 1 45.567761 35.341512 A 1.4187645 1.4461632 0 0 1 46.985763 36.748145 L 56.694214 36.35282 L 56.805835 31.458545 L 46.577519 29.889132 A 1.4187645 1.4461632 0 0 1 45.170886 31.156238 A 1.4187645 1.4461632 0 0 1 43.751851 29.709814 A 1.4187645 1.4461632 0 0 1 43.774072 29.459184 L 37.228219 28.455111 z " />
    <path
       style="fill:#ff0000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 56.471966,31.236103 0.44494,-5.89543 -12.5695,-2.8921 -1.44605,7.00778 z"
       id="SMALL_CENTERS-l1-o0" />
    <path
       style="fill:#ff0000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 37.673336,28.121533 5.00555,1.00111 1.55729,-6.67407 z"
       id="EDGES-l1-o1" />
    <path
       style="fill:#ff0000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 56.583196,25.340673 -11.79085,-3.00333 5.78419,-4.78308 z"
       id="CORNERS-l1-o2" />
    <path
       style="fill:#ff0000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 56.694436,41.135972 -12.5695,3.003333 -1.44605,-7.119009 14.23802,-0.667403 z"
       id="SMALL_CENTERS-l0-o0" />
    <path
       style="fill:#ff0000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 48.463076,48.699917 8.23136,-7.563945 -12.45826,3.114566 z"
       id="CORNERS-l0-o1" />
    <path
       style="fill:#ff0000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 43.902476,44.139304 -6.67407,-6.896539 5.56172,0.111236 z"
       id="EDGES-l0-o0" />
    <path
       id="BIG_CENTERS-l4-o0"
       style="fill:#00ff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 66.084338 35.995219 L 61.806047 38.374919 L 65.131942 46.747534 A 1.4187645 1.4461632 0 0 1 65.411511 46.718595 A 1.4187645 1.4461632 0 0 1 66.830029 48.164502 A 1.4187645 1.4461632 0 0 1 66.177873 49.380448 L 69.118262 56.782064 L 76.433577 52.105347 L 72.678251 46.259709 A 1.4187645 1.4461632 0 0 1 71.893803 46.502071 A 1.4187645 1.4461632 0 0 1 70.474768 45.055648 A 1.4187645 1.4461632 0 0 1 71.124858 43.841252 L 66.084338 35.995219 z " />
    <path
       style="fill:#00ff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 61.782948,38.775304 -5.31064,2.5983 3.8633,12.30575 6.77659,-2.29738 z"
       id="SMALL_CENTERS-l8-o0" />
    <path
       style="fill:#00ff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 68.605258,56.567014 -1.6684,-4.82433 -6.54498,2.03262 z"
       id="EDGES-l4-o1" />
    <path
       style="fill:#00ff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 56.641118,41.661474 3.37348,11.69033 -7.05188,-2.57016 z"
       id="CORNERS-l0-o0" />
    <path
       style="fill:#00ff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 70.210328,33.575674 8.94888,9.32363 -5.4096,4.84846 -7.77783,-11.94454 z"
       id="SMALL_CENTERS-l9-o0" />
    <path
       style="fill:#00ff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 76.864042,34.005903 -6.653714,-0.430229 8.98856,9.1714 z"
       id="CORNERS-l4-o2"
       sodipodi:nodetypes="cccc" />
    <path
       style="fill:#00ff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 79.271738,43.091204 -2.57317,9.24577 -2.71737,-4.85397 z"
       id="EDGES-l5-o0" />
    <path
       id="BIG_CENTERS-l5-o0"
       style="fill:#2266ff;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 71.530001 11.491805 L 68.202039 17.076994 A 1.4187645 1.4461632 0 0 1 68.814404 18.266585 A 1.4187645 1.4461632 0 0 1 67.395886 19.713009 A 1.4187645 1.4461632 0 0 1 66.731844 19.54351 L 61.728015 27.941447 L 65.766528 30.70872 L 72.055033 23.685893 A 1.4187645 1.4461632 0 0 1 71.533101 22.566064 A 1.4187645 1.4461632 0 0 1 72.952136 21.120158 A 1.4187645 1.4461632 0 0 1 73.964478 21.553206 L 78.979159 15.953031 L 71.530001 11.491805 z " />
    <path
       style="fill:#2266ff;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 66.135278,30.550754 4.69448,3.59388 9.29012,-8.94709 -5.0791,-5.04011 z"
       id="SMALL_CENTERS-l10-o0" />
    <path
       style="fill:#2266ff;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 79.015288,16.508154 -3.57346,3.64529 4.73882,4.95094 z"
       id="EDGES-l6-o1" />
    <path
       style="fill:#2266ff;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 71.012098,33.865134 8.95782,-8.23416 -3.12323,8.383912 z"
       id="CORNERS-l4-o1"
       sodipodi:nodetypes="cccc" />
    <path
       style="fill:#2266ff;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 57.722308,25.327844 4.35253,-12.16831 6.75248,2.67868 -7.2206,12.2894 z"
       id="SMALL_CENTERS-l11-o0" />
    <path
       style="fill:#2266ff;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 55.884858,14.300954 1.83745,11.02689 4.19858,-12.13592 z"
       id="CORNERS-l1-o0" />
    <path
       style="fill:#2266ff;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 62.196388,12.973214 9.42272,-1.82149 -3.13206,4.59732 z"
       id="EDGES-l7-o0" />
    <path
       style="fill:#ff0000;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 56.881638,40.784544 4.33814,-7.34148 -4.11567,-7.78641 z"
       id="CORNER_R-l0-o0" />
    <path
       style="fill:#00ff00;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 57.01393,41.025095 13.215848,-7.359561 -9.01,-0.3337 z"
       id="CORNER_R-l0-o1"
       sodipodi:nodetypes="cccc" />
    <path
       style="fill:#2266ff;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 57.549048,25.879124 3.44826,7.00777 8.89876,0.55617 z"
       id="CORNER_R-l0-o2" />
    <path
       style="fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 76.795311,34.065104 3.241146,-8.73125 -0.79375,17.396354 z"
       id="CORNERS-l4-o0" />
    <path
       style="fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 79.176561,42.531771 3.704167,1.653645 0.926041,-19.446874 -3.836458,0.727604 z"
       id="SMALL_CENTERS-l12-o0" />
    <path
       style="fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 79.176561,42.664062 -2.315104,9.855729 6.151562,-8.334375 z"
       id="EDGES-l5-o1"
       sodipodi:nodetypes="cccc" />
    <path
       style="fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="m 80.168749,25.333854 -0.727604,-8.665104 4.43177,8.003646 z"
       id="EDGES-l6-o0"
       sodipodi:nodetypes="cccc" />
    <path
       style="fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 22.357291,57.546875 16.594008,46.956087 6.4258814,41.831092 Z"
       id="CORNERS-l3-o0"
       sodipodi:nodetypes="cccc" />
    <path
       style="fill:#ffffff;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 22.555729,7.8713541 5.9581597,25.268988 16.594008,18.891116 Z"
       id="CORNERS-l2-o0"
       sodipodi:nodetypes="cccc" />
    <path
       style="fill:#ffa500;fill-opacity:1;stroke:#000000;stroke-width:0.35269;stroke-opacity:0.994007"
       d="M 5.8869791,25.598438 V 41.076562 L 1.0583333,33.866667 Z"
       id="path15317" />
    <path
       id="SMALL_CENTERS-l7-o2"
       style="fill:#000000"
       d="M 34.124532 44.998804 A 1.4187645 1.4461632 0 0 0 34.001025 45.004488 L 33.634123 47.8007 A 1.4187645 1.4461632 0 0 0 34.124532 47.891134 A 1.4187645 1.4461632 0 0 0 35.54305 46.44471 A 1.4187645 1.4461632 0 0 0 34.124532 44.998804 z " />
    <path
       id="SMALL_CENTERS-l7-o1"
       style="fill:#ffff00"
       d="M 32.906002 53.353333 L 32.530314 56.217757 A 1.4187645 1.4461632 0 0 0 32.669324 56.225509 A 1.4187645 1.4461632 0 0 0 34.087842 54.779085 A 1.4187645 1.4461632 0 0 0 32.906002 53.353333 z " />
    <path
       id="SMALL_CENTERS-l6-o1"
       style="fill:#000000"
       d="M 26.711031 45.158484 A 1.4187645 1.4461632 0 0 0 25.561747 46.577002 A 1.4187645 1.4461632 0 0 0 26.844873 48.015674 L 26.711031 45.158484 z " />
    <path
       id="SMALL_CENTERS-l6-o2"
       style="fill:#ffff00"
       d="M 27.072766 52.873775 A 1.4187645 1.4461632 0 0 0 25.760185 54.316064 A 1.4187645 1.4461632 0 0 0 27.17922 55.762488 A 1.4187645 1.4461632 0 0 0 27.208158 55.761454 L 27.072766 52.873775 z " />
    <path
       id="SMALL_CENTERS-l5-o1"
       style="fill:#ffa500"
       d="M 7.4383057 36.536788 A 1.4187645 1.4461632 0 0 0 8.8568237 37.969259 A 1.4187645 1.4461632 0 0 0 10.267074 36.669596 L 7.4383057 36.536788 z " />
    <path
       id="SMALL_CENTERS-l5-o2"
       style="fill:#000000"
       d="M 15.112256 36.896973 A 1.4187645 1.4461632 0 0 0 16.52974 38.299988 A 1.4187645 1.4461632 0 0 0 17.93689 37.029264 L 15.112256 36.896973 z " />
    <path
       id="SMALL_CENTERS-l4-o1"
       style="fill:#000000"
       d="M 16.265157 28.528491 A 1.4187645 1.4461632 0 0 0 14.846122 29.974398 A 1.4187645 1.4461632 0 0 0 14.86886 30.227096 L 17.679024 29.858643 A 1.4187645 1.4461632 0 0 0 16.265157 28.528491 z " />
    <path
       id="SMALL_CENTERS-l4-o2"
       style="fill:#ffa500"
       d="M 8.9229696 29.586825 A 1.4187645 1.4461632 0 0 0 7.5039347 31.032731 A 1.4187645 1.4461632 0 0 0 7.5137533 31.191895 L 10.325985 30.822925 A 1.4187645 1.4461632 0 0 0 8.9229696 29.586825 z " />
    <path
       id="SMALL_CENTERS-l3-o2"
       style="fill:#000000"
       d="M 26.980782 17.74672 A 1.4187645 1.4461632 0 0 0 25.561747 19.192627 A 1.4187645 1.4461632 0 0 0 26.920321 20.636466 L 27.055713 17.748271 A 1.4187645 1.4461632 0 0 0 26.980782 17.74672 z " />
    <path
       id="SMALL_CENTERS-l3-o1"
       style="fill:#8800dd"
       d="M 27.377657 9.7430745 A 1.4187645 1.4461632 0 0 0 25.958622 11.188981 A 1.4187645 1.4461632 0 0 0 27.295492 12.632304 L 27.430884 9.7435913 A 1.4187645 1.4461632 0 0 0 27.377657 9.7430745 z " />
    <path
       id="SMALL_CENTERS-l2-o2"
       style="fill:#8800dd"
       d="M 32.867761 9.8092204 A 1.4187645 1.4461632 0 0 0 32.820736 9.8107707 L 33.194356 12.661759 A 1.4187645 1.4461632 0 0 0 34.286279 11.255127 A 1.4187645 1.4461632 0 0 0 32.867761 9.8092204 z " />
    <path
       id="SMALL_CENTERS-l2-o1"
       style="fill:#000000"
       d="M 33.99224 17.548283 A 1.4187645 1.4461632 0 0 0 33.836694 17.557585 L 34.212382 20.422526 A 1.4187645 1.4461632 0 0 0 35.410758 18.994189 A 1.4187645 1.4461632 0 0 0 33.99224 17.548283 z " />
    <path
       id="SMALL_CENTERS-l1-o2"
       style="fill:#000000"
       d="M 45.170886 28.263908 A 1.4187645 1.4461632 0 0 0 43.759603 29.569255 L 46.571318 29.937708 A 1.4187645 1.4461632 0 0 0 46.589404 29.709814 A 1.4187645 1.4461632 0 0 0 45.170886 28.263908 z " />
    <path
       id="SMALL_CENTERS-l1-o1"
       style="fill:#ff0000"
       d="M 53.505261 29.322241 A 1.4187645 1.4461632 0 0 0 52.090361 30.661694 L 54.898975 31.030147 A 1.4187645 1.4461632 0 0 0 54.923779 30.768148 A 1.4187645 1.4461632 0 0 0 53.505261 29.322241 z " />
    <path
       id="SMALL_CENTERS-l0-o2"
       style="fill:#ff0000"
       d="M 55.642082 36.412764 L 52.842769 36.544023 A 1.4187645 1.4461632 0 0 0 54.232865 37.704675 A 1.4187645 1.4461632 0 0 0 55.642082 36.412764 z " />
    <path
       id="SMALL_CENTERS-l0-o1"
       style="fill:#000000"
       d="M 46.985246 36.818424 L 44.159062 36.951233 A 1.4187645 1.4461632 0 0 0 45.567761 38.233842 A 1.4187645 1.4461632 0 0 0 46.985246 36.818424 z " />
    <path
       id="SMALL_CENTERS-l8-o1"
       style="fill:#00ff00"
       d="M 62.328495 40.066288 A 1.4187645 1.4461632 0 0 0 61.412789 41.417627 A 1.4187645 1.4461632 0 0 0 62.831824 42.86405 A 1.4187645 1.4461632 0 0 0 63.449874 42.71884 L 62.328495 40.066288 z " />
    <path
       id="SMALL_CENTERS-l8-o2"
       style="fill:#000000"
       d="M 65.151579 46.743917 A 1.4187645 1.4461632 0 0 0 63.992476 48.164502 A 1.4187645 1.4461632 0 0 0 65.411511 49.610925 A 1.4187645 1.4461632 0 0 0 66.246086 49.332389 L 65.151579 46.743917 z " />
    <path
       id="SMALL_CENTERS-l9-o1"
       style="fill:#000000"
       d="M 71.893803 43.609741 A 1.4187645 1.4461632 0 0 0 71.182218 43.805078 L 72.747498 46.209066 A 1.4187645 1.4461632 0 0 0 73.312321 45.055648 A 1.4187645 1.4461632 0 0 0 71.893803 43.609741 z " />
    <path
       id="SMALL_CENTERS-l9-o2"
       style="fill:#00ff00"
       d="M 67.858907 37.259741 A 1.4187645 1.4461632 0 0 0 67.076526 37.500037 L 68.644906 39.908675 A 1.4187645 1.4461632 0 0 0 69.277425 38.705648 A 1.4187645 1.4461632 0 0 0 67.858907 37.259741 z " />
    <path
       id="SMALL_CENTERS-l10-o1"
       style="fill:#2266ff"
       d="M 68.77203 27.473258 L 66.907544 29.649353 A 1.4187645 1.4461632 0 0 0 67.792761 29.965613 A 1.4187645 1.4461632 0 0 0 69.211279 28.519189 A 1.4187645 1.4461632 0 0 0 68.77203 27.473258 z " />
    <path
       id="SMALL_CENTERS-l10-o2"
       style="fill:#000000"
       d="M 73.899365 21.489644 L 72.033329 23.667289 A 1.4187645 1.4461632 0 0 0 72.952136 24.012488 A 1.4187645 1.4461632 0 0 0 74.370654 22.566064 A 1.4187645 1.4461632 0 0 0 73.899365 21.489644 z " />
    <path
       id="SMALL_CENTERS-l11-o1"
       style="fill:#000000"
       d="M 67.395886 16.820679 A 1.4187645 1.4461632 0 0 0 65.976851 18.266585 A 1.4187645 1.4461632 0 0 0 66.670349 19.508887 L 68.128141 17.027901 A 1.4187645 1.4461632 0 0 0 67.395886 16.820679 z " />
    <path
       id="SMALL_CENTERS-l11-o2"
       style="fill:#2266ff"
       d="M 63.096407 24.361304 A 1.4187645 1.4461632 0 0 0 61.677372 25.80721 A 1.4187645 1.4461632 0 0 0 62.276819 26.986983 L 63.72996 24.513749 A 1.4187645 1.4461632 0 0 0 63.096407 24.361304 z " />
    <path
       id="SMALL_CENTERS-l12-o1"
       style="fill:#ffffff"
       d="M 83.706002 26.853658 A 1.2100496 1.2568218 0 0 0 82.512276 28.109912 A 1.2100496 1.2568218 0 0 0 83.586629 29.358415 L 83.706002 26.853658 z " />
    <path
       id="SMALL_CENTERS-l12-o2"
       style="fill:#ffffff"
       d="M 83.135494 38.833805 A 1.2100496 1.2568218 0 0 0 82.044604 40.083858 A 1.2100496 1.2568218 0 0 0 83.017155 41.315308 L 83.135494 38.833805 z " />
  </g>
</svg>
`;
var init_puzzles_dynamic_side_events_BOGUHF4Q = __esm(() => {
  cube2x2x2JSON = {
    name: "2x2x2",
    orbits: [{ orbitName: "CORNERS", numPieces: 8, numOrientations: 3 }],
    defaultPattern: {
      CORNERS: {
        pieces: [0, 1, 2, 3, 4, 5, 6, 7],
        orientation: [0, 0, 0, 0, 0, 0, 0, 0]
      }
    },
    moves: {
      U: {
        CORNERS: {
          permutation: [1, 2, 3, 0, 4, 5, 6, 7],
          orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0]
        }
      },
      x: {
        CORNERS: {
          permutation: [4, 0, 3, 5, 7, 6, 2, 1],
          orientationDelta: [2, 1, 2, 1, 1, 2, 1, 2]
        }
      },
      y: {
        CORNERS: {
          permutation: [1, 2, 3, 0, 7, 4, 5, 6],
          orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0]
        }
      }
    },
    derivedMoves: {
      z: "[x: y]",
      L: "[z: U]",
      F: "[x: U]",
      R: "[z': U]",
      B: "[x': U]",
      D: "[x2: U]",
      Uv: "y",
      Lv: "x'",
      Fv: "z",
      Rv: "x",
      Bv: "z'",
      Dv: "y'"
    }
  };
  p18 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
  o18 = new Array(18).fill(0);
  t18 = {
    permutation: p18,
    orientationDelta: o18
  };
  clockJSON = {
    name: "clock",
    orbits: [
      { orbitName: "DIALS", numPieces: 18, numOrientations: 12 },
      { orbitName: "FACES", numPieces: 18, numOrientations: 1 },
      { orbitName: "FRAME", numPieces: 1, numOrientations: 2 },
      { orbitName: "HOUR_MARKS", numPieces: 18, numOrientations: 4 }
    ],
    defaultPattern: {
      DIALS: {
        pieces: p18,
        orientation: o18
      },
      FACES: {
        pieces: p18,
        orientation: o18
      },
      FRAME: { pieces: [0], orientation: [0] },
      HOUR_MARKS: {
        pieces: p18,
        orientation: o18
      }
    },
    moves: {
      UL_PLUS_: {
        DIALS: {
          permutation: p18,
          orientationDelta: [
            1,
            1,
            0,
            1,
            1,
            0,
            0,
            0,
            0,
            0,
            0,
            11,
            0,
            0,
            0,
            0,
            0,
            0
          ]
        },
        FACES: t18,
        FRAME: { permutation: [0], orientationDelta: [0] },
        HOUR_MARKS: t18
      },
      U_PLUS_: {
        DIALS: {
          permutation: p18,
          orientationDelta: [
            1,
            1,
            1,
            1,
            1,
            1,
            0,
            0,
            0,
            11,
            0,
            11,
            0,
            0,
            0,
            0,
            0,
            0
          ]
        },
        FACES: t18,
        FRAME: { permutation: [0], orientationDelta: [0] },
        HOUR_MARKS: t18
      },
      ALL_PLUS_: {
        DIALS: {
          permutation: p18,
          orientationDelta: [
            1,
            1,
            1,
            1,
            1,
            1,
            1,
            1,
            1,
            11,
            0,
            11,
            0,
            0,
            0,
            11,
            0,
            11
          ]
        },
        FACES: t18,
        FRAME: { permutation: [0], orientationDelta: [0] },
        HOUR_MARKS: t18
      },
      y2: {
        DIALS: {
          permutation: [
            9,
            10,
            11,
            12,
            13,
            14,
            15,
            16,
            17,
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8
          ],
          orientationDelta: o18
        },
        FACES: {
          permutation: [
            9,
            10,
            11,
            12,
            13,
            14,
            15,
            16,
            17,
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8
          ],
          orientationDelta: o18
        },
        FRAME: { permutation: [0], orientationDelta: [1] },
        HOUR_MARKS: {
          permutation: [
            9,
            10,
            11,
            12,
            13,
            14,
            15,
            16,
            17,
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8
          ],
          orientationDelta: o18
        }
      },
      z: {
        DIALS: {
          permutation: [
            6,
            3,
            0,
            7,
            4,
            1,
            8,
            5,
            2,
            11,
            14,
            17,
            10,
            13,
            16,
            9,
            12,
            15
          ],
          orientationDelta: [
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            3,
            9,
            9,
            9,
            9,
            9,
            9,
            9,
            9,
            9
          ]
        },
        FACES: {
          permutation: [
            6,
            3,
            0,
            7,
            4,
            1,
            8,
            5,
            2,
            11,
            14,
            17,
            10,
            13,
            16,
            9,
            12,
            15
          ],
          orientationDelta: o18
        },
        FRAME: { permutation: [0], orientationDelta: [0] },
        HOUR_MARKS: {
          permutation: [
            6,
            3,
            0,
            7,
            4,
            1,
            8,
            5,
            2,
            11,
            14,
            17,
            10,
            13,
            16,
            9,
            12,
            15
          ],
          orientationDelta: [
            1,
            1,
            1,
            1,
            1,
            1,
            1,
            1,
            1,
            -1,
            -1,
            -1,
            -1,
            -1,
            -1,
            -1,
            -1,
            -1
          ]
        }
      }
    },
    derivedMoves: {
      UR_PLUS_: "[z': UL_PLUS_]",
      DR_PLUS_: "[z2: UL_PLUS_]",
      DL_PLUS_: "[z: UL_PLUS_]",
      R_PLUS_: "[z': U_PLUS_]",
      D_PLUS_: "[z2: U_PLUS_]",
      L_PLUS_: "[z: U_PLUS_]",
      F_PLUS_: "ALL_PLUS_",
      x2: "y2 z2",
      ULw_PLUS_: "U_PLUS_ L_PLUS_ UL_PLUS_'",
      URw_PLUS_: "U_PLUS_ R_PLUS_ UR_PLUS_'",
      DLw_PLUS_: "D_PLUS_ L_PLUS_ DL_PLUS_'",
      DRw_PLUS_: "D_PLUS_ R_PLUS_ DR_PLUS_'",
      BULw_PLUS_: "[y2: URw_PLUS_']",
      BURw_PLUS_: "[y2: ULw_PLUS_']",
      BDLw_PLUS_: "[y2: DRw_PLUS_']",
      BDRw_PLUS_: "[y2: DLw_PLUS_']",
      B_PLUS_: "[y2: ALL_PLUS_']",
      BU_PLUS_: "[y2: U_PLUS_']",
      BR_PLUS_: "[y2: L_PLUS_']",
      BD_PLUS_: "[y2: D_PLUS_']",
      BL_PLUS_: "[y2: R_PLUS_']",
      BUR_PLUS_: "[y2: UL_PLUS_']",
      BUL_PLUS_: "[y2: UR_PLUS_']",
      BDL_PLUS_: "[y2: DR_PLUS_']",
      BDR_PLUS_: "[y2: DL_PLUS_']",
      MUL_PLUS_: "UR_PLUS_' DL_PLUS_' U_PLUS_ R_PLUS_ D_PLUS_ L_PLUS_ ALL_PLUS_'",
      MUR_PLUS_: "UL_PLUS_' DR_PLUS_' U_PLUS_ L_PLUS_ D_PLUS_ R_PLUS_ ALL_PLUS_'",
      MDR_PLUS_: "MUL_PLUS_",
      MDL_PLUS_: "MUR_PLUS_",
      BMUL_PLUS_: "[y2: MUR_PLUS_']",
      BMUR_PLUS_: "[y2: MUL_PLUS_']",
      BMDR_PLUS_: "[y2: MDL_PLUS_']",
      BMDL_PLUS_: "[y2: MDR_PLUS_']",
      UL: ".",
      UR: ".",
      DL: ".",
      DR: "."
    }
  };
  orientation = new Array(64).fill(0);
  range = orientation.map((_, i) => i);
  melindas2x2x2x2OrbitJSON = {
    name: "Melinda's 2x2x2x2",
    orbits: [{ orbitName: "CORNERS", numPieces: 64, numOrientations: 1 }],
    defaultPattern: {
      CORNERS: {
        pieces: range,
        orientation
      }
    },
    moves: {
      Rx: {
        CORNERS: {
          permutation: [
            16,
            19,
            17,
            18,
            20,
            22,
            23,
            21,
            4,
            7,
            5,
            6,
            0,
            2,
            3,
            1,
            28,
            30,
            31,
            29,
            24,
            27,
            25,
            26,
            8,
            10,
            11,
            9,
            12,
            15,
            13,
            14,
            32,
            33,
            34,
            35,
            36,
            37,
            38,
            39,
            40,
            41,
            42,
            43,
            44,
            45,
            46,
            47,
            48,
            49,
            50,
            51,
            52,
            53,
            54,
            55,
            56,
            57,
            58,
            59,
            60,
            61,
            62,
            63
          ],
          orientationDelta: orientation
        }
      },
      Ry: {
        CORNERS: {
          permutation: [
            12,
            13,
            14,
            15,
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            28,
            29,
            30,
            31,
            16,
            17,
            18,
            19,
            20,
            21,
            22,
            23,
            24,
            25,
            26,
            27,
            32,
            33,
            34,
            35,
            36,
            37,
            38,
            39,
            40,
            41,
            42,
            43,
            44,
            45,
            46,
            47,
            48,
            49,
            50,
            51,
            52,
            53,
            54,
            55,
            56,
            57,
            58,
            59,
            60,
            61,
            62,
            63
          ],
          orientationDelta: orientation
        }
      },
      Rz: {
        CORNERS: {
          permutation: [
            4,
            6,
            7,
            5,
            20,
            23,
            21,
            22,
            24,
            26,
            27,
            25,
            8,
            11,
            9,
            10,
            0,
            3,
            1,
            2,
            16,
            18,
            19,
            17,
            28,
            31,
            29,
            30,
            12,
            14,
            15,
            13,
            32,
            33,
            34,
            35,
            36,
            37,
            38,
            39,
            40,
            41,
            42,
            43,
            44,
            45,
            46,
            47,
            48,
            49,
            50,
            51,
            52,
            53,
            54,
            55,
            56,
            57,
            58,
            59,
            60,
            61,
            62,
            63
          ],
          orientationDelta: orientation
        }
      },
      Lx: {
        CORNERS: {
          permutation: [
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            12,
            13,
            14,
            15,
            16,
            17,
            18,
            19,
            20,
            21,
            22,
            23,
            24,
            25,
            26,
            27,
            28,
            29,
            30,
            31,
            48,
            51,
            49,
            50,
            52,
            54,
            55,
            53,
            36,
            39,
            37,
            38,
            32,
            34,
            35,
            33,
            60,
            62,
            63,
            61,
            56,
            59,
            57,
            58,
            40,
            42,
            43,
            41,
            44,
            47,
            45,
            46
          ],
          orientationDelta: orientation
        }
      },
      Ly: {
        CORNERS: {
          permutation: [
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            12,
            13,
            14,
            15,
            16,
            17,
            18,
            19,
            20,
            21,
            22,
            23,
            24,
            25,
            26,
            27,
            28,
            29,
            30,
            31,
            44,
            45,
            46,
            47,
            32,
            33,
            34,
            35,
            36,
            37,
            38,
            39,
            40,
            41,
            42,
            43,
            60,
            61,
            62,
            63,
            48,
            49,
            50,
            51,
            52,
            53,
            54,
            55,
            56,
            57,
            58,
            59
          ],
          orientationDelta: orientation
        }
      },
      Lz: {
        CORNERS: {
          permutation: [
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            12,
            13,
            14,
            15,
            16,
            17,
            18,
            19,
            20,
            21,
            22,
            23,
            24,
            25,
            26,
            27,
            28,
            29,
            30,
            31,
            36,
            38,
            39,
            37,
            52,
            55,
            53,
            54,
            56,
            58,
            59,
            57,
            40,
            43,
            41,
            42,
            32,
            35,
            33,
            34,
            48,
            50,
            51,
            49,
            60,
            63,
            61,
            62,
            44,
            46,
            47,
            45
          ],
          orientationDelta: orientation
        }
      },
      Mx: {
        CORNERS: {
          permutation: [
            0,
            1,
            2,
            3,
            20,
            22,
            23,
            21,
            4,
            7,
            5,
            6,
            12,
            13,
            14,
            15,
            16,
            17,
            18,
            19,
            24,
            27,
            25,
            26,
            8,
            10,
            11,
            9,
            28,
            29,
            30,
            31,
            48,
            51,
            49,
            50,
            36,
            37,
            38,
            39,
            40,
            41,
            42,
            43,
            32,
            34,
            35,
            33,
            60,
            62,
            63,
            61,
            52,
            53,
            54,
            55,
            56,
            57,
            58,
            59,
            44,
            47,
            45,
            46
          ],
          orientationDelta: orientation
        }
      },
      My: {
        CORNERS: {
          permutation: [
            0,
            1,
            2,
            3,
            9,
            8,
            11,
            10,
            45,
            44,
            47,
            46,
            12,
            13,
            14,
            15,
            16,
            17,
            18,
            19,
            25,
            24,
            27,
            26,
            61,
            60,
            63,
            62,
            28,
            29,
            30,
            31,
            5,
            4,
            7,
            6,
            36,
            37,
            38,
            39,
            40,
            41,
            42,
            43,
            33,
            32,
            35,
            34,
            21,
            20,
            23,
            22,
            52,
            53,
            54,
            55,
            56,
            57,
            58,
            59,
            49,
            48,
            51,
            50
          ],
          orientationDelta: orientation
        }
      },
      Mz: {
        CORNERS: {
          permutation: [
            0,
            1,
            2,
            3,
            34,
            33,
            35,
            32,
            47,
            45,
            44,
            46,
            12,
            13,
            14,
            15,
            16,
            17,
            18,
            19,
            7,
            5,
            4,
            6,
            10,
            9,
            11,
            8,
            28,
            29,
            30,
            31,
            51,
            49,
            48,
            50,
            36,
            37,
            38,
            39,
            40,
            41,
            42,
            43,
            62,
            61,
            63,
            60,
            22,
            21,
            23,
            20,
            52,
            53,
            54,
            55,
            56,
            57,
            58,
            59,
            27,
            25,
            24,
            26
          ],
          orientationDelta: orientation
        }
      },
      Ox: {
        CORNERS: {
          permutation: [
            16,
            19,
            17,
            18,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            0,
            2,
            3,
            1,
            28,
            30,
            31,
            29,
            20,
            21,
            22,
            23,
            24,
            25,
            26,
            27,
            12,
            15,
            13,
            14,
            32,
            33,
            34,
            35,
            52,
            54,
            55,
            53,
            36,
            39,
            37,
            38,
            44,
            45,
            46,
            47,
            48,
            49,
            50,
            51,
            56,
            59,
            57,
            58,
            40,
            42,
            43,
            41,
            60,
            61,
            62,
            63
          ],
          orientationDelta: orientation
        }
      },
      Oy: {
        CORNERS: {
          permutation: [
            37,
            36,
            39,
            38,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            1,
            0,
            3,
            2,
            53,
            52,
            55,
            54,
            20,
            21,
            22,
            23,
            24,
            25,
            26,
            27,
            17,
            16,
            19,
            18,
            32,
            33,
            34,
            35,
            41,
            40,
            43,
            42,
            13,
            12,
            15,
            14,
            44,
            45,
            46,
            47,
            48,
            49,
            50,
            51,
            57,
            56,
            59,
            58,
            29,
            28,
            31,
            30,
            60,
            61,
            62,
            63
          ],
          orientationDelta: orientation
        }
      },
      Oz: {
        CORNERS: {
          permutation: [
            19,
            17,
            16,
            18,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            30,
            29,
            31,
            28,
            54,
            53,
            55,
            52,
            20,
            21,
            22,
            23,
            24,
            25,
            26,
            27,
            59,
            57,
            56,
            58,
            32,
            33,
            34,
            35,
            2,
            1,
            3,
            0,
            15,
            13,
            12,
            14,
            44,
            45,
            46,
            47,
            48,
            49,
            50,
            51,
            39,
            37,
            36,
            38,
            42,
            41,
            43,
            40,
            60,
            61,
            62,
            63
          ],
          orientationDelta: orientation
        }
      },
      U2: {
        CORNERS: {
          permutation: [
            40,
            41,
            42,
            43,
            44,
            45,
            46,
            47,
            32,
            33,
            34,
            35,
            36,
            37,
            38,
            39,
            16,
            17,
            18,
            19,
            20,
            21,
            22,
            23,
            24,
            25,
            26,
            27,
            28,
            29,
            30,
            31,
            8,
            9,
            10,
            11,
            12,
            13,
            14,
            15,
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            48,
            49,
            50,
            51,
            52,
            53,
            54,
            55,
            56,
            57,
            58,
            59,
            60,
            61,
            62,
            63
          ],
          orientationDelta: orientation
        }
      },
      D2: {
        CORNERS: {
          permutation: [
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            12,
            13,
            14,
            15,
            56,
            57,
            58,
            59,
            60,
            61,
            62,
            63,
            48,
            49,
            50,
            51,
            52,
            53,
            54,
            55,
            32,
            33,
            34,
            35,
            36,
            37,
            38,
            39,
            40,
            41,
            42,
            43,
            44,
            45,
            46,
            47,
            24,
            25,
            26,
            27,
            28,
            29,
            30,
            31,
            16,
            17,
            18,
            19,
            20,
            21,
            22,
            23
          ],
          orientationDelta: orientation
        }
      },
      F2: {
        CORNERS: {
          permutation: [
            52,
            53,
            54,
            55,
            48,
            49,
            50,
            51,
            8,
            9,
            10,
            11,
            12,
            13,
            14,
            15,
            36,
            37,
            38,
            39,
            32,
            33,
            34,
            35,
            24,
            25,
            26,
            27,
            28,
            29,
            30,
            31,
            20,
            21,
            22,
            23,
            16,
            17,
            18,
            19,
            40,
            41,
            42,
            43,
            44,
            45,
            46,
            47,
            4,
            5,
            6,
            7,
            0,
            1,
            2,
            3,
            56,
            57,
            58,
            59,
            60,
            61,
            62,
            63
          ],
          orientationDelta: orientation
        }
      },
      B2: {
        CORNERS: {
          permutation: [
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            60,
            61,
            62,
            63,
            56,
            57,
            58,
            59,
            16,
            17,
            18,
            19,
            20,
            21,
            22,
            23,
            44,
            45,
            46,
            47,
            40,
            41,
            42,
            43,
            32,
            33,
            34,
            35,
            36,
            37,
            38,
            39,
            28,
            29,
            30,
            31,
            24,
            25,
            26,
            27,
            48,
            49,
            50,
            51,
            52,
            53,
            54,
            55,
            12,
            13,
            14,
            15,
            8,
            9,
            10,
            11
          ],
          orientationDelta: orientation
        }
      }
    },
    derivedMoves: {
      x: "Lx Rx",
      y2: "U2 D2",
      z2: "F2 B2"
    }
  };
  sq1HyperOrbitJSON = {
    name: "Square-1",
    orbits: [
      { orbitName: "WEDGES", numPieces: 24, numOrientations: 9 },
      { orbitName: "EQUATOR", numPieces: 2, numOrientations: 6 }
    ],
    defaultPattern: {
      WEDGES: {
        pieces: [
          0,
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          16,
          17,
          18,
          19,
          20,
          21,
          22,
          23
        ],
        orientation: [
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0,
          0
        ]
      },
      EQUATOR: { pieces: [0, 1], orientation: [0, 0] }
    },
    moves: {
      U_SQ_: {
        WEDGES: {
          permutation: [
            11,
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            12,
            13,
            14,
            15,
            16,
            17,
            18,
            19,
            20,
            21,
            22,
            23
          ],
          orientationDelta: [
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0
          ]
        },
        EQUATOR: { permutation: [0, 1], orientationDelta: [0, 0] }
      },
      D_SQ_: {
        WEDGES: {
          permutation: [
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            23,
            12,
            13,
            14,
            15,
            16,
            17,
            18,
            19,
            20,
            21,
            22
          ],
          orientationDelta: [
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0
          ]
        },
        EQUATOR: { permutation: [0, 1], orientationDelta: [0, 0] }
      },
      _SLASH_: {
        WEDGES: {
          permutation: [
            0,
            1,
            2,
            3,
            4,
            5,
            12,
            13,
            14,
            15,
            16,
            17,
            6,
            7,
            8,
            9,
            10,
            11,
            18,
            19,
            20,
            21,
            22,
            23
          ],
          orientationDelta: [
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            0
          ]
        },
        EQUATOR: { permutation: [0, 1], orientationDelta: [0, 3] }
      }
    }
  };
  triQuadJSON = {
    name: "tri_quad",
    orbits: [
      { orbitName: "CORNERS", numPieces: 5, numOrientations: 3 },
      { orbitName: "CORNER_U", numPieces: 1, numOrientations: 4 },
      { orbitName: "CORNER_R", numPieces: 1, numOrientations: 3 },
      { orbitName: "EDGES", numPieces: 8, numOrientations: 2 },
      { orbitName: "BIG_CENTERS", numPieces: 6, numOrientations: 1 },
      { orbitName: "SMALL_CENTERS", numPieces: 13, numOrientations: 3 }
    ],
    defaultPattern: {
      CORNERS: {
        pieces: [0, 1, 2, 3, 4],
        orientation: [0, 0, 0, 0, 0]
      },
      CORNER_U: {
        pieces: [0],
        orientation: [0]
      },
      CORNER_R: {
        pieces: [0],
        orientation: [0]
      },
      EDGES: {
        pieces: [0, 1, 2, 3, 4, 5, 6, 7],
        orientation: [0, 0, 0, 0, 0, 0, 0, 0]
      },
      BIG_CENTERS: {
        pieces: [0, 1, 2, 3, 4, 5],
        orientation: [0, 0, 0, 0, 0, 0]
      },
      SMALL_CENTERS: {
        pieces: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
        orientation: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      }
    },
    moves: {
      U: {
        CORNERS: {
          permutation: [1, 2, 3, 0, 4],
          orientationDelta: [0, 0, 0, 0, 0]
        },
        CORNER_U: {
          permutation: [0],
          orientationDelta: [3]
        },
        CORNER_R: {
          permutation: [0],
          orientationDelta: [0]
        },
        EDGES: {
          permutation: [1, 2, 3, 0, 4, 5, 6, 7],
          orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0]
        },
        BIG_CENTERS: {
          permutation: [1, 2, 3, 0, 4, 5],
          orientationDelta: [0, 0, 0, 0, 0, 0]
        },
        SMALL_CENTERS: {
          permutation: [2, 3, 4, 5, 6, 7, 0, 1, 8, 9, 10, 11, 12],
          orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
        }
      },
      R: {
        CORNERS: {
          permutation: [4, 0, 2, 3, 1],
          orientationDelta: [2, 2, 0, 0, 2]
        },
        CORNER_U: {
          permutation: [0],
          orientationDelta: [0]
        },
        CORNER_R: {
          permutation: [0],
          orientationDelta: [2]
        },
        EDGES: {
          permutation: [5, 4, 2, 3, 6, 7, 1, 0],
          orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0]
        },
        BIG_CENTERS: {
          permutation: [4, 1, 2, 3, 5, 0],
          orientationDelta: [0, 0, 0, 0, 0, 0]
        },
        SMALL_CENTERS: {
          permutation: [9, 8, 7, 3, 4, 5, 6, 12, 10, 11, 1, 0, 2],
          orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
        }
      }
    }
  };
});

// node_modules/cubing/dist/lib/cubing/chunks/puzzles-dynamic-3x3x3-JWIWLLZA.js
var exports_puzzles_dynamic_3x3x3_JWIWLLZA = {};
__export(exports_puzzles_dynamic_3x3x3_JWIWLLZA, {
  cube3x3x3SVG: () => cube3x3x3SVG,
  cube3x3x3LLSVG: () => cube3x3x3LLSVG,
  cube3x3x3LLFaceSVG: () => cube3x3x3LLFaceSVG
});
var cube3x3x3SVG = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.0//EN"
       "http://www.w3.org/TR/2001/REC-SVG-20050904/DTD/svg11.dtd">
<svg xmlns="http://www.w3.org/2000/svg" version="1.1" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 518 440" preserveAspectRatio="xMidYMid meet">
  <title>3x3x3</title>
  <defs>
    <g id="sticker">
        <rect x="0" y="0" width="1" height="1" stroke="black" stroke-width="0.04px" />
    </g>
    <g id="sticker-thin-v">
        <rect x="0" y="0" width="0.5" height="1" stroke="black" stroke-width="0.04px" style="opacity: 0.3;" />
    </g>
    <g id="sticker-thin-h">
        <rect x="0" y="0" width="1" height="0.5" stroke="black" stroke-width="0.04px" style="opacity: 0.3;" />
    </g>
  </defs>
  <g id="puzzle" transform="translate(5,40) scale(40)">
    <!-- Hints -->
    <use data-copy-id="CORNERS-l0-o1" href="#sticker-thin-v" transform="translate(6.5,2.1)" style="fill: red"/>
    <use data-copy-id="EDGES-l1-o1"   href="#sticker-thin-v" transform="translate(6.5,1.1)" style="fill: red"/>
    <use data-copy-id="CORNERS-l1-o2" href="#sticker-thin-v" transform="translate(6.5,0.1)" style="fill: red"/>

    <use data-copy-id="CORNERS-l2-o2" href="#sticker-thin-h" transform="translate(3.3,-0.6)" style="fill: #26f"/>
    <use data-copy-id="EDGES-l2-o1"   href="#sticker-thin-h" transform="translate(4.3,-0.6)" style="fill: #26f"/>
    <use data-copy-id="CORNERS-l1-o1" href="#sticker-thin-h" transform="translate(5.3,-0.6)" style="fill: #26f"/>

    <use data-copy-id="CORNERS-l3-o2" href="#sticker-thin-v" transform="translate(2.6,2.1)" style="fill: orange"/>
    <use data-copy-id="EDGES-l3-o1"   href="#sticker-thin-v" transform="translate(2.6,1.1)" style="fill: orange"/>
    <use data-copy-id="CORNERS-l2-o1" href="#sticker-thin-v" transform="translate(2.6,0.1)" style="fill: orange"/>

    <!-- CORNERS -->
    <use id="CORNERS-l0-o0" href="#sticker" transform="translate(5.3,2.1)" style="fill: white"/>
    <use id="CORNERS-l0-o1" href="#sticker" transform="translate(6.5,3.3)" style="fill: red"/>
    <use id="CORNERS-l0-o2" href="#sticker" transform="translate(5.3,3.3)" style="fill: limegreen"/>

    <use id="CORNERS-l1-o0" href="#sticker" transform="translate(5.3,0.1)" style="fill: white"/>
    <use id="CORNERS-l1-o1" href="#sticker" transform="translate(9.7,3.3)" style="fill: #26f"/>
    <use id="CORNERS-l1-o2" href="#sticker" transform="translate(8.5,3.3)" style="fill: red"/>

    <use id="CORNERS-l2-o0" href="#sticker" transform="translate(3.3,0.1)" style="fill: white"/>
    <use id="CORNERS-l2-o1" href="#sticker" transform="translate(0.1,3.3)" style="fill: orange"/>
    <use id="CORNERS-l2-o2" href="#sticker" transform="translate(11.7,3.3)" style="fill: #26f"/>

    <use id="CORNERS-l3-o0" href="#sticker" transform="translate(3.3,2.1)" style="fill: white"/>
    <use id="CORNERS-l3-o1" href="#sticker" transform="translate(3.3,3.3)" style="fill: limegreen"/>
    <use id="CORNERS-l3-o2" href="#sticker" transform="translate(2.1,3.3)" style="fill: orange"/>

    <use id="CORNERS-l4-o0" href="#sticker" transform="translate(5.3,6.5)" style="fill: yellow"/>
    <use id="CORNERS-l4-o1" href="#sticker" transform="translate(5.3,5.3)" style="fill: limegreen"/>
    <use id="CORNERS-l4-o2" href="#sticker" transform="translate(6.5,5.3)" style="fill: red"/>

    <use id="CORNERS-l5-o0" href="#sticker" transform="translate(3.3,6.5)" style="fill: yellow"/>
    <use id="CORNERS-l5-o1" href="#sticker" transform="translate(2.1,5.3)" style="fill: orange"/>
    <use id="CORNERS-l5-o2" href="#sticker" transform="translate(3.3,5.3)" style="fill: limegreen"/>

    <use id="CORNERS-l6-o0" href="#sticker" transform="translate(3.3,8.5)" style="fill: yellow"/>
    <use id="CORNERS-l6-o1" href="#sticker" transform="translate(11.7,5.3)" style="fill: #26f"/>
    <use id="CORNERS-l6-o2" href="#sticker" transform="translate(0.1,5.3)"  style="fill: orange"/>

    <use id="CORNERS-l7-o0" href="#sticker" transform="translate(5.3,8.5)" style="fill: yellow"/>
    <use id="CORNERS-l7-o1" href="#sticker" transform="translate(8.5,5.3)" style="fill: red"/>
    <use id="CORNERS-l7-o2" href="#sticker" transform="translate(9.7,5.3)" style="fill: #26f"/>

    <!-- EDGES -->
    <use id="EDGES-l0-o0"  href="#sticker" transform="translate(4.3,2.1)" style="fill: white"/>
    <use id="EDGES-l0-o1"  href="#sticker" transform="translate(4.3,3.3)" style="fill: limegreen"/>

    <use id="EDGES-l1-o0"  href="#sticker" transform="translate(5.3,1.1)" style="fill: white"/>
    <use id="EDGES-l1-o1"  href="#sticker" transform="translate(7.5,3.3)" style="fill: red"/>

    <use id="EDGES-l2-o0"  href="#sticker" transform="translate(4.3,0.1)" style="fill: white"/>
    <use id="EDGES-l2-o1"  href="#sticker" transform="translate(10.7,3.3)" style="fill: #26f"/>

    <use id="EDGES-l3-o0"  href="#sticker" transform="translate(3.3,1.1)" style="fill: white"/>
    <use id="EDGES-l3-o1"  href="#sticker" transform="translate(1.1,3.3)" style="fill: orange"/>

    <use id="EDGES-l4-o0"  href="#sticker" transform="translate(4.3,6.5)" style="fill: yellow"/>
    <use id="EDGES-l4-o1"  href="#sticker" transform="translate(4.3,5.3)" style="fill: limegreen"/>

    <use id="EDGES-l5-o0" href="#sticker" transform="translate(5.3,7.5)" style="fill: yellow"/>
    <use id="EDGES-l5-o1" href="#sticker" transform="translate(7.5,5.3)" style="fill: red"/>

    <use id="EDGES-l6-o0" href="#sticker" transform="translate(4.3,8.5)" style="fill: yellow"/>
    <use id="EDGES-l6-o1" href="#sticker" transform="translate(10.7,5.3)" style="fill: #26f"/>

    <use id="EDGES-l7-o0"  href="#sticker" transform="translate(3.3,7.5)" style="fill: yellow"/>
    <use id="EDGES-l7-o1"  href="#sticker" transform="translate(1.1,5.3)" style="fill: orange"/>

    <use id="EDGES-l8-o0"  href="#sticker" transform="translate(5.3,4.3)" style="fill: limegreen"/>
    <use id="EDGES-l8-o1"  href="#sticker" transform="translate(6.5,4.3)" style="fill: red"/>

    <use id="EDGES-l9-o0"  href="#sticker" transform="translate(3.3,4.3)" style="fill: limegreen"/>
    <use id="EDGES-l9-o1"  href="#sticker" transform="translate(2.1,4.3)" style="fill: orange"/>

    <use id="EDGES-l10-o0" href="#sticker" transform="translate(9.7,4.3)" style="fill: #26f"/>
    <use id="EDGES-l10-o1" href="#sticker" transform="translate(8.5,4.3)" style="fill: red"/>

    <use id="EDGES-l11-o0" href="#sticker" transform="translate(11.7,4.3)" style="fill: #26f"/>
    <use id="EDGES-l11-o1" href="#sticker" transform="translate(0.1,4.3)" style="fill: orange"/>

    <!-- CENTERS -->
    <!-- TODO: Allow the same sticker to be reused for multiple orientations -->
    <use id="CENTERS-l0-o0" href="#sticker" transform="translate(4.3,1.1)" style="fill: white"/>
    <use id="CENTERS-l0-o1" href="#sticker" transform="translate(4.3,1.1)" style="fill: white"/>
    <use id="CENTERS-l0-o2" href="#sticker" transform="translate(4.3,1.1)" style="fill: white"/>
    <use id="CENTERS-l0-o3" href="#sticker" transform="translate(4.3,1.1)" style="fill: white"/>

    <use id="CENTERS-l1-o0" href="#sticker" transform="translate(1.1,4.3)" style="fill: orange"/>
    <use id="CENTERS-l1-o1" href="#sticker" transform="translate(1.1,4.3)" style="fill: orange"/>
    <use id="CENTERS-l1-o2" href="#sticker" transform="translate(1.1,4.3)" style="fill: orange"/>
    <use id="CENTERS-l1-o3" href="#sticker" transform="translate(1.1,4.3)" style="fill: orange"/>

    <use id="CENTERS-l2-o0" href="#sticker" transform="translate(4.3,4.3)" style="fill: limegreen"/>
    <use id="CENTERS-l2-o1" href="#sticker" transform="translate(4.3,4.3)" style="fill: limegreen"/>
    <use id="CENTERS-l2-o2" href="#sticker" transform="translate(4.3,4.3)" style="fill: limegreen"/>
    <use id="CENTERS-l2-o3" href="#sticker" transform="translate(4.3,4.3)" style="fill: limegreen"/>

    <use id="CENTERS-l3-o0" href="#sticker" transform="translate(7.5,4.3)" style="fill: red"/>
    <use id="CENTERS-l3-o1" href="#sticker" transform="translate(7.5,4.3)" style="fill: red"/>
    <use id="CENTERS-l3-o2" href="#sticker" transform="translate(7.5,4.3)" style="fill: red"/>
    <use id="CENTERS-l3-o3" href="#sticker" transform="translate(7.5,4.3)" style="fill: red"/>

    <use id="CENTERS-l4-o0" href="#sticker" transform="translate(10.7,4.3)" style="fill: #26f"/>
    <use id="CENTERS-l4-o1" href="#sticker" transform="translate(10.7,4.3)" style="fill: #26f"/>
    <use id="CENTERS-l4-o2" href="#sticker" transform="translate(10.7,4.3)" style="fill: #26f"/>
    <use id="CENTERS-l4-o3" href="#sticker" transform="translate(10.7,4.3)" style="fill: #26f"/>

    <use id="CENTERS-l5-o0" href="#sticker" transform="translate(4.3,7.5)" style="fill: yellow"/>
    <use id="CENTERS-l5-o1" href="#sticker" transform="translate(4.3,7.5)" style="fill: yellow"/>
    <use id="CENTERS-l5-o2" href="#sticker" transform="translate(4.3,7.5)" style="fill: yellow"/>
    <use id="CENTERS-l5-o3" href="#sticker" transform="translate(4.3,7.5)" style="fill: yellow"/>
  </g>

</svg>
`, cube3x3x3LLSVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="288px" height="288px" viewBox="-16 -16 288 288" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <title>3x3x3 LL</title>
  <defs>
    <g id="sticker">
        <rect x="-10" y="-10" width="1" height="1" stroke="black" stroke-width="0.04px" />
    </g>
  </defs>
  <g id="3x3x3-LL" stroke="none" stroke-width="4" style="none" stroke-linejoin="round">
    <rect id="CENTERS-l0-o0" stroke="#000000" style="fill: white" x="96" y="96" width="64" height="64"></rect>
    <rect id="CENTERS-l0-o1" stroke="#000000" style="fill: white" x="96" y="96" width="64" height="64"></rect>
    <rect id="CENTERS-l0-o2" stroke="#000000" style="fill: white" x="96" y="96" width="64" height="64"></rect>
    <rect id="CENTERS-l0-o3" stroke="#000000" style="fill: white" x="96" y="96" width="64" height="64"></rect>

    <rect    id="CORNERS-l0-o0" stroke="#000000" style="fill: white" x="160" y="160" width="64" height="64"></rect>
    <polygon id="CORNERS-l0-o1" stroke="#000000" style="fill: red" points="224 160 252 160 252 252 224 224"></polygon>
    <polygon id="CORNERS-l0-o2" stroke="#000000" style="fill: limegreen" transform="translate(206, 238) scale(1, -1) rotate(-90) translate(-206, -238) " points="192 192 220 192 220 284 192 256"></polygon>
    <rect    id="CORNERS-l1-o0" stroke="#000000" style="fill: white" x="160" y="32" width="64" height="64"></rect>
    <polygon id="CORNERS-l1-o1" stroke="#000000" style="fill: #26f" transform="translate(206, 18) rotate(-90) translate(-206, -18) " points="192 -28 220 -28 220 64 192 36"></polygon>
    <polygon id="CORNERS-l1-o2" stroke="#000000" style="fill: red" transform="translate(238, 50) scale(1, -1) translate(-238, -50) " points="224 4 252 4 252 96 224 68"></polygon>
    <rect    id="CORNERS-l2-o0" stroke="#000000" style="fill: white" x="32" y="32" width="64" height="64"></rect>
    <polygon id="CORNERS-l2-o1" stroke="#000000" style="fill: orange" transform="translate(18, 50) scale(-1, -1) translate(-18, -50) " points="4 4 32 4 32 96 4 68"></polygon>
    <polygon id="CORNERS-l2-o2" stroke="#000000" style="fill: #26f" transform="translate(50, 18) scale(1, -1) rotate(90) translate(-50, -18) " points="36 -28 64 -28 64 64 36 36"></polygon>
    <rect    id="CORNERS-l3-o0" stroke="#000000" style="fill: white" x="32" y="160" width="64" height="64"></rect>
    <polygon id="CORNERS-l3-o1" stroke="#000000" style="fill: limegreen" transform="translate(50, 238) rotate(90) translate(-50, -238) " points="36 192 64 192 64 284 36 256"></polygon>
    <polygon id="CORNERS-l3-o2" stroke="#000000" style="fill: orange" transform="translate(18, 206) scale(-1, 1) translate(-18, -206) " points="4 160 32 160 32 252 4 224"></polygon>

    <rect id="EDGES-l0-o0" stroke="#000000" style="fill: white" x="96" y="160" width="64" height="64"></rect>
    <rect id="EDGES-l0-o1" stroke="#000000" style="fill: limegreen" transform="translate(128, 238) scale(1, -1) rotate(90) translate(-128, -238) " x="114" y="206" width="28" height="64"></rect>
    <rect id="EDGES-l1-o0" stroke="#000000" style="fill: white" x="160" y="96" width="64" height="64"></rect>
    <rect id="EDGES-l1-o1" stroke="#000000" style="fill: red" x="224" y="96" width="28" height="64"></rect>
    <rect id="EDGES-l2-o0" stroke="#000000" style="fill: white" x="96" y="32" width="64" height="64"></rect>
    <rect id="EDGES-l2-o1" stroke="#000000" style="fill: #26f" transform="translate(128, 18) scale(1, -1) rotate(90) translate(-128, -18) " x="114" y="-14" width="28" height="64"></rect>
    <rect id="EDGES-l3-o0" stroke="#000000" style="fill: white" x="32" y="96" width="64" height="64"></rect>
    <rect id="EDGES-l3-o1" stroke="#000000" style="fill: orange" x="4" y="96" width="28" height="64"></rect>

  </g>
  <g style="opacity: 0">
    <!-- CORNERS -->
    <use id="CORNERS-l4-o0" href="#sticker" style="fill: yellow"/>
    <use id="CORNERS-l4-o1" href="#sticker" style="fill: limegreen"/>
    <use id="CORNERS-l4-o2" href="#sticker" style="fill: red"/>

    <use id="CORNERS-l5-o0" href="#sticker" style="fill: yellow"/>
    <use id="CORNERS-l5-o1" href="#sticker" style="fill: orange"/>
    <use id="CORNERS-l5-o2" href="#sticker" style="fill: limegreen"/>

    <use id="CORNERS-l6-o0" href="#sticker" style="fill: yellow"/>
    <use id="CORNERS-l6-o1" href="#sticker" style="fill: #26f"/>
    <use id="CORNERS-l6-o2" href="#sticker"  style="fill: orange"/>

    <use id="CORNERS-l7-o0" href="#sticker" style="fill: yellow"/>
    <use id="CORNERS-l7-o1" href="#sticker" style="fill: red"/>
    <use id="CORNERS-l7-o2" href="#sticker" style="fill: #26f"/>

    <!-- EDGES -->
    <use id="EDGES-l4-o0"  href="#sticker" style="fill: yellow"/>
    <use id="EDGES-l4-o1"  href="#sticker" style="fill: limegreen"/>

    <use id="EDGES-l5-o0" href="#sticker" style="fill: yellow"/>
    <use id="EDGES-l5-o1" href="#sticker" style="fill: red"/>

    <use id="EDGES-l6-o0" href="#sticker" style="fill: yellow"/>
    <use id="EDGES-l6-o1" href="#sticker" style="fill: #26f"/>

    <use id="EDGES-l7-o0"  href="#sticker" style="fill: yellow"/>
    <use id="EDGES-l7-o1"  href="#sticker" style="fill: orange"/>

    <use id="EDGES-l8-o0"  href="#sticker" style="fill: limegreen"/>
    <use id="EDGES-l8-o1"  href="#sticker" style="fill: red"/>

    <use id="EDGES-l9-o0"  href="#sticker" style="fill: limegreen"/>
    <use id="EDGES-l9-o1"  href="#sticker" style="fill: orange"/>

    <use id="EDGES-l10-o0" href="#sticker" style="fill: #26f"/>
    <use id="EDGES-l10-o1" href="#sticker" style="fill: red"/>

    <use id="EDGES-l11-o0" href="#sticker" style="fill: #26f"/>
    <use id="EDGES-l11-o1" href="#sticker" style="fill: orange"/>

    <!-- CENTERS -->
    <!-- TODO: Allow the same sticker to be reused for multiple orientations -->
    <use id="CENTERS-l1-o0" href="#sticker" style="fill: orange"/>
    <use id="CENTERS-l1-o1" href="#sticker" style="fill: orange"/>
    <use id="CENTERS-l1-o2" href="#sticker" style="fill: orange"/>
    <use id="CENTERS-l1-o3" href="#sticker" style="fill: orange"/>

    <use id="CENTERS-l2-o0" href="#sticker" style="fill: limegreen"/>
    <use id="CENTERS-l2-o1" href="#sticker" style="fill: limegreen"/>
    <use id="CENTERS-l2-o2" href="#sticker" style="fill: limegreen"/>
    <use id="CENTERS-l2-o3" href="#sticker" style="fill: limegreen"/>

    <use id="CENTERS-l3-o0" href="#sticker" style="fill: red"/>
    <use id="CENTERS-l3-o1" href="#sticker" style="fill: red"/>
    <use id="CENTERS-l3-o2" href="#sticker" style="fill: red"/>
    <use id="CENTERS-l3-o3" href="#sticker" style="fill: red"/>

    <use id="CENTERS-l4-o0" href="#sticker" style="fill: #26f"/>
    <use id="CENTERS-l4-o1" href="#sticker" style="fill: #26f"/>
    <use id="CENTERS-l4-o2" href="#sticker" style="fill: #26f"/>
    <use id="CENTERS-l4-o3" href="#sticker" style="fill: #26f"/>

    <use id="CENTERS-l5-o0" href="#sticker" style="fill: yellow"/>
    <use id="CENTERS-l5-o1" href="#sticker" style="fill: yellow"/>
    <use id="CENTERS-l5-o2" href="#sticker" style="fill: yellow"/>
    <use id="CENTERS-l5-o3" href="#sticker" style="fill: yellow"/>
  </g>
</svg>`, cube3x3x3LLFaceSVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="204px" height="204px" viewBox="30 30 196 196" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <title>3x3x3 LL</title>
  <defs>
    <g id="sticker">
        <rect x="-10" y="-10" width="1" height="1" stroke="black" stroke-width="0.04px" />
    </g>
  </defs>
  <g id="3x3x3-LL" stroke="none" stroke-width="4" style="none" stroke-linejoin="round">
    <rect x="32" y="32" width="192" height="192" stroke="black" stroke-width="16px" />
    <rect id="CENTERS-l0-o0" stroke="#000000" style="fill: white" x="96" y="96" width="64" height="64"></rect>
    <rect id="CENTERS-l0-o1" stroke="#000000" style="fill: white" x="96" y="96" width="64" height="64"></rect>
    <rect id="CENTERS-l0-o2" stroke="#000000" style="fill: white" x="96" y="96" width="64" height="64"></rect>
    <rect id="CENTERS-l0-o3" stroke="#000000" style="fill: white" x="96" y="96" width="64" height="64"></rect>

    <rect id="CORNERS-l0-o0" stroke="#000000" style="fill: white" x="160" y="160" width="64" height="64"></rect>
    <rect id="CORNERS-l1-o0" stroke="#000000" style="fill: white" x="160" y="32" width="64" height="64"></rect>
    <rect id="CORNERS-l2-o0" stroke="#000000" style="fill: white" x="32" y="32" width="64" height="64"></rect>
    <rect id="CORNERS-l3-o0" stroke="#000000" style="fill: white" x="32" y="160" width="64" height="64"></rect>

    <rect id="EDGES-l0-o0" stroke="#000000" style="fill: white" x="96" y="160" width="64" height="64"></rect>
    <rect id="EDGES-l1-o0" stroke="#000000" style="fill: white" x="160" y="96" width="64" height="64"></rect>
    <rect id="EDGES-l2-o0" stroke="#000000" style="fill: white" x="96" y="32" width="64" height="64"></rect>
    <rect id="EDGES-l3-o0" stroke="#000000" style="fill: white" x="32" y="96" width="64" height="64"></rect>
  </g>
  <g style="opacity: 0">
    <polygon id="CORNERS-l0-o1" stroke="#000000" style="fill: red" points="224 160 252 160 252 252 224 224"></polygon>
    <polygon id="CORNERS-l0-o2" stroke="#000000" style="fill: limegreen" transform="translate(206, 238) scale(1, -1) rotate(-90) translate(-206, -238) " points="192 192 220 192 220 284 192 256"></polygon>
    <polygon id="CORNERS-l1-o1" stroke="#000000" style="fill: #26f" transform="translate(206, 18) rotate(-90) translate(-206, -18) " points="192 -28 220 -28 220 64 192 36"></polygon>
    <polygon id="CORNERS-l1-o2" stroke="#000000" style="fill: red" transform="translate(238, 50) scale(1, -1) translate(-238, -50) " points="224 4 252 4 252 96 224 68"></polygon>
    <polygon id="CORNERS-l2-o1" stroke="#000000" style="fill: orange" transform="translate(18, 50) scale(-1, -1) translate(-18, -50) " points="4 4 32 4 32 96 4 68"></polygon>
    <polygon id="CORNERS-l2-o2" stroke="#000000" style="fill: #26f" transform="translate(50, 18) scale(1, -1) rotate(90) translate(-50, -18) " points="36 -28 64 -28 64 64 36 36"></polygon>
    <polygon id="CORNERS-l3-o1" stroke="#000000" style="fill: limegreen" transform="translate(50, 238) rotate(90) translate(-50, -238) " points="36 192 64 192 64 284 36 256"></polygon>
    <polygon id="CORNERS-l3-o2" stroke="#000000" style="fill: orange" transform="translate(18, 206) scale(-1, 1) translate(-18, -206) " points="4 160 32 160 32 252 4 224"></polygon>

    <rect id="EDGES-l0-o1" stroke="#000000" style="fill: limegreen" transform="translate(128, 238) scale(1, -1) rotate(90) translate(-128, -238) " x="114" y="206" width="28" height="64"></rect>
    <rect id="EDGES-l1-o1" stroke="#000000" style="fill: red" x="224" y="96" width="28" height="64"></rect>
    <rect id="EDGES-l2-o1" stroke="#000000" style="fill: #26f" transform="translate(128, 18) scale(1, -1) rotate(90) translate(-128, -18) " x="114" y="-14" width="28" height="64"></rect>
    <rect id="EDGES-l3-o1" stroke="#000000" style="fill: orange" x="4" y="96" width="28" height="64"></rect>

    <!-- CORNERS -->
    <use id="CORNERS-l4-o0" href="#sticker" style="fill: yellow"/>
    <use id="CORNERS-l4-o1" href="#sticker" style="fill: limegreen"/>
    <use id="CORNERS-l4-o2" href="#sticker" style="fill: red"/>

    <use id="CORNERS-l5-o0" href="#sticker" style="fill: yellow"/>
    <use id="CORNERS-l5-o1" href="#sticker" style="fill: orange"/>
    <use id="CORNERS-l5-o2" href="#sticker" style="fill: limegreen"/>

    <use id="CORNERS-l6-o0" href="#sticker" style="fill: yellow"/>
    <use id="CORNERS-l6-o1" href="#sticker" style="fill: #26f"/>
    <use id="CORNERS-l6-o2" href="#sticker"  style="fill: orange"/>

    <use id="CORNERS-l7-o0" href="#sticker" style="fill: yellow"/>
    <use id="CORNERS-l7-o1" href="#sticker" style="fill: red"/>
    <use id="CORNERS-l7-o2" href="#sticker" style="fill: #26f"/>

    <!-- EDGES -->
    <use id="EDGES-l4-o0"  href="#sticker" style="fill: yellow"/>
    <use id="EDGES-l4-o1"  href="#sticker" style="fill: limegreen"/>

    <use id="EDGES-l5-o0" href="#sticker" style="fill: yellow"/>
    <use id="EDGES-l5-o1" href="#sticker" style="fill: red"/>

    <use id="EDGES-l6-o0" href="#sticker" style="fill: yellow"/>
    <use id="EDGES-l6-o1" href="#sticker" style="fill: #26f"/>

    <use id="EDGES-l7-o0"  href="#sticker" style="fill: yellow"/>
    <use id="EDGES-l7-o1"  href="#sticker" style="fill: orange"/>

    <use id="EDGES-l8-o0"  href="#sticker" style="fill: limegreen"/>
    <use id="EDGES-l8-o1"  href="#sticker" style="fill: red"/>

    <use id="EDGES-l9-o0"  href="#sticker" style="fill: limegreen"/>
    <use id="EDGES-l9-o1"  href="#sticker" style="fill: orange"/>

    <use id="EDGES-l10-o0" href="#sticker" style="fill: #26f"/>
    <use id="EDGES-l10-o1" href="#sticker" style="fill: red"/>

    <use id="EDGES-l11-o0" href="#sticker" style="fill: #26f"/>
    <use id="EDGES-l11-o1" href="#sticker" style="fill: orange"/>

    <!-- CENTERS -->
    <!-- TODO: Allow the same sticker to be reused for multiple orientations -->
    <use id="CENTERS-l1-o0" href="#sticker" style="fill: orange"/>
    <use id="CENTERS-l1-o1" href="#sticker" style="fill: orange"/>
    <use id="CENTERS-l1-o2" href="#sticker" style="fill: orange"/>
    <use id="CENTERS-l1-o3" href="#sticker" style="fill: orange"/>

    <use id="CENTERS-l2-o0" href="#sticker" style="fill: limegreen"/>
    <use id="CENTERS-l2-o1" href="#sticker" style="fill: limegreen"/>
    <use id="CENTERS-l2-o2" href="#sticker" style="fill: limegreen"/>
    <use id="CENTERS-l2-o3" href="#sticker" style="fill: limegreen"/>

    <use id="CENTERS-l3-o0" href="#sticker" style="fill: red"/>
    <use id="CENTERS-l3-o1" href="#sticker" style="fill: red"/>
    <use id="CENTERS-l3-o2" href="#sticker" style="fill: red"/>
    <use id="CENTERS-l3-o3" href="#sticker" style="fill: red"/>

    <use id="CENTERS-l4-o0" href="#sticker" style="fill: #26f"/>
    <use id="CENTERS-l4-o1" href="#sticker" style="fill: #26f"/>
    <use id="CENTERS-l4-o2" href="#sticker" style="fill: #26f"/>
    <use id="CENTERS-l4-o3" href="#sticker" style="fill: #26f"/>

    <use id="CENTERS-l5-o0" href="#sticker" style="fill: yellow"/>
    <use id="CENTERS-l5-o1" href="#sticker" style="fill: yellow"/>
    <use id="CENTERS-l5-o2" href="#sticker" style="fill: yellow"/>
    <use id="CENTERS-l5-o3" href="#sticker" style="fill: yellow"/>
  </g>
</svg>`;
var init_puzzles_dynamic_3x3x3_JWIWLLZA = () => {};

// node_modules/cubing/dist/lib/cubing/chunks/puzzles-dynamic-4x4x4-REUXFQJ4.js
var exports_puzzles_dynamic_4x4x4_REUXFQJ4 = {};
__export(exports_puzzles_dynamic_4x4x4_REUXFQJ4, {
  cube4x4x4LLSVG: () => cube4x4x4LLSVG
});
var cube4x4x4LLSVG = `<svg
  height="256"
  viewBox="0 0 256 256"
  width="256"
  xmlns="http://www.w3.org/2000/svg"
  xmlns:xlink="http://www.w3.org/1999/xlink"
>
  <g fill="none" fill-rule="nonzero" stroke="#000">
    <g stroke-linejoin="round" stroke-width="3" transform="translate(17 17)">
      <!-- U -->
      <path id="CORNERS-l1-o0" d="m184.6 147.8v36.8h-36.8v-36.8z" style="fill: white" />
      <path id="EDGES-l10-o0" d="m147.8 184.6h-36.8v-36.8h36.8z" style="fill: white" />
      <path id="EDGES-l0-o0" d="m111 147.8v36.8h-36.8v-36.8z" style="fill: white" />
      <path id="CORNERS-l0-o0" d="m74.2 184.6h-36.8v-36.8h36.8z" style="fill: white" />
      <path id="EDGES-l6-o0" d="m37.4 147.8v-36.8h36.8v36.8z" style="fill: white" />
      <path id="CENTERS-l10-o0" d="m74.2 111h36.8v36.8h-36.8z" style="fill: white" />
      <path id="CENTERS-l21-o0" d="m111 147.8v-36.8h36.8v36.8z" style="fill: white" />
      <path id="EDGES-l2-o0" d="m147.8 111h36.8v36.8h-36.8z" style="fill: white" />
      <path id="EDGES-l21-o0" d="m184.6 74.2v36.8h-36.8v-36.8z" style="fill: white" />
      <path id="CENTERS-l15-o0" d="m147.8 111h-36.8v-36.8h36.8z" style="fill: white" />
      <path id="CENTERS-l6-o0" d="m111 74.2v36.8h-36.8v-36.8z" style="fill: white" />
      <path id="EDGES-l22-o0" d="m74.2 111h-36.8v-36.8h36.8z" style="fill: white" />
      <path id="CORNERS-l6-o0" d="m37.4 74.2v-36.8h36.8v36.8z" style="fill: white" />
      <path id="EDGES-l15-o0" d="m74.2 37.4h36.8v36.8h-36.8z" style="fill: white" />
      <path id="EDGES-l18-o0" d="m111 74.2v-36.8h36.8v36.8z" style="fill: white" />
      <path id="CORNERS-l3-o0" d="m147.8 37.4h36.8v36.8h-36.8z" style="fill: white" />

      <path id="CORNERS-l0-o1" d="m.6000061 221.399997 36.7999939-36.8h36.8v36.8z" style="fill: limegreen" />
      <path id="EDGES-l0-o1" d="m74.2 184.599997h36.8v36.8h-36.8z" style="fill: limegreen" />
      <path id="EDGES-l10-o1" d="m111 221.399997v-36.8h36.8v36.8z" style="fill: limegreen" />
      <path id="CORNERS-l1-o2" d="m147.8 184.599997h36.8l36.799994 36.8h-73.599994z" style="fill: limegreen" />

      <path id="CORNERS-l0-o2" d="m-17.7999969 166.2h36.8l36.7999938 36.8h-73.5999938z" style="fill: orange" transform="matrix(0 1 -1 0 203.600003 165.599997)" />
      <path id="EDGES-l6-o1" d="m.60000305 147.8v-36.8h36.80000005v36.8z" style="fill: orange" transform="matrix(0 1 -1 0 148.400003 110.399997)" />
      <path id="EDGES-l22-o1" d="m.60000305 74.2h36.80000005v36.8h-36.80000005z" style="fill: orange" transform="matrix(0 1 -1 0 111.600003 73.599997)" />
      <path id="CORNERS-l6-o1" d="m-17.7999966 55.8 36.7999997-36.8h36.8v36.8z" style="fill: orange" transform="matrix(0 1 -1 0 56.400003 18.399997)" />

      <path id="CORNERS-l3-o1" d="m147.800006 37.3999992 36.799994-36.79999996h36.8v36.79999996z" style="fill: #26f" transform="matrix(-1 0 0 -1 369.2 37.999998)" />
      <path id="EDGES-l18-o1" d="m111 .59999924h36.8v36.79999996h-36.8z" style="fill: #26f" transform="matrix(-1 0 0 -1 258.8 37.999998)" />
      <path id="EDGES-l15-o1" d="m74.2 37.3999992v-36.79999996h36.8v36.79999996z" style="fill: #26f" transform="matrix(-1 0 0 -1 185.2 37.999998)" />
      <path id="CORNERS-l6-o2" d="m.6.59999924h36.8l36.7999939 36.79999996h-73.5999939z" style="fill: #26f" transform="matrix(-1 0 0 -1 74.8 37.999998)" />

      <path id="CORNERS-l1-o1" d="m166.200018 203 36.799994-36.8h36.8v36.8z" style="fill: red" transform="matrix(0 -1 1 0 18.400012 387.600012)" />
      <path id="EDGES-l2-o1" d="m184.600012 111h36.8v36.8h-36.8z" style="fill: red" transform="matrix(0 -1 1 0 73.600012 332.400012)" />
      <path id="EDGES-l21-o1" d="m184.600012 111v-36.8h36.8v36.8z" style="fill: red" transform="matrix(0 -1 1 0 110.400012 295.600012)" />
      <path id="CORNERS-l3-o2" d="m166.200012 19h36.8l36.8 36.8h-73.6z" style="fill: red" transform="matrix(0 -1 1 0 165.600012 240.400012)" />
    </g>
    <g opacity="0" transform="translate(17 242)">
      <path id="EDGES-l1-o0" d="m12 0v1h-1v-1z" style="fill: limegreen" />
      <path id="CENTERS-l0-o0" d="m10 1h-1v-1h1z" style="fill: limegreen" />
      <path id="CENTERS-l23-o0" d="m9 0v1h-1v-1z" style="fill: limegreen" />
      <path id="EDGES-l20-o0" d="m7 1h-1v-1h1z" style="fill: limegreen" />
      <path id="EDGES-l23-o0" d="m6 2v-1h1v1z" style="fill: limegreen" />
      <path id="CENTERS-l14-o0" d="m8 1h1v1h-1z" style="fill: limegreen" />
      <path id="CENTERS-l1-o0" d="m9 2v-1h1v1z" style="fill: limegreen" />
      <path id="EDGES-l7-o0" d="m11 1h1v1h-1z" style="fill: limegreen" />
      <path id="CORNERS-l4-o1" d="m12 3v1h-1v-1z" style="fill: limegreen" />
      <path id="EDGES-l14-o1" d="m10 4h-1v-1h1z" style="fill: limegreen" />
      <path id="EDGES-l3-o1" d="m9 3v1h-1v-1z" style="fill: limegreen" />
      <path id="CORNERS-l2-o2" d="m7 4h-1v-1h1z" style="fill: limegreen" />

      <path id="CORNERS-l2-o0" d="m6 6v-1h1v1z" style="fill: yellow"/>
      <path id="EDGES-l3-o0" d="m8 5h1v1h-1z" style="fill: yellow"/>
      <path id="EDGES-l14-o0" d="m9 6v-1h1v1z" style="fill: yellow"/>
      <path id="CORNERS-l4-o0" d="m11 5h1v1h-1z" style="fill: yellow"/>
      <path id="EDGES-l5-o0" d="m12 7v1h-1v-1z" style="fill: yellow"/>
      <path id="CENTERS-l3-o0" d="m10 8h-1v-1h1z" style="fill: yellow"/>
      <path id="CENTERS-l16-o0" d="m9 7v1h-1v-1z" style="fill: yellow"/>
      <path id="EDGES-l9-o0" d="m7 8h-1v-1h1z" style="fill: yellow"/>
      <path id="EDGES-l16-o0" d="m6 9v-1h1v1z" style="fill: yellow"/>
      <path id="CENTERS-l8-o0" d="m8 8h1v1h-1z" style="fill: yellow"/>
      <path id="CENTERS-l5-o0" d="m9 9v-1h1v1z" style="fill: yellow"/>
      <path id="EDGES-l12-o0" d="m11 8h1v1h-1z" style="fill: yellow"/>
      <path id="CORNERS-l5-o0" d="m12 10v1h-1v-1z" style="fill: yellow"/>
      <path id="EDGES-l8-o0" d="m10 11h-1v-1h1z" style="fill: yellow"/>
      <path id="EDGES-l19-o0" d="m9 10v1h-1v-1z" style="fill: yellow"/>
      <path id="CORNERS-l7-o0" d="m7 11h-1v-1h1z" style="fill: yellow"/>

      <path id="EDGES-l9-o1" d="m5 0v1h-1v-1z" style="fill: orange" />
      <path id="CENTERS-l20-o0" d="m4 1h1v1h-1z" style="fill: orange" />
      <path id="CENTERS-l22-o0" d="m5 3v1h-1v-1z" style="fill: orange" />
      <path id="EDGES-l20-o1" d="m4 4h-1v-1h1z" style="fill: orange" />
      <path id="EDGES-l23-o1" d="m3 2v-1h1v1z" style="fill: orange" />
      <path id="CENTERS-l17-o0" d="m4 1h-1v-1h1z" style="fill: orange" />
      <path id="CENTERS-l9-o0" d="m2 0v1h-1v-1z" style="fill: orange" />
      <path id="EDGES-l16-o1" d="m1 1h1v1h-1z" style="fill: orange" />
      <path id="CORNERS-l7-o2" d="m2 3v1h-1v-1z" style="fill: orange" />
      <path id="EDGES-l17-o1" d="m1 4h-1v-1h1z" style="fill: orange" />
      <path id="EDGES-l13-o1" d="m0 2v-1h1v1z" style="fill: orange" />
      <path id="CORNERS-l2-o1" d="m1 1h-1v-1h1z" style="fill: orange" />

      <path id="EDGES-l11-o0" d="m25 3v1h-1v-1z" style="fill: #26f" />
      <path id="CENTERS-l19-o0" d="m23 4h-1v-1h1z" style="fill: #26f" />
      <path id="CENTERS-l13-o0" d="m22 3v1h-1v-1z" style="fill: #26f" />
      <path id="EDGES-l17-o0" d="m20 4h-1v-1h1z" style="fill: #26f" />
      <path id="EDGES-l13-o0" d="m19 2v-1h1v1z" style="fill: #26f" />
      <path id="CENTERS-l18-o0" d="m21 1h1v1h-1z" style="fill: #26f" />
      <path id="CENTERS-l11-o0" d="m22 2v-1h1v1z" style="fill: #26f" />
      <path id="EDGES-l4-o0" d="m24 1h1v1h-1z" style="fill: #26f" />
      <path id="CORNERS-l7-o1" d="m25 0v1h-1v-1z" style="fill: #26f" />
      <path id="EDGES-l19-o1" d="m23 1h-1v-1h1z" style="fill: #26f" />
      <path id="EDGES-l8-o1" d="m22 0v1h-1v-1z" style="fill: #26f" />
      <path id="CORNERS-l5-o2" d="m20 1h-1v-1h1z" style="fill: #26f" />

      <path id="EDGES-l7-o1" d="m14 4h-1v-1h1z" style="fill: red" />
      <path id="CENTERS-l7-o0" d="m13 2v-1h1v1z" style="fill: red" />
      <path id="CENTERS-l12-o0" d="m14 1h-1v-1h1z" style="fill: red" />
      <path id="EDGES-l5-o1" d="m15 0v1h-1v-1z" style="fill: red" />
      <path id="EDGES-l12-o1" d="m14 1h1v1h-1z" style="fill: red" />
      <path id="CENTERS-l4-o0" d="m15 3v1h-1v-1z" style="fill: red" />
      <path id="CENTERS-l2-o0" d="m17 4h-1v-1h1z" style="fill: red" />
      <path id="EDGES-l1-o1" d="m16 2v-1h1v1z" style="fill: red" />
      <path id="CORNERS-l4-o2" d="m17 1h-1v-1h1z" style="fill: red" />
      <path id="EDGES-l4-o1" d="m18 0v1h-1v-1z" style="fill: red" />
      <path id="EDGES-l11-o1" d="m17 1h1v1h-1z" style="fill: red" />
      <path id="CORNERS-l5-o1" d="m18 3v1h-1v-1z" style="fill: red" />
    </g>
  </g>
</svg>`;
var init_puzzles_dynamic_4x4x4_REUXFQJ4 = () => {};

// node_modules/cubing/dist/lib/cubing/chunks/puzzles-dynamic-unofficial-P3TW433I.js
var exports_puzzles_dynamic_unofficial_P3TW433I = {};
__export(exports_puzzles_dynamic_unofficial_P3TW433I, {
  rediCubeSVG: () => rediCubeSVG,
  rediCubeJSON: () => rediCubeJSON,
  loopoverSVG: () => loopoverSVG,
  loopoverJSON: () => loopoverJSON,
  kilominxSVG: () => kilominxSVG,
  ftoSVG: () => ftoSVG,
  babyFTOSVG: () => babyFTOSVG
});
var babyFTOSVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1348px" height="556px" viewBox="210 210 1588 796" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
    <title>fto</title>
    <g id="fto" stroke="none" stroke-width="1" fill="none" fill-rule="evenodd" stroke-linejoin="round">
      <g transform="translate(-360, 0)">
        <g id="BL" transform="translate(2020, 608) scale(-1, -1) rotate(90) translate(-2040, -608) translate(1560, 368)" stroke="#000000" stroke-width="12">
            <polygon id="C4RNER-l4-o3" style="fill: #ff8000;" points="480 0 640 160 320 160"></polygon>
            <polygon id="C4RNER-l5-o2" style="fill: #ff8000;" points="640 160 800 320 480 320"></polygon>
            <polygon id="CENTERS-l2-o0" style="fill: #ff8000;" transform="translate(480, 240) scale(1, -1) translate(-480, -240) " points="480 160 640 320 320 320"></polygon>
            <polygon id="C4RNER-l3-o1" style="fill: #ff8000;" points="320 160 480 320 160 320"></polygon>
        </g>
        <g id="D" transform="translate(1280, 628)" stroke="#000000" stroke-width="12">
            <polygon id="C4RNER-l4-o0" style="fill: #f4f400;" points="480 0 640 160 320 160"></polygon>
            <polygon id="C4RNER-l3-o0" style="fill: #f4f400;" points="640 160 800 320 480 320"></polygon>
            <polygon id="CENTERS-l4-o0" style="fill: #f4f400;" transform="translate(480, 240) scale(1, -1) translate(-480, -240) " points="480 160 640 320 320 320"></polygon>
            <polygon id="C4RNER-l1-o0" style="fill: #f4f400;" points="320 160 480 320 160 320"></polygon>
        </g>
        <g id="BR" transform="translate(1500, 608) scale(1, -1) rotate(90) translate(-1480, -608) translate(1000, 368)" stroke="#000000" stroke-width="12">
            <polygon id="C4RNER-l4-o1" style="fill: #aaaaaa;" points="480 0 640 160 320 160"></polygon>
            <polygon id="C4RNER-l2-o2" style="fill: #aaaaaa;" points="640 160 800 320 480 320"></polygon>
            <polygon id="CENTERS-l1-o0" style="fill: #aaaaaa;" transform="translate(480, 240) scale(1, -1) translate(-480, -240) " points="480 160 640 320 320 320"></polygon>
            <polygon id="C4RNER-l1-o3" style="fill: #aaaaaa;" points="320 160 480 320 160 320"></polygon>
        </g>
        <g id="B" transform="translate(1760, 348) scale(1, -1) translate(-1760, -328) translate(1280, 88)" stroke="#000000" stroke-width="12">
            <polygon id="C4RNER-l4-o2" style="fill: #2266ff;" points="480 0 640 160 320 160"></polygon>
            <polygon id="C4RNER-l5-o3" style="fill: #2266ff;" points="640 160 800 320 480 320"></polygon>
            <polygon id="CENTERS-l6-o0" style="fill: #2266ff;" transform="translate(480, 240) scale(1, -1) translate(-480, -240) " points="480 160 640 320 320 320"></polygon>
            <polygon id="C4RNER-l2-o1" style="fill: #2266ff;" points="320 160 480 320 160 320"></polygon>
        </g>
      </g>
      <g id="R" transform="translate(868, 608) scale(-1, -1) rotate(90) translate(-888, -608) translate(408, 368)" stroke="#000000" stroke-width="12">
          <polygon id="C4RNER-l0-o1" style="fill: red;" points="480 0 640 160 320 160"></polygon>
          <polygon id="C4RNER-l2-o3" style="fill: red;" points="640 160 800 320 480 320"></polygon>
          <polygon id="CENTERS-l3-o0" style="fill: red;" transform="translate(480, 240) scale(1, -1) translate(-480, -240) " points="480 160 640 320 320 320"></polygon>
          <polygon id="C4RNER-l1-o2" style="fill: red;" points="320 160 480 320 160 320"></polygon>
      </g>
      <g id="F" transform="translate(128, 628)" stroke="#000000" stroke-width="12">
          <polygon id="C4RNER-l0-o2" style="fill: #44ee00;" points="480 0 640 160 320 160"></polygon>
          <polygon id="C4RNER-l1-o1" style="fill: #44ee00;" points="640 160 800 320 480 320"></polygon>
          <polygon id="CENTERS-l0-o0" style="fill: #44ee00;" transform="translate(480, 240) scale(1, -1) translate(-480, -240) " points="480 160 640 320 320 320"></polygon>
          <polygon id="C4RNER-l3-o3" style="fill: #44ee00;" points="320 160 480 320 160 320"></polygon>
      </g>
      <g id="L" transform="translate(348, 608) scale(1, -1) rotate(90) translate(-328, -608) translate(-152, 368)" stroke="#000000" stroke-width="12">
          <polygon id="C4RNER-l0-o3" style="fill: #8800dd;" points="480 0 640 160 320 160"></polygon>
          <polygon id="C4RNER-l5-o1" style="fill: #8800dd;" points="640 160 800 320 480 320"></polygon>
          <polygon id="CENTERS-l5-o0" style="fill: #8800dd;" transform="translate(480, 240) scale(1, -1) translate(-480, -240) " points="480 160 640 320 320 320"></polygon>
          <polygon id="C4RNER-l3-o2" style="fill: #8800dd;" points="320 160 480 320 160 320"></polygon>
      </g>
      <g id="U" transform="translate(608, 348) scale(1, -1) translate(-608, -328) translate(128, 88)" stroke="#000000" stroke-width="12">
          <polygon id="C4RNER-l0-o0" style="fill: #ffffff;" points="480 0 640 160 320 160"></polygon>
          <polygon id="C4RNER-l2-o0" style="fill: #ffffff;" points="640 160 800 320 480 320"></polygon>
          <polygon id="CENTERS-l7-o0" style="fill: #ffffff;" transform="translate(480, 240) scale(1, -1) translate(-480, -240) " points="480 160 640 320 320 320"></polygon>
          <polygon id="C4RNER-l5-o0" style="fill: #ffffff;" points="320 160 480 320 160 320"></polygon>
      </g>
    </g>
</svg>
`, ftoSVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="2368px" height="1216px" viewBox="0 0 2368 1216" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
    <title>fto</title>
    <g id="fto" stroke="none" stroke-width="1" fill="none" fill-rule="evenodd" stroke-linejoin="round">
        <g id="BL" transform="translate(2040.000000, 608.000000) scale(-1, -1) rotate(90.000000) translate(-2040.000000, -608.000000) translate(1560.000000, 368.000000)" stroke="#000000" stroke-width="12">
            <polygon id="C4RNER-l4-o3" style="fill: #ff8000;" points="480 0 640 160 320 160"></polygon>
            <polygon id="EDGES-l9-o0" style="fill: #ff8000;" points="640 160 800 320 480 320"></polygon>
            <polygon id="CENTERS-l16-o0" style="fill: #ff8000;" transform="translate(480.000000, 240.000000) scale(1, -1) translate(-480.000000, -240.000000) " points="480 160 640 320 320 320"></polygon>
            <polygon id="EDGES-l3-o0" style="fill: #ff8000;" points="320 160 480 320 160 320"></polygon>
            <polygon id="C4RNER-l3-o2" style="fill: #ff8000;" points="800 320 960 480 640 480"></polygon>
            <polygon id="CENTERS-l19-o0" style="fill: #ff8000;" transform="translate(640.000000, 400.000000) scale(1, -1) translate(-640.000000, -400.000000) " points="640 320 800 480 480 480"></polygon>
            <polygon id="EDGES-l7-o0" style="fill: #ff8000;" points="480 320 640 480 320 480"></polygon>
            <polygon id="CENTERS-l3-o0" style="fill: #ff8000;" transform="translate(320.000000, 400.000000) scale(1, -1) translate(-320.000000, -400.000000) " points="320 320 480 480 160 480"></polygon>
            <polygon id="C4RNER-l0-o1" style="fill: #ff8000;" points="160 320 320 480 0 480"></polygon>
        </g>
        <g id="D" transform="translate(1280.000000, 648.000000)" stroke="#000000" stroke-width="12">
            <polygon id="C4RNER-l4-o0" style="fill: #f4f400;" points="480 0 640 160 320 160"></polygon>
            <polygon id="EDGES-l3-o1" style="fill: #f4f400;" points="640 160 800 320 480 320"></polygon>
            <polygon id="CENTERS-l8-o0" style="fill: #f4f400;" transform="translate(480.000000, 240.000000) scale(1, -1) translate(-480.000000, -240.000000) " points="480 160 640 320 320 320"></polygon>
            <polygon id="EDGES-l5-o1" style="fill: #f4f400;" points="320 160 480 320 160 320"></polygon>
            <polygon id="C4RNER-l0-o0" style="fill: #f4f400;" points="800 320 960 480 640 480"></polygon>
            <polygon id="CENTERS-l17-o0" style="fill: #f4f400;" transform="translate(640.000000, 400.000000) scale(1, -1) translate(-640.000000, -400.000000) " points="640 320 800 480 480 480"></polygon>
            <polygon id="EDGES-l1-o1" style="fill: #f4f400;" points="480 320 640 480 320 480"></polygon>
            <polygon id="CENTERS-l6-o0" style="fill: #f4f400;" transform="translate(320.000000, 400.000000) scale(1, -1) translate(-320.000000, -400.000000) " points="320 320 480 480 160 480"></polygon>
            <polygon id="C4RNER-l2-o0" style="fill: #f4f400;" points="160 320 320 480 0 480"></polygon>
        </g>
        <g id="BR" transform="translate(1480.000000, 608.000000) scale(1, -1) rotate(90.000000) translate(-1480.000000, -608.000000) translate(1000.000000, 368.000000)" stroke="#000000" stroke-width="12">
            <polygon id="C4RNER-l4-o1" style="fill: #aaaaaa;" points="480 0 640 160 320 160"></polygon>
            <polygon id="EDGES-l2-o0" style="fill: #aaaaaa;" points="640 160 800 320 480 320"></polygon>
            <polygon id="CENTERS-l15-o0" style="fill: #aaaaaa;" transform="translate(480.000000, 240.000000) scale(1, -1) translate(-480.000000, -240.000000) " points="480 160 640 320 320 320"></polygon>
            <polygon id="EDGES-l5-o0" style="fill: #aaaaaa;" points="320 160 480 320 160 320"></polygon>
            <polygon id="C4RNER-l5-o2" style="fill: #aaaaaa;" points="800 320 960 480 640 480"></polygon>
            <polygon id="CENTERS-l2-o0" style="fill: #aaaaaa;" transform="translate(640.000000, 400.000000) scale(1, -1) translate(-640.000000, -400.000000) " points="640 320 800 480 480 480"></polygon>
            <polygon id="EDGES-l4-o0" style="fill: #aaaaaa;" points="480 320 640 480 320 480"></polygon>
            <polygon id="CENTERS-l4-o0" style="fill: #aaaaaa;" transform="translate(320.000000, 400.000000) scale(1, -1) translate(-320.000000, -400.000000) " points="320 320 480 480 160 480"></polygon>
            <polygon id="C4RNER-l2-o3" style="fill: #aaaaaa;" points="160 320 320 480 0 480"></polygon>
        </g>
        <g id="B" transform="translate(1760.000000, 328.000000) scale(1, -1) translate(-1760.000000, -328.000000) translate(1280.000000, 88.000000)" stroke="#000000" stroke-width="12">
            <polygon id="C4RNER-l4-o2" style="fill: #2266ff;" points="480 0 640 160 320 160"></polygon>
            <polygon id="EDGES-l9-o1" style="fill: #2266ff;" points="640 160 800 320 480 320"></polygon>
            <polygon id="CENTERS-l13-o0" style="fill: #2266ff;" transform="translate(480.000000, 240.000000) scale(1, -1) translate(-480.000000, -240.000000) " points="480 160 640 320 320 320"></polygon>
            <polygon id="EDGES-l2-o1" style="fill: #2266ff;" points="320 160 480 320 160 320"></polygon>
            <polygon id="C4RNER-l3-o3" style="fill: #2266ff;" points="800 320 960 480 640 480"></polygon>
            <polygon id="CENTERS-l12-o0" style="fill: #2266ff;" transform="translate(640.000000, 400.000000) scale(1, -1) translate(-640.000000, -400.000000) " points="640 320 800 480 480 480"></polygon>
            <polygon id="EDGES-l8-o1" style="fill: #2266ff;" points="480 320 640 480 320 480"></polygon>
            <polygon id="CENTERS-l10-o0" style="fill: #2266ff;" transform="translate(320.000000, 400.000000) scale(1, -1) translate(-320.000000, -400.000000) " points="320 320 480 480 160 480"></polygon>
            <polygon id="C4RNER-l5-o1" style="fill: #2266ff;" points="160 320 320 480 0 480"></polygon>
        </g>
        <g id="R" transform="translate(888.000000, 608.000000) scale(-1, -1) rotate(90.000000) translate(-888.000000, -608.000000) translate(408.000000, 368.000000)" stroke="#000000" stroke-width="12">
            <polygon id="C4RNER-l1-o1" style="fill: red;" points="480 0 640 160 320 160"></polygon>
            <polygon id="EDGES-l6-o1" style="fill: red;" points="640 160 800 320 480 320"></polygon>
            <polygon id="CENTERS-l7-o0" style="fill: red;" transform="translate(480.000000, 240.000000) scale(1, -1) translate(-480.000000, -240.000000) " points="480 160 640 320 320 320"></polygon>
            <polygon id="EDGES-l0-o1" style="fill: red;" points="320 160 480 320 160 320"></polygon>
            <polygon id="C4RNER-l5-o3" style="fill: red;" points="800 320 960 480 640 480"></polygon>
            <polygon id="CENTERS-l5-o0" style="fill: red;" transform="translate(640.000000, 400.000000) scale(1, -1) translate(-640.000000, -400.000000) " points="640 320 800 480 480 480"></polygon>
            <polygon id="EDGES-l4-o1" style="fill: red;" points="480 320 640 480 320 480"></polygon>
            <polygon id="CENTERS-l11-o0" style="fill: red;" transform="translate(320.000000, 400.000000) scale(1, -1) translate(-320.000000, -400.000000) " points="320 320 480 480 160 480"></polygon>
            <polygon id="C4RNER-l2-o2" style="fill: red;" points="160 320 320 480 0 480"></polygon>
        </g>
        <g id="F" transform="translate(128.000000, 648.000000)" stroke="#000000" stroke-width="12">
            <polygon id="C4RNER-l1-o2" style="fill: #44ee00;" points="480 0 640 160 320 160"></polygon>
            <polygon id="EDGES-l0-o0" style="fill: #44ee00;" points="640 160 800 320 480 320"></polygon>
            <polygon id="CENTERS-l0-o0" style="fill: #44ee00;" transform="translate(480.000000, 240.000000) scale(1, -1) translate(-480.000000, -240.000000) " points="480 160 640 320 320 320"></polygon>
            <polygon id="EDGES-l10-o0" style="fill: #44ee00;" points="320 160 480 320 160 320"></polygon>
            <polygon id="C4RNER-l2-o1" style="fill: #44ee00;" points="800 320 960 480 640 480"></polygon>
            <polygon id="CENTERS-l1-o0" style="fill: #44ee00;" transform="translate(640.000000, 400.000000) scale(1, -1) translate(-640.000000, -400.000000) " points="640 320 800 480 480 480"></polygon>
            <polygon id="EDGES-l1-o0" style="fill: #44ee00;" points="480 320 640 480 320 480"></polygon>
            <polygon id="CENTERS-l14-o0" style="fill: #44ee00;" transform="translate(320.000000, 400.000000) scale(1, -1) translate(-320.000000, -400.000000) " points="320 320 480 480 160 480"></polygon>
            <polygon id="C4RNER-l0-o3" style="fill: #44ee00;" points="160 320 320 480 0 480"></polygon>
        </g>
        <g id="L" transform="translate(328.000000, 608.000000) scale(1, -1) rotate(90.000000) translate(-328.000000, -608.000000) translate(-152.000000, 368.000000)" stroke="#000000" stroke-width="12">
            <polygon id="C4RNER-l1-o3" style="fill: #8800dd;" points="480 0 640 160 320 160"></polygon>
            <polygon id="EDGES-l11-o1" style="fill: #8800dd;" points="640 160 800 320 480 320"></polygon>
            <polygon id="CENTERS-l21-o0" style="fill: #8800dd;" transform="translate(480.000000, 240.000000) scale(1, -1) translate(-480.000000, -240.000000) " points="480 160 640 320 320 320"></polygon>
            <polygon id="EDGES-l10-o1" style="fill: #8800dd;" points="320 160 480 320 160 320"></polygon>
            <polygon id="C4RNER-l3-o1" style="fill: #8800dd;" points="800 320 960 480 640 480"></polygon>
            <polygon id="CENTERS-l18-o0" style="fill: #8800dd;" transform="translate(640.000000, 400.000000) scale(1, -1) translate(-640.000000, -400.000000) " points="640 320 800 480 480 480"></polygon>
            <polygon id="EDGES-l7-o1" style="fill: #8800dd;" points="480 320 640 480 320 480"></polygon>
            <polygon id="CENTERS-l9-o0" style="fill: #8800dd;" transform="translate(320.000000, 400.000000) scale(1, -1) translate(-320.000000, -400.000000) " points="320 320 480 480 160 480"></polygon>
            <polygon id="C4RNER-l0-o2" style="fill: #8800dd;" points="160 320 320 480 0 480"></polygon>
        </g>
        <g id="U" transform="translate(608.000000, 328.000000) scale(1, -1) translate(-608.000000, -328.000000) translate(128.000000, 88.000000)" stroke="#000000" stroke-width="12">
            <polygon id="C4RNER-l1-o0" style="fill: #ffffff;" points="480 0 640 160 320 160"></polygon>
            <polygon id="EDGES-l6-o0" style="fill: #ffffff;" points="640 160 800 320 480 320"></polygon>
            <polygon id="CENTERS-l20-o0" style="fill: #ffffff;" transform="translate(480.000000, 240.000000) scale(1, -1) translate(-480.000000, -240.000000) " points="480 160 640 320 320 320"></polygon>
            <polygon id="EDGES-l11-o0" style="fill: #ffffff;" points="320 160 480 320 160 320"></polygon>
            <polygon id="C4RNER-l5-o0" style="fill: #ffffff;" points="800 320 960 480 640 480"></polygon>
            <polygon id="CENTERS-l23-o0" style="fill: #ffffff;" transform="translate(640.000000, 400.000000) scale(1, -1) translate(-640.000000, -400.000000) " points="640 320 800 480 480 480"></polygon>
            <polygon id="EDGES-l8-o0" style="fill: #ffffff;" points="480 320 640 480 320 480"></polygon>
            <polygon id="CENTERS-l22-o0" style="fill: #ffffff;" transform="translate(320.000000, 400.000000) scale(1, -1) translate(-320.000000, -400.000000) " points="320 320 480 480 160 480"></polygon>
            <polygon id="C4RNER-l3-o0" style="fill: #ffffff;" points="160 320 320 480 0 480"></polygon>
        </g>
    </g>
</svg>
`, kilominxSVG = `<svg id="svg" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 800 500">
<style type="text/css"><![CDATA[.sticker { stroke: #000000; stroke-width: 1px; }]]></style>
<g><title>U</title>
<polygon id="CORNERS-l7-o0" class="sticker" style="fill: #ffffff" points="247.941 89.861 283.500 115.696 269.918 157.499 212.382 138.805"/>
<polygon id="CORNERS-l1-o0" class="sticker" style="fill: #ffffff" points="154.845 157.499 141.263 115.696 176.822 89.861 212.382 138.805"/>
<polygon id="CORNERS-l6-o0" class="sticker" style="fill: #ffffff" points="176.822 89.861 212.381 64.025 247.941 89.861 212.382 138.805"/>
<polygon id="CORNERS-l0-o0" class="sticker" style="fill: #ffffff" points="212.381 199.301 168.427 199.301 154.845 157.499 212.382 138.805"/>
<polygon id="CORNERS-l2-o0" class="sticker" style="fill: #ffffff" points="269.918 157.499 256.335 199.301 212.381 199.301 212.382 138.805"/>
</g><g><title>F</title>
<polygon id="CORNERS-l8-o0" class="sticker" style="fill: #008800" points="247.941 319.263 212.381 345.098 176.822 319.263 212.382 270.32"/>
<polygon id="CORNERS-l2-o2" class="sticker" style="fill: #008800" points="212.381 209.823 256.335 209.823 269.918 251.625 212.382 270.32"/>
<polygon id="CORNERS-l19-o1" class="sticker" style="fill: #008800" points="269.918 251.625 283.500 293.428 247.941 319.263 212.382 270.32"/>
<polygon id="CORNERS-l0-o1" class="sticker" style="fill: #008800" points="154.845 251.625 168.427 209.823 212.381 209.823 212.382 270.32"/>
<polygon id="CORNERS-l3-o2" class="sticker" style="fill: #008800" points="176.822 319.263 141.263 293.428 154.845 251.625 212.382 270.32"/>
</g><g><title>L</title>
<polygon id="CORNERS-l4-o0" class="sticker" style="fill: #8800dd" points="87.302 290.176 43.349 290.176 29.766 248.374 87.303 229.68"/>
<polygon id="CORNERS-l0-o2" class="sticker" style="fill: #8800dd" points="122.862 180.736 158.421 206.571 144.839 248.374 87.303 229.68"/>
<polygon id="CORNERS-l3-o1" class="sticker" style="fill: #8800dd" points="144.839 248.374 131.256 290.176 87.302 290.176 87.303 229.68"/>
<polygon id="CORNERS-l1-o1" class="sticker" style="fill: #8800dd" points="51.743 180.736 87.302 154.901 122.862 180.736 87.303 229.68"/>
<polygon id="CORNERS-l5-o2" class="sticker" style="fill: #8800dd" points="29.766 248.374 16.184 206.571 51.743 180.736 87.303 229.68"/>
</g><g><title>BL</title>
<polygon id="CORNERS-l10-o0" class="sticker" style="fill: #ffff00" points="700.480 172.224 664.921 198.059 629.361 172.224 664.921 123.281"/>
<polygon id="CORNERS-l1-o2" class="sticker" style="fill: #ffff00" points="664.921 62.784 708.874 62.784 722.457 104.586 664.921 123.281"/>
<polygon id="CORNERS-l5-o1" class="sticker" style="fill: #ffff00" points="722.457 104.586 736.039 146.389 700.480 172.224 664.921 123.281"/>
<polygon id="CORNERS-l6-o1" class="sticker" style="fill: #ffff00" points="607.384 104.586 620.967 62.784 664.921 62.784 664.921 123.281"/>
<polygon id="CORNERS-l11-o2" class="sticker" style="fill: #ffff00" points="629.361 172.224 593.802 146.389 607.384 104.586 664.921 123.281"/>
</g><g><title>BR</title>
<polygon id="CORNERS-l13-o0" class="sticker" style="fill: #0000ff" points="545.874 172.224 510.315 198.059 474.755 172.224 510.315 123.281"/>
<polygon id="CORNERS-l6-o2" class="sticker" style="fill: #0000ff" points="510.315 62.784 554.269 62.784 567.851 104.586 510.315 123.281"/>
<polygon id="CORNERS-l11-o1" class="sticker" style="fill: #0000ff" points="567.851 104.586 581.433 146.389 545.874 172.224 510.315 123.281"/>
<polygon id="CORNERS-l7-o1" class="sticker" style="fill: #0000ff" points="452.779 104.586 466.361 62.784 510.315 62.784 510.315 123.281"/>
<polygon id="CORNERS-l12-o2" class="sticker" style="fill: #0000ff" points="474.755 172.224 439.196 146.389 452.779 104.586 510.315 123.281"/>
</g><g><title>R</title>
<polygon id="CORNERS-l12-o1" class="sticker" style="fill: #ff0000" points="373.019 180.736 408.579 206.571 394.996 248.374 337.461 229.68"/>
<polygon id="CORNERS-l2-o1" class="sticker" style="fill: #ff0000" points="279.924 248.374 266.341 206.571 301.901 180.736 337.461 229.68"/>
<polygon id="CORNERS-l7-o2" class="sticker" style="fill: #ff0000" points="301.901 180.736 337.460 154.901 373.019 180.736 337.461 229.68"/>
<polygon id="CORNERS-l19-o2" class="sticker" style="fill: #ff0000" points="337.460 290.176 293.506 290.176 279.924 248.374 337.461 229.68"/>
<polygon id="CORNERS-l14-o0" class="sticker" style="fill: #ff0000" points="394.996 248.374 381.414 290.176 337.460 290.176 337.461 229.68"/>
</g><g><title>FR</title>
<polygon id="CORNERS-l16-o1" class="sticker" style="fill: #ffffd0" points="347.220 395.413 333.638 437.215 289.684 437.215 289.685 376.719"/>
<polygon id="CORNERS-l19-o0" class="sticker" style="fill: #ffffd0" points="254.125 327.775 289.684 301.940 325.244 327.775 289.685 376.719"/>
<polygon id="CORNERS-l14-o2" class="sticker" style="fill: #ffffd0" points="325.244 327.775 360.803 353.610 347.220 395.413 289.685 376.719"/>
<polygon id="CORNERS-l8-o1" class="sticker" style="fill: #ffffd0" points="232.148 395.413 218.566 353.610 254.125 327.775 289.685 376.719"/>
<polygon id="CORNERS-l17-o2" class="sticker" style="fill: #ffffd0" points="289.684 437.215 245.730 437.215 232.148 395.413 289.685 376.719"/>
</g><g><title>FL</title>
<polygon id="CORNERS-l17-o1" class="sticker" style="fill: #3399ff" points="192.615 395.413 179.032 437.215 135.078 437.215 135.079 376.719"/>
<polygon id="CORNERS-l3-o0" class="sticker" style="fill: #3399ff" points="99.519 327.775 135.078 301.940 170.638 327.775 135.079 376.719"/>
<polygon id="CORNERS-l8-o2" class="sticker" style="fill: #3399ff" points="170.638 327.775 206.197 353.610 192.615 395.413 135.079 376.719"/>
<polygon id="CORNERS-l4-o1" class="sticker" style="fill: #3399ff" points="77.542 395.413 63.960 353.610 99.519 327.775 135.079 376.719"/>
<polygon id="CORNERS-l9-o2" class="sticker" style="fill: #3399ff" points="135.078 437.215 91.125 437.215 77.542 395.413 135.079 376.719"/>
</g><g><title>DL</title>
<polygon id="CORNERS-l18-o2" class="sticker" style="fill: #ff6633" points="677.137 319.263 641.578 293.428 655.160 251.625 712.697 270.32"/>
<polygon id="CORNERS-l4-o2" class="sticker" style="fill: #ff6633" points="770.233 251.625 783.815 293.428 748.256 319.263 712.697 270.32"/>
<polygon id="CORNERS-l9-o1" class="sticker" style="fill: #ff6633" points="748.256 319.263 712.697 345.098 677.137 319.263 712.697 270.32"/>
<polygon id="CORNERS-l5-o0" class="sticker" style="fill: #ff6633" points="712.697 209.823 756.650 209.823 770.233 251.625 712.697 270.32"/>
<polygon id="CORNERS-l10-o1" class="sticker" style="fill: #ff6633" points="655.160 251.625 668.743 209.823 712.697 209.823 712.697 270.32"/>
</g><g><title>B</title>
<polygon id="CORNERS-l15-o2" class="sticker" style="fill: #99ff00" points="587.618 290.176 543.664 290.176 530.081 248.374 587.618 229.68"/>
<polygon id="CORNERS-l10-o2" class="sticker" style="fill: #99ff00" points="623.177 180.736 658.736 206.571 645.154 248.374 587.618 229.68"/>
<polygon id="CORNERS-l18-o1" class="sticker" style="fill: #99ff00" points="645.154 248.374 631.572 290.176 587.618 290.176 587.618 229.68"/>
<polygon id="CORNERS-l11-o0" class="sticker" style="fill: #99ff00" points="552.058 180.736 587.618 154.901 623.177 180.736 587.618 229.68"/>
<polygon id="CORNERS-l13-o1" class="sticker" style="fill: #99ff00" points="530.081 248.374 516.499 206.571 552.058 180.736 587.618 229.68"/>
</g><g><title>DR</title>
<polygon id="CORNERS-l16-o2" class="sticker" style="fill: #ff66cc" points="498.098 319.263 462.539 345.098 426.980 319.263 462.539 270.32"/>
<polygon id="CORNERS-l13-o2" class="sticker" style="fill: #ff66cc" points="462.539 209.823 506.493 209.823 520.075 251.625 462.539 270.32"/>
<polygon id="CORNERS-l15-o1" class="sticker" style="fill: #ff66cc" points="520.075 251.625 533.658 293.428 498.098 319.263 462.539 270.32"/>
<polygon id="CORNERS-l12-o0" class="sticker" style="fill: #ff66cc" points="405.003 251.625 418.585 209.823 462.539 209.823 462.539 270.32"/>
<polygon id="CORNERS-l14-o1" class="sticker" style="fill: #ff66cc" points="426.980 319.263 391.420 293.428 405.003 251.625 462.539 270.32"/>
</g><g><title>D</title>
<polygon id="CORNERS-l18-o0" class="sticker" style="fill: #999999" points="587.618 300.698 631.572 300.698 645.154 342.500 587.618 361.195"/>
<polygon id="CORNERS-l16-o0" class="sticker" style="fill: #999999" points="552.058 410.138 516.499 384.303 530.081 342.500 587.618 361.195"/>
<polygon id="CORNERS-l15-o0" class="sticker" style="fill: #999999" points="530.081 342.500 543.664 300.698 587.618 300.698 587.618 361.195"/>
<polygon id="CORNERS-l17-o0" class="sticker" style="fill: #999999" points="623.177 410.138 587.618 435.974 552.058 410.138 587.618 361.195"/>
<polygon id="CORNERS-l9-o0" class="sticker" style="fill: #999999" points="645.154 342.500 658.736 384.303 623.177 410.138 587.618 361.195"/>
</g></svg>
`, o, loopoverJSON, loopoverSVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="600px" height="600px" viewBox="-50 -50 600 600" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
  <title>3x3x3 LL</title>
  <defs>
    <g id="sticker">
        <rect x="0" y="0" width="100" height="100" stroke="black" stroke-width="0.5px" />
    </g>
  </defs>
  <g id="3x3x3-LL" stroke="none" stroke-width="4" style="none" stroke-linejoin="round">
    <use id="SQUARES-l0-o0" href="#sticker" transform="translate( 00, 00)" style="fill: #E23424"/>
    <use id="SQUARES-l1-o0" href="#sticker" transform="translate(100, 00)" style="fill: #AC2A3C"/>
    <use id="SQUARES-l2-o0" href="#sticker" transform="translate(200, 00)" style="fill: #762668"/>
    <use id="SQUARES-l3-o0" href="#sticker" transform="translate(300, 00)" style="fill: #412798"/>
    <use id="SQUARES-l4-o0" href="#sticker" transform="translate(400, 00)" style="fill: #152DC9"/>

    <use id="SQUARES-l5-o0" href="#sticker" transform="translate( 00,100)" style="fill: #E34F27"/>
    <use id="SQUARES-l6-o0" href="#sticker" transform="translate(100,100)" style="fill: #AD4D3E"/>
    <use id="SQUARES-l7-o0" href="#sticker" transform="translate(200,100)" style="fill: #794E6A"/>
    <use id="SQUARES-l8-o0" href="#sticker" transform="translate(300,100)" style="fill: #485399"/>
    <use id="SQUARES-l9-o0" href="#sticker" transform="translate(400,100)" style="fill: #2758CA"/>

    <use id="SQUARES-l10-o0" href="#sticker" transform="translate( 00,200)" style="fill: #E67A30"/>
    <use id="SQUARES-l11-o0" href="#sticker" transform="translate(100,200)" style="fill: #B17A44"/>
    <use id="SQUARES-l12-o0" href="#sticker" transform="translate(200,200)" style="fill: #7F7B6D"/>
    <use id="SQUARES-l13-o0" href="#sticker" transform="translate(300,200)" style="fill: #547F9B"/>
    <use id="SQUARES-l14-o0" href="#sticker" transform="translate(400,200)" style="fill: #3B83CB"/>

    <use id="SQUARES-l15-o0" href="#sticker" transform="translate( 00,300)" style="fill: #EAA93C"/>
    <use id="SQUARES-l16-o0" href="#sticker" transform="translate(100,300)" style="fill: #B8A94C"/>
    <use id="SQUARES-l17-o0" href="#sticker" transform="translate(200,300)" style="fill: #89AA72"/>
    <use id="SQUARES-l18-o0" href="#sticker" transform="translate(300,300)" style="fill: #63AB9E"/>
    <use id="SQUARES-l19-o0" href="#sticker" transform="translate(400,300)" style="fill: #50ADCD"/>

    <use id="SQUARES-l20-o0" href="#sticker" transform="translate( 00,400)" style="fill: #F1DA49"/>
    <use id="SQUARES-l21-o0" href="#sticker" transform="translate(100,400)" style="fill: #C1D957"/>
    <use id="SQUARES-l22-o0" href="#sticker" transform="translate(200,400)" style="fill: #95D878"/>
    <use id="SQUARES-l23-o0" href="#sticker" transform="translate(300,400)" style="fill: #74D7A2"/>
    <use id="SQUARES-l24-o0" href="#sticker" transform="translate(400,400)" style="fill: #64D8D0"/>
  </g>
</svg>`, rediCubeJSON, rediCubeSVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="546px" height="418px" viewBox="-20 -20 546 418" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
<title>redi-cube</title>
<g istroke="none" stroke-width="1" fill="none" fill-rule="evenodd">
  <g transform="translate(1.000000, 1.000000)" fill-rule="nonzero" stroke="#000000" stroke-width="1.6">
    <g id="CORNERS-l0-o0" transform="translate(208.000000, 80.000000)" style="fill: #FFFFFF;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l0-o1" transform="translate(256.000000, 128.000000)" style="fill: #FF0000;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l0-o2" transform="translate(208.000000, 128.000000)" style="fill: #32CD32;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l1-o0" transform="translate(208.000000, 0.000000)" style="fill: #FFFFFF;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l1-o1" transform="translate(384.000000, 128.000000)" style="fill: #2266FF;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l1-o2" transform="translate(336.000000, 128.000000)" style="fill: #FF0000;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l2-o0" transform="translate(128.000000, 0.000000)" style="fill: #FFFFFF;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l2-o1" transform="translate(0.000000, 128.000000)" style="fill: #FFA500;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l2-o2" transform="translate(464.000000, 128.000000)" style="fill: #2266FF;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l3-o0" transform="translate(128.000000, 80.000000)" style="fill: #FFFFFF;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l3-o1" transform="translate(128.000000, 128.000000)" style="fill: #32CD32;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l3-o2" transform="translate(80.000000, 128.000000)" style="fill: #FFA500;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l4-o0" transform="translate(208.000000, 256.000000)" style="fill: #FFFF00;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l4-o1" transform="translate(208.000000, 208.000000)" style="fill: #32CD32;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l4-o2" transform="translate(256.000000, 208.000000)" style="fill: #FF0000;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l5-o0" transform="translate(128.000000, 256.000000)" style="fill: #FFFF00;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l5-o1" transform="translate(80.000000, 208.000000)" style="fill: #FFA500;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l5-o2" transform="translate(128.000000, 208.000000)" style="fill: #32CD32;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l6-o0" transform="translate(128.000000, 336.000000)" style="fill: #FFFF00;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l6-o1" transform="translate(464.000000, 208.000000)" style="fill: #2266FF;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l6-o2" transform="translate(0.000000, 208.000000)" style="fill: #FFA500;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l7-o0" transform="translate(208.000000, 336.000000)" style="fill: #FFFF00;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l7-o1" transform="translate(336.000000, 208.000000)" style="fill: #FF0000;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="CORNERS-l7-o2" transform="translate(384.000000, 208.000000)" style="fill: #2266FF;">
      <rect id="Rectangle" x="0" y="0" width="40" height="40"></rect>
    </g>
    <g id="EDGES-l0-o0" transform="translate(168.000000, 60.000000)" style="fill: #FFFFFF;">
      <polygon id="Rectangle" points="0 20 20 -8.8817842e-16 40 20 40 60 0 60"></polygon>
    </g>
    <g id="EDGES-l0-o1" transform="translate(168.000000, 128.000000)" style="fill: #32CD32;">
      <polygon id="Rectangle" points="0 0 40 0 40 40 20 60 0 40"></polygon>
    </g>
    <g id="EDGES-l1-o0" transform="translate(188.000000, 40.000000)" style="fill: #FFFFFF;">
      <polygon id="Rectangle" points="20 0 60 0 60 40 20 40 0 20"></polygon>
    </g>
    <g id="EDGES-l1-o1" transform="translate(296.000000, 128.000000)" style="fill: #FF0000;">
      <polygon id="Rectangle" points="0 0 40 0 40 40 20 60 0 40"></polygon>
    </g>
    <g id="EDGES-l2-o0" transform="translate(168.000000, 0.000000)" style="fill: #FFFFFF;">
      <polygon id="Rectangle" points="0 0 40 0 40 40 20 60 0 40"></polygon>
    </g>
    <g id="EDGES-l2-o1" transform="translate(424.000000, 128.000000)" style="fill: #2266FF;">
      <polygon id="Rectangle" points="0 0 40 0 40 40 20 60 0 40"></polygon>
    </g>
    <g id="EDGES-l3-o0" transform="translate(128.000000, 40.000000)" style="fill: #FFFFFF;">
      <polygon id="Rectangle" points="0 0 40 0 60 20 40 40 0 40"></polygon>
    </g>
    <g id="EDGES-l3-o1" transform="translate(40.000000, 128.000000)" style="fill: #FFA500;">
      <polygon id="Rectangle" points="0 0 40 0 40 40 20 60 0 40"></polygon>
    </g>
    <g id="EDGES-l4-o0" transform="translate(168.000000, 256.000000)" style="fill: #FFFF00;">
      <polygon id="Rectangle" points="0 0 40 0 40 40 20 60 0 40"></polygon>
    </g>
    <g id="EDGES-l4-o1" transform="translate(168.000000, 188.000000)" style="fill: #32CD32;">
      <polygon id="Rectangle" points="0 20 20 0 40 20 40 60 0 60"></polygon>
    </g>
    <g id="EDGES-l5-o0" transform="translate(188.000000, 296.000000)" style="fill: #FFFF00;">
      <polygon id="Rectangle" points="20 0 60 0 60 40 20 40 0 20"></polygon>
    </g>
    <g id="EDGES-l5-o1" transform="translate(296.000000, 188.000000)" style="fill: #FF0000;">
      <polygon id="Rectangle" points="0 20 20 0 40 20 40 60 0 60"></polygon>
    </g>
    <g id="EDGES-l6-o0" transform="translate(168.000000, 316.000000)" style="fill: #FFFF00;">
      <polygon id="Rectangle" points="0 20 20 -5.32907052e-14 40 20 40 60 0 60"></polygon>
    </g>
    <g id="EDGES-l6-o1" transform="translate(424.000000, 188.000000)" style="fill: #2266FF;">
      <polygon id="Rectangle" points="0 20 20 -1.77635684e-15 40 20 40 60 0 60"></polygon>
    </g>
    <g id="EDGES-l7-o0" transform="translate(128.000000, 296.000000)" style="fill: #FFFF00;">
      <polygon id="Rectangle" points="0 0 40 0 60 20 40 40 0 40"></polygon>
    </g>
    <g id="EDGES-l7-o1" transform="translate(40.000000, 188.000000)" style="fill: #FFA500;">
      <polygon id="Rectangle" points="0 20 20 0 40 20 40 60 0 60"></polygon>
    </g>
    <g id="EDGES-l8-o0" transform="translate(188.000000, 168.000000)" style="fill: #32CD32;">
      <polygon id="Rectangle" points="20 0 60 0 60 40 20 40 2.66453526e-14 20"></polygon>
    </g>
    <g id="EDGES-l8-o1" transform="translate(256.000000, 168.000000)" style="fill: #FF0000;">
      <polygon id="Rectangle" points="0 0 40 0 60 20 40 40 0 40"></polygon>
    </g>
    <g id="EDGES-l9-o0" transform="translate(128.000000, 168.000000)" style="fill: #32CD32;">
      <polygon id="Rectangle" points="0 0 40 0 60 20 40 40 0 40"></polygon>
    </g>
    <g id="EDGES-l9-o1" transform="translate(60.000000, 168.000000)" style="fill: #FFA500;">
      <polygon id="Rectangle" points="20 0 60 0 60 40 20 40 0 20"></polygon>
    </g>
    <g id="EDGES-l10-o0" transform="translate(384.000000, 168.000000)" style="fill: #2266FF;">
      <polygon id="Rectangle" points="0 0 40 0 60 20 40 40 0 40"></polygon>
    </g>
    <g id="EDGES-l10-o1" transform="translate(316.000000, 168.000000)" style="fill: #FF0000;">
      <polygon id="Rectangle" points="20 0 60 0 60 40 20 40 5.32907052e-14 20"></polygon>
    </g>
    <g id="EDGES-l11-o0" transform="translate(444.000000, 168.000000)" style="fill: #2266FF;">
      <polygon id="Rectangle" points="20 0 60 0 60 40 20 40 -3.55271368e-15 20"></polygon>
    </g>
    <g id="EDGES-l11-o1" transform="translate(0.000000, 168.000000)" style="fill: #FFA500;">
      <polygon id="Rectangle" points="0 0 40 0 60 20 40 40 0 40"></polygon>
    </g>
  </g>
</g>
</svg>
`;
var init_puzzles_dynamic_unofficial_P3TW433I = __esm(() => {
  o = [
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0
  ];
  loopoverJSON = {
    name: "2x2x2",
    orbits: [{ orbitName: "SQUARES", numPieces: 25, numOrientations: 3 }],
    defaultPattern: {
      SQUARES: {
        pieces: [
          0,
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14,
          15,
          16,
          17,
          18,
          19,
          20,
          21,
          22,
          23,
          24
        ],
        orientation: o
      }
    },
    moves: {
      U: {
        SQUARES: {
          permutation: [
            1,
            2,
            3,
            4,
            0,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            12,
            13,
            14,
            15,
            16,
            17,
            18,
            19,
            20,
            21,
            22,
            23,
            24
          ],
          orientationDelta: o
        }
      },
      "2U": {
        SQUARES: {
          permutation: [
            0,
            1,
            2,
            3,
            4,
            6,
            7,
            8,
            9,
            5,
            10,
            11,
            12,
            13,
            14,
            15,
            16,
            17,
            18,
            19,
            20,
            21,
            22,
            23,
            24
          ],
          orientationDelta: o
        }
      },
      "3U": {
        SQUARES: {
          permutation: [
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8,
            9,
            11,
            12,
            13,
            14,
            10,
            15,
            16,
            17,
            18,
            19,
            20,
            21,
            22,
            23,
            24
          ],
          orientationDelta: o
        }
      },
      "4U": {
        SQUARES: {
          permutation: [
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            12,
            13,
            14,
            16,
            17,
            18,
            19,
            15,
            20,
            21,
            22,
            23,
            24
          ],
          orientationDelta: o
        }
      },
      "5U": {
        SQUARES: {
          permutation: [
            0,
            1,
            2,
            3,
            4,
            5,
            6,
            7,
            8,
            9,
            10,
            11,
            12,
            13,
            14,
            15,
            16,
            17,
            18,
            19,
            21,
            22,
            23,
            24,
            20
          ],
          orientationDelta: o
        }
      },
      R: {
        SQUARES: {
          permutation: [
            0,
            1,
            2,
            3,
            9,
            5,
            6,
            7,
            8,
            14,
            10,
            11,
            12,
            13,
            19,
            15,
            16,
            17,
            18,
            24,
            20,
            21,
            22,
            23,
            4
          ],
          orientationDelta: o
        }
      },
      "2R": {
        SQUARES: {
          permutation: [
            0,
            1,
            2,
            8,
            4,
            5,
            6,
            7,
            13,
            9,
            10,
            11,
            12,
            18,
            14,
            15,
            16,
            17,
            23,
            19,
            20,
            21,
            22,
            3,
            24
          ],
          orientationDelta: o
        }
      },
      "3R": {
        SQUARES: {
          permutation: [
            0,
            1,
            7,
            3,
            4,
            5,
            6,
            12,
            8,
            9,
            10,
            11,
            17,
            13,
            14,
            15,
            16,
            22,
            18,
            19,
            20,
            21,
            2,
            23,
            24
          ],
          orientationDelta: o
        }
      },
      "4R": {
        SQUARES: {
          permutation: [
            0,
            6,
            2,
            3,
            4,
            5,
            11,
            7,
            8,
            9,
            10,
            16,
            12,
            13,
            14,
            15,
            21,
            17,
            18,
            19,
            20,
            1,
            22,
            23,
            24
          ],
          orientationDelta: o
        }
      },
      "5R": {
        SQUARES: {
          permutation: [
            5,
            1,
            2,
            3,
            4,
            10,
            6,
            7,
            8,
            9,
            15,
            11,
            12,
            13,
            14,
            20,
            16,
            17,
            18,
            19,
            0,
            21,
            22,
            23,
            24
          ],
          orientationDelta: o
        }
      }
    },
    derivedMoves: {
      L: "5R'",
      "2L": "4R'",
      "3L": "3R'",
      "4L": "2R'",
      "5L": "R'",
      D: "5U'",
      "2D": "4U'",
      "3D": "3U'",
      "4D": "2U'",
      "5D": "U'",
      E: "3D",
      M: "3L"
    }
  };
  rediCubeJSON = {
    name: "redi_cube",
    orbits: [
      { orbitName: "EDGES", numPieces: 12, numOrientations: 2 },
      { orbitName: "CORNERS", numPieces: 8, numOrientations: 3 }
    ],
    defaultPattern: {
      EDGES: {
        pieces: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
        orientation: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      },
      CORNERS: {
        pieces: [0, 1, 2, 3, 4, 5, 6, 7],
        orientation: [0, 0, 0, 0, 0, 0, 0, 0]
      }
    },
    moves: {
      F: {
        EDGES: {
          permutation: [8, 0, 2, 3, 4, 5, 6, 7, 1, 9, 10, 11],
          orientationDelta: [0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]
        },
        CORNERS: {
          permutation: [0, 1, 2, 3, 4, 5, 6, 7],
          orientationDelta: [1, 0, 0, 0, 0, 0, 0, 0]
        }
      },
      x: {
        EDGES: {
          permutation: [4, 8, 0, 9, 6, 10, 2, 11, 5, 7, 1, 3],
          orientationDelta: [1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0]
        },
        CORNERS: {
          permutation: [4, 0, 3, 5, 7, 6, 2, 1],
          orientationDelta: [2, 1, 2, 1, 1, 2, 1, 2]
        }
      },
      y: {
        EDGES: {
          permutation: [1, 2, 3, 0, 5, 6, 7, 4, 10, 8, 11, 9],
          orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1]
        },
        CORNERS: {
          permutation: [1, 2, 3, 0, 7, 4, 5, 6],
          orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0]
        }
      }
    },
    derivedMoves: {
      z: "[x: y]",
      UR: "[y: F]",
      U: "[y2: F]",
      UL: "[y': F]",
      D: "[x: F]",
      L: "[z2: F]",
      R: "[x2: F]",
      B: "[y2 x: F]"
    }
  };
});

// node_modules/cubing/dist/lib/cubing/chunks/puzzles-dynamic-megaminx-2LVHIDL4.js
var exports_puzzles_dynamic_megaminx_2LVHIDL4 = {};
__export(exports_puzzles_dynamic_megaminx_2LVHIDL4, {
  megaminxLLSVG: () => megaminxLLSVG
});
var megaminxLLSVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="360px" height="343px" viewBox="0 0 360 343" version="1.1">
  <title>Megaminx LL</title>
  <defs>
    <g id="bogus">
        <rect x="-10" y="-10" width="1" height="1" stroke="black" stroke-width="0.04px" />
    </g>
  </defs>
  <g fill="none" fill-rule="nonzero" stroke="#000">
    <g style="stroke: black; stroke-width: 6; stroke-linecap: butt; stroke-linejoin: round;">
      <path id="CENTERS-l0-o0" style="fill: white;" d="M 179.5 143.480469 L 137.082031 174.296875 L 153.285156 224.164062 L 205.714844 224.164062 L 221.917969 174.296875 Z M 179.5 143.480469 "/>  />

      <path id="CORNERS-l6-o0" style="fill: white;" d="M 140.175781 92.605469 L 179.5 143.480469 L 218.824219 92.605469 L 179.5 64.035156 Z M 140.175781 92.605469 "/>  />
      <path id="CORNERS-l6-o1" style="fill: yellow;" d="M 125.15625 46.378906 L 140.175781 92.605469 L 179.5 64.035156 L 179.5 6.894531 Z M 125.15625 46.378906 "/> />
      <path id="CORNERS-l6-o2" style="fill: rgb(34, 102, 255);" d="M 179.5 64.035156 L 218.824219 92.605469 L 233.84375 46.378906 L 179.5 6.894531 Z M 179.5 64.035156 "/>  />

      <path id="EDGES-l26-o0" style="fill: white;" d="M 100.851562 121.175781 L 137.082031 174.296875 L 179.5 143.480469 L 140.175781 92.605469 Z M 100.851562 121.175781 "/> />
      <path id="EDGES-l26-o1" style="fill: yellow;" d="M 61.527344 92.605469 L 100.851562 121.175781 L 140.175781 92.605469 L 125.15625 46.378906 Z M 61.527344 92.605469 "/> />

      <path id="CORNERS-l1-o0" style="fill: white;" d="M 76.546875 195.976562 L 137.082031 174.296875 L 100.851562 121.175781 L 61.527344 149.75 Z M 76.546875 195.976562 "/> />
      <path id="CORNERS-l1-o1" style="fill: purple;" d="M 27.9375 195.976562 L 76.546875 195.976562 L 61.527344 149.75 L 7.179688 132.089844 Z M 27.9375 195.976562 "/>  />
      <path id="CORNERS-l1-o2" style="fill: yellow;" d="M 61.527344 149.75 L 100.851562 121.175781 L 61.527344 92.605469 L 7.179688 132.089844 Z M 61.527344 149.75 "/> />

      <path id="EDGES-l1-o0" style="fill: white;" d="M 91.566406 242.207031 L 153.285156 224.164062 L 137.082031 174.296875 L 76.546875 195.976562 Z M 91.566406 242.207031 "/> />
      <path id="EDGES-l1-o1" style="fill: purple;" d="M 52.242188 270.777344 L 91.566406 242.207031 L 76.546875 195.976562 L 27.9375 195.976562 Z M 52.242188 270.777344 "/> />

      <path id="CORNERS-l0-o0" style="fill: white;" d="M 155.195312 288.4375 L 153.285156 224.164062 L 91.566406 242.207031 L 106.585938 288.4375 Z M 155.195312 288.4375 "/> />
      <path id="CORNERS-l0-o1" style="fill: limegreen;" d="M 140.175781 334.664062 L 155.195312 288.4375 L 106.585938 288.4375 L 73 334.664062 Z M 140.175781 334.664062 "/>  />
      <path id="CORNERS-l0-o2" style="fill: purple;" d="M 106.585938 288.4375 L 91.566406 242.207031 L 52.242188 270.777344 L 73 334.664062 Z M 106.585938 288.4375 "/>  />

      <path id="EDGES-l0-o0" style="fill: white;" d="M 203.804688 288.4375 L 205.714844 224.164062 L 153.285156 224.164062 L 155.195312 288.4375 Z M 203.804688 288.4375 "/>  />
      <path id="EDGES-l0-o1" style="fill: limegreen;" d="M 218.824219 334.664062 L 203.804688 288.4375 L 155.195312 288.4375 L 140.175781 334.664062 Z M 218.824219 334.664062 "/>  />

      <path id="CORNERS-l2-o0" style="fill: white;" d="M 267.433594 242.207031 L 205.714844 224.164062 L 203.804688 288.4375 L 252.414062 288.4375 Z M 267.433594 242.207031 "/>  />
      <path id="CORNERS-l2-o1" style="fill: red;" d="M 306.757812 270.777344 L 267.433594 242.207031 L 252.414062 288.4375 L 286 334.664062 Z M 306.757812 270.777344 "/> />
      <path id="CORNERS-l2-o2" style="fill: limegreen;" d="M 252.414062 288.4375 L 203.804688 288.4375 L 218.824219 334.664062 L 286 334.664062 Z M 252.414062 288.4375 "/> />

      <path id="EDGES-l7-o0" style="fill: white;" d="M 282.453125 195.976562 L 221.917969 174.296875 L 205.714844 224.164062 L 267.433594 242.207031 Z M 282.453125 195.976562 "/>  />
      <path id="EDGES-l7-o1" style="fill: red;" d="M 331.0625 195.976562 L 282.453125 195.976562 L 267.433594 242.207031 L 306.757812 270.777344 Z M 331.0625 195.976562 "/>  />

      <path id="CORNERS-l7-o0" style="fill: white;" d="M 258.148438 121.175781 L 221.917969 174.296875 L 282.453125 195.976562 L 297.472656 149.75 Z M 258.148438 121.175781 "/>  />
      <path id="CORNERS-l7-o1" style="fill: rgb(34, 102, 255);" d="M 297.472656 92.605469 L 258.148438 121.175781 L 297.472656 149.75 L 351.820312 132.089844 Z M 297.472656 92.605469 "/>  />
      <path id="CORNERS-l7-o2" style="fill: red;" d="M 297.472656 149.75 L 282.453125 195.976562 L 331.0625 195.976562 L 351.820312 132.089844 Z M 297.472656 149.75 "/>  />

      <path id="EDGES-l6-o0" style="fill: white;" d="M 218.824219 92.605469 L 179.5 143.480469 L 221.917969 174.296875 L 258.148438 121.175781 Z M 218.824219 92.605469 "/> />
      <path id="EDGES-l6-o1" style="fill: rgb(34, 102, 255);" d="M 233.84375 46.378906 L 218.824219 92.605469 L 258.148438 121.175781 L 297.472656 92.605469 Z M 233.84375 46.378906 "/>  />
    </g>
    <g opacity="0">
      <g><title>U</title>
      <polygon id="CENTERS-l0-o1" href="#bogus" style="fill: white"/>
      <polygon id="CENTERS-l0-o2" href="#bogus" style="fill: white"/>
      <polygon id="CENTERS-l0-o3" href="#bogus" style="fill: white"/>
      <polygon id="CENTERS-l0-o4" href="#bogus" style="fill: white"/>
      </g><g><title>F</title>
      <polygon id="EDGES-l8-o0" href="#bogus" style="fill: limegreen"/>
      <polygon id="EDGES-l2-o0" href="#bogus" style="fill: limegreen"/>
      <polygon id="CENTERS-l2-o0" href="#bogus" style="fill: limegreen"/>
      <polygon id="CENTERS-l2-o1" href="#bogus" style="fill: limegreen"/>
      <polygon id="CENTERS-l2-o2" href="#bogus" style="fill: limegreen"/>
      <polygon id="CENTERS-l2-o3" href="#bogus" style="fill: limegreen"/>
      <polygon id="CENTERS-l2-o4" href="#bogus" style="fill: limegreen"/>
      <polygon id="EDGES-l27-o1" href="#bogus" style="fill: limegreen"/>
      <polygon id="CORNERS-l19-o1" href="#bogus" style="fill: limegreen"/>
      <polygon id="CORNERS-l8-o0" href="#bogus" style="fill: limegreen"/>
      <polygon id="EDGES-l3-o0" href="#bogus" style="fill: limegreen"/>
      <polygon id="CORNERS-l3-o2" href="#bogus" style="fill: limegreen"/>
      </g><g><title>L</title>
      <polygon id="EDGES-l5-o1" href="#bogus" style="fill: #660099"/>
      <polygon id="EDGES-l8-o1" href="#bogus" style="fill: #660099"/>
      <polygon id="CENTERS-l3-o0" href="#bogus" style="fill: #660099"/>
      <polygon id="CENTERS-l3-o1" href="#bogus" style="fill: #660099"/>
      <polygon id="CENTERS-l3-o2" href="#bogus" style="fill: #660099"/>
      <polygon id="CENTERS-l3-o3" href="#bogus" style="fill: #660099"/>
      <polygon id="CENTERS-l3-o4" href="#bogus" style="fill: #660099"/>
      <polygon id="EDGES-l4-o1" href="#bogus" style="fill: #660099"/>
      <polygon id="CORNERS-l3-o1" href="#bogus" style="fill: #660099"/>
      <polygon id="CORNERS-l4-o0" href="#bogus" style="fill: #660099"/>
      <polygon id="EDGES-l10-o1" href="#bogus" style="fill: #660099"/>
      <polygon id="CORNERS-l5-o2" href="#bogus" style="fill: #660099"/>
      </g><g><title>BL</title>
      <polygon id="EDGES-l14-o1" href="#bogus" style="fill: yellow"/>
      <polygon id="EDGES-l5-o0" href="#bogus" style="fill: yellow"/>
      <polygon id="CENTERS-l4-o0" href="#bogus" style="fill: yellow"/>
      <polygon id="CENTERS-l4-o1" href="#bogus" style="fill: yellow"/>
      <polygon id="CENTERS-l4-o2" href="#bogus" style="fill: yellow"/>
      <polygon id="CENTERS-l4-o3" href="#bogus" style="fill: yellow"/>
      <polygon id="CENTERS-l4-o4" href="#bogus" style="fill: yellow"/>
      <polygon id="EDGES-l12-o1" href="#bogus" style="fill: yellow"/>
      <polygon id="CORNERS-l5-o1" href="#bogus" style="fill: yellow"/>
      <polygon id="CORNERS-l10-o0" href="#bogus" style="fill: yellow"/>
      <polygon id="EDGES-l16-o0" href="#bogus" style="fill: yellow"/>
      <polygon id="CORNERS-l11-o2" href="#bogus" style="fill: yellow"/>
      </g><g><title>BR</title>
      <polygon id="EDGES-l21-o0" href="#bogus" style="fill: rgb(34, 102, 255)"/>
      <polygon id="EDGES-l14-o0" href="#bogus" style="fill: rgb(34, 102, 255)"/>
      <polygon id="CENTERS-l5-o0" href="#bogus" style="fill: rgb(34, 102, 255)"/>
      <polygon id="CENTERS-l5-o1" href="#bogus" style="fill: rgb(34, 102, 255)"/>
      <polygon id="CENTERS-l5-o2" href="#bogus" style="fill: rgb(34, 102, 255)"/>
      <polygon id="CENTERS-l5-o3" href="#bogus" style="fill: rgb(34, 102, 255)"/>
      <polygon id="CENTERS-l5-o4" href="#bogus" style="fill: rgb(34, 102, 255)"/>
      <polygon id="EDGES-l18-o1" href="#bogus" style="fill: rgb(34, 102, 255)"/>
      <polygon id="CORNERS-l11-o1" href="#bogus" style="fill: rgb(34, 102, 255)"/>
      <polygon id="CORNERS-l13-o0" href="#bogus" style="fill: rgb(34, 102, 255)"/>
      <polygon id="EDGES-l28-o1" href="#bogus" style="fill: rgb(34, 102, 255)"/>
      <polygon id="CORNERS-l12-o2" href="#bogus" style="fill: rgb(34, 102, 255)"/>
      </g><g><title>R</title>
      <polygon id="CORNERS-l19-o2" href="#bogus" style="fill: red"/>
      <polygon id="EDGES-l19-o1" href="#bogus" style="fill: red"/>
      <polygon id="CENTERS-l1-o0" href="#bogus" style="fill: red"/>
      <polygon id="CENTERS-l1-o1" href="#bogus" style="fill: red"/>
      <polygon id="CENTERS-l1-o2" href="#bogus" style="fill: red"/>
      <polygon id="CENTERS-l1-o3" href="#bogus" style="fill: red"/>
      <polygon id="CENTERS-l1-o4" href="#bogus" style="fill: red"/>
      <polygon id="EDGES-l2-o1" href="#bogus" style="fill: red"/>
      <polygon id="EDGES-l21-o1" href="#bogus" style="fill: red"/>
      <polygon id="CORNERS-l12-o1" href="#bogus" style="fill: red"/>
      <polygon id="EDGES-l15-o1" href="#bogus" style="fill: red"/>
      <polygon id="CORNERS-l14-o0" href="#bogus" style="fill: red"/>
      </g><g><title>C</title>
      <polygon id="CORNERS-l8-o1" href="#bogus" style="fill: #ffffd0"/>
      <polygon id="EDGES-l9-o1" href="#bogus" style="fill: #ffffd0"/>
      <polygon id="CORNERS-l19-o0" href="#bogus" style="fill: #ffffd0"/>
      <polygon id="EDGES-l19-o0" href="#bogus" style="fill: #ffffd0"/>
      <polygon id="CENTERS-l6-o0" href="#bogus" style="fill: #ffffd0"/>
      <polygon id="CENTERS-l6-o1" href="#bogus" style="fill: #ffffd0"/>
      <polygon id="CENTERS-l6-o2" href="#bogus" style="fill: #ffffd0"/>
      <polygon id="CENTERS-l6-o3" href="#bogus" style="fill: #ffffd0"/>
      <polygon id="CENTERS-l6-o4" href="#bogus" style="fill: #ffffd0"/>
      <polygon id="EDGES-l27-o0" href="#bogus" style="fill: #ffffd0"/>
      <polygon id="EDGES-l29-o1" href="#bogus" style="fill: #ffffd0"/>
      <polygon id="CORNERS-l14-o2" href="#bogus" style="fill: #ffffd0"/>
      <polygon id="CORNERS-l16-o1" href="#bogus" style="fill: #ffffd0"/>
      <polygon id="EDGES-l22-o0" href="#bogus" style="fill: #ffffd0"/>
      <polygon id="CORNERS-l17-o2" href="#bogus" style="fill: #ffffd0"/>
      </g><g><title>A</title>
      <polygon id="CORNERS-l4-o1" href="#bogus" style="fill: #3399ff"/>
      <polygon id="EDGES-l13-o1" href="#bogus" style="fill: #3399ff"/>
      <polygon id="CORNERS-l3-o0" href="#bogus" style="fill: #3399ff"/>
      <polygon id="EDGES-l3-o1" href="#bogus" style="fill: #3399ff"/>
      <polygon id="CENTERS-l7-o0" href="#bogus" style="fill: #3399ff"/>
      <polygon id="CENTERS-l7-o1" href="#bogus" style="fill: #3399ff"/>
      <polygon id="CENTERS-l7-o2" href="#bogus" style="fill: #3399ff"/>
      <polygon id="CENTERS-l7-o3" href="#bogus" style="fill: #3399ff"/>
      <polygon id="CENTERS-l7-o4" href="#bogus" style="fill: #3399ff"/>
      <polygon id="EDGES-l4-o0" href="#bogus" style="fill: #3399ff"/>
      <polygon id="EDGES-l9-o0" href="#bogus" style="fill: #3399ff"/>
      <polygon id="CORNERS-l8-o2" href="#bogus" style="fill: #3399ff"/>
      <polygon id="CORNERS-l17-o1" href="#bogus" style="fill: #3399ff"/>
      <polygon id="EDGES-l11-o0" href="#bogus" style="fill: #3399ff"/>
      <polygon id="CORNERS-l9-o2" href="#bogus" style="fill: #3399ff"/>
      </g><g><title>I</title>
      <polygon id="CORNERS-l5-o0" href="#bogus" style="fill: #ff6633"/>
      <polygon id="EDGES-l12-o0" href="#bogus" style="fill: #ff6633"/>
      <polygon id="CORNERS-l4-o2" href="#bogus" style="fill: #ff6633"/>
      <polygon id="EDGES-l13-o0" href="#bogus" style="fill: #ff6633"/>
      <polygon id="CENTERS-l8-o0" href="#bogus" style="fill: #ff6633"/>
      <polygon id="CENTERS-l8-o1" href="#bogus" style="fill: #ff6633"/>
      <polygon id="CENTERS-l8-o2" href="#bogus" style="fill: #ff6633"/>
      <polygon id="CENTERS-l8-o3" href="#bogus" style="fill: #ff6633"/>
      <polygon id="CENTERS-l8-o4" href="#bogus" style="fill: #ff6633"/>
      <polygon id="EDGES-l10-o0" href="#bogus" style="fill: #ff6633"/>
      <polygon id="EDGES-l23-o0" href="#bogus" style="fill: #ff6633"/>
      <polygon id="CORNERS-l9-o1" href="#bogus" style="fill: #ff6633"/>
      <polygon id="CORNERS-l18-o2" href="#bogus" style="fill: #ff6633"/>
      <polygon id="EDGES-l17-o0" href="#bogus" style="fill: #ff6633"/>
      <polygon id="CORNERS-l10-o1" href="#bogus" style="fill: #ff6633"/>
      </g><g><title>BF</title>
      <polygon id="CORNERS-l11-o0" href="#bogus" style="fill: #99ff00"/>
      <polygon id="EDGES-l18-o0" href="#bogus" style="fill: #99ff00"/>
      <polygon id="CORNERS-l10-o2" href="#bogus" style="fill: #99ff00"/>
      <polygon id="EDGES-l17-o1" href="#bogus" style="fill: #99ff00"/>
      <polygon id="CENTERS-l10-o0" href="#bogus" style="fill: #99ff00"/>
      <polygon id="CENTERS-l10-o1" href="#bogus" style="fill: #99ff00"/>
      <polygon id="CENTERS-l10-o2" href="#bogus" style="fill: #99ff00"/>
      <polygon id="CENTERS-l10-o3" href="#bogus" style="fill: #99ff00"/>
      <polygon id="CENTERS-l10-o4" href="#bogus" style="fill: #99ff00"/>
      <polygon id="EDGES-l16-o1" href="#bogus" style="fill: #99ff00"/>
      <polygon id="EDGES-l20-o0" href="#bogus" style="fill: #99ff00"/>
      <polygon id="CORNERS-l18-o1" href="#bogus" style="fill: #99ff00"/>
      <polygon id="CORNERS-l15-o2" href="#bogus" style="fill: #99ff00"/>
      <polygon id="EDGES-l24-o1" href="#bogus" style="fill: #99ff00"/>
      <polygon id="CORNERS-l13-o1" href="#bogus" style="fill: #99ff00"/>
      </g><g><title>E</title>
      <polygon id="CORNERS-l12-o0" href="#bogus" style="fill: #ff66cc"/>
      <polygon id="EDGES-l15-o0" href="#bogus" style="fill: #ff66cc"/>
      <polygon id="CORNERS-l13-o2" href="#bogus" style="fill: #ff66cc"/>
      <polygon id="EDGES-l24-o0" href="#bogus" style="fill: #ff66cc"/>
      <polygon id="CENTERS-l9-o0" href="#bogus" style="fill: #ff66cc"/>
      <polygon id="CENTERS-l9-o1" href="#bogus" style="fill: #ff66cc"/>
      <polygon id="CENTERS-l9-o2" href="#bogus" style="fill: #ff66cc"/>
      <polygon id="CENTERS-l9-o3" href="#bogus" style="fill: #ff66cc"/>
      <polygon id="CENTERS-l9-o4" href="#bogus" style="fill: #ff66cc"/>
      <polygon id="EDGES-l28-o0" href="#bogus" style="fill: #ff66cc"/>
      <polygon id="EDGES-l25-o0" href="#bogus" style="fill: #ff66cc"/>
      <polygon id="CORNERS-l15-o1" href="#bogus" style="fill: #ff66cc"/>
      <polygon id="CORNERS-l16-o2" href="#bogus" style="fill: #ff66cc"/>
      <polygon id="EDGES-l29-o0" href="#bogus" style="fill: #ff66cc"/>
      <polygon id="CORNERS-l14-o1" href="#bogus" style="fill: #ff66cc"/>
      </g><g><title>D</title>
      <polygon id="CORNERS-l17-o0" href="#bogus" style="fill: #999999"/>
      <polygon id="EDGES-l11-o1" href="#bogus" style="fill: #999999"/>
      <polygon id="CORNERS-l16-o0" href="#bogus" style="fill: #999999"/>
      <polygon id="EDGES-l25-o1" href="#bogus" style="fill: #999999"/>
      <polygon id="CENTERS-l11-o0" href="#bogus" style="fill: #999999"/>
      <polygon id="CENTERS-l11-o1" href="#bogus" style="fill: #999999"/>
      <polygon id="CENTERS-l11-o2" href="#bogus" style="fill: #999999"/>
      <polygon id="CENTERS-l11-o3" href="#bogus" style="fill: #999999"/>
      <polygon id="CENTERS-l11-o4" href="#bogus" style="fill: #999999"/>
      <polygon id="EDGES-l22-o1" href="#bogus" style="fill: #999999"/>
      <polygon id="EDGES-l20-o1" href="#bogus" style="fill: #999999"/>
      <polygon id="CORNERS-l15-o0" href="#bogus" style="fill: #999999"/>
      <polygon id="CORNERS-l18-o0" href="#bogus" style="fill: #999999"/>
      <polygon id="EDGES-l23-o1" href="#bogus" style="fill: #999999"/>
      <polygon id="CORNERS-l9-o0" href="#bogus" style="fill: #999999"/>
      </g>
    </g>
  </g>
</svg>
`;
var init_puzzles_dynamic_megaminx_2LVHIDL4 = () => {};

// node_modules/aes-js/index.js
var require_aes_js = __commonJS((exports, module) => {
  /*! MIT License. Copyright 2015-2018 Richard Moore <me@ricmoo.com>. See LICENSE.txt. */
  (function(root) {
    function checkInt(value) {
      return parseInt(value) === value;
    }
    function checkInts(arrayish) {
      if (!checkInt(arrayish.length)) {
        return false;
      }
      for (var i = 0;i < arrayish.length; i++) {
        if (!checkInt(arrayish[i]) || arrayish[i] < 0 || arrayish[i] > 255) {
          return false;
        }
      }
      return true;
    }
    function coerceArray(arg, copy) {
      if (arg.buffer && arg.name === "Uint8Array") {
        if (copy) {
          if (arg.slice) {
            arg = arg.slice();
          } else {
            arg = Array.prototype.slice.call(arg);
          }
        }
        return arg;
      }
      if (Array.isArray(arg)) {
        if (!checkInts(arg)) {
          throw new Error("Array contains invalid value: " + arg);
        }
        return new Uint8Array(arg);
      }
      if (checkInt(arg.length) && checkInts(arg)) {
        return new Uint8Array(arg);
      }
      throw new Error("unsupported array-like object");
    }
    function createArray(length) {
      return new Uint8Array(length);
    }
    function copyArray(sourceArray, targetArray, targetStart, sourceStart, sourceEnd) {
      if (sourceStart != null || sourceEnd != null) {
        if (sourceArray.slice) {
          sourceArray = sourceArray.slice(sourceStart, sourceEnd);
        } else {
          sourceArray = Array.prototype.slice.call(sourceArray, sourceStart, sourceEnd);
        }
      }
      targetArray.set(sourceArray, targetStart);
    }
    var convertUtf8 = function() {
      function toBytes(text) {
        var result = [], i = 0;
        text = encodeURI(text);
        while (i < text.length) {
          var c = text.charCodeAt(i++);
          if (c === 37) {
            result.push(parseInt(text.substr(i, 2), 16));
            i += 2;
          } else {
            result.push(c);
          }
        }
        return coerceArray(result);
      }
      function fromBytes(bytes) {
        var result = [], i = 0;
        while (i < bytes.length) {
          var c = bytes[i];
          if (c < 128) {
            result.push(String.fromCharCode(c));
            i++;
          } else if (c > 191 && c < 224) {
            result.push(String.fromCharCode((c & 31) << 6 | bytes[i + 1] & 63));
            i += 2;
          } else {
            result.push(String.fromCharCode((c & 15) << 12 | (bytes[i + 1] & 63) << 6 | bytes[i + 2] & 63));
            i += 3;
          }
        }
        return result.join("");
      }
      return {
        toBytes,
        fromBytes
      };
    }();
    var convertHex = function() {
      function toBytes(text) {
        var result = [];
        for (var i = 0;i < text.length; i += 2) {
          result.push(parseInt(text.substr(i, 2), 16));
        }
        return result;
      }
      var Hex = "0123456789abcdef";
      function fromBytes(bytes) {
        var result = [];
        for (var i = 0;i < bytes.length; i++) {
          var v = bytes[i];
          result.push(Hex[(v & 240) >> 4] + Hex[v & 15]);
        }
        return result.join("");
      }
      return {
        toBytes,
        fromBytes
      };
    }();
    var numberOfRounds = { 16: 10, 24: 12, 32: 14 };
    var rcon = [1, 2, 4, 8, 16, 32, 64, 128, 27, 54, 108, 216, 171, 77, 154, 47, 94, 188, 99, 198, 151, 53, 106, 212, 179, 125, 250, 239, 197, 145];
    var S = [99, 124, 119, 123, 242, 107, 111, 197, 48, 1, 103, 43, 254, 215, 171, 118, 202, 130, 201, 125, 250, 89, 71, 240, 173, 212, 162, 175, 156, 164, 114, 192, 183, 253, 147, 38, 54, 63, 247, 204, 52, 165, 229, 241, 113, 216, 49, 21, 4, 199, 35, 195, 24, 150, 5, 154, 7, 18, 128, 226, 235, 39, 178, 117, 9, 131, 44, 26, 27, 110, 90, 160, 82, 59, 214, 179, 41, 227, 47, 132, 83, 209, 0, 237, 32, 252, 177, 91, 106, 203, 190, 57, 74, 76, 88, 207, 208, 239, 170, 251, 67, 77, 51, 133, 69, 249, 2, 127, 80, 60, 159, 168, 81, 163, 64, 143, 146, 157, 56, 245, 188, 182, 218, 33, 16, 255, 243, 210, 205, 12, 19, 236, 95, 151, 68, 23, 196, 167, 126, 61, 100, 93, 25, 115, 96, 129, 79, 220, 34, 42, 144, 136, 70, 238, 184, 20, 222, 94, 11, 219, 224, 50, 58, 10, 73, 6, 36, 92, 194, 211, 172, 98, 145, 149, 228, 121, 231, 200, 55, 109, 141, 213, 78, 169, 108, 86, 244, 234, 101, 122, 174, 8, 186, 120, 37, 46, 28, 166, 180, 198, 232, 221, 116, 31, 75, 189, 139, 138, 112, 62, 181, 102, 72, 3, 246, 14, 97, 53, 87, 185, 134, 193, 29, 158, 225, 248, 152, 17, 105, 217, 142, 148, 155, 30, 135, 233, 206, 85, 40, 223, 140, 161, 137, 13, 191, 230, 66, 104, 65, 153, 45, 15, 176, 84, 187, 22];
    var Si = [82, 9, 106, 213, 48, 54, 165, 56, 191, 64, 163, 158, 129, 243, 215, 251, 124, 227, 57, 130, 155, 47, 255, 135, 52, 142, 67, 68, 196, 222, 233, 203, 84, 123, 148, 50, 166, 194, 35, 61, 238, 76, 149, 11, 66, 250, 195, 78, 8, 46, 161, 102, 40, 217, 36, 178, 118, 91, 162, 73, 109, 139, 209, 37, 114, 248, 246, 100, 134, 104, 152, 22, 212, 164, 92, 204, 93, 101, 182, 146, 108, 112, 72, 80, 253, 237, 185, 218, 94, 21, 70, 87, 167, 141, 157, 132, 144, 216, 171, 0, 140, 188, 211, 10, 247, 228, 88, 5, 184, 179, 69, 6, 208, 44, 30, 143, 202, 63, 15, 2, 193, 175, 189, 3, 1, 19, 138, 107, 58, 145, 17, 65, 79, 103, 220, 234, 151, 242, 207, 206, 240, 180, 230, 115, 150, 172, 116, 34, 231, 173, 53, 133, 226, 249, 55, 232, 28, 117, 223, 110, 71, 241, 26, 113, 29, 41, 197, 137, 111, 183, 98, 14, 170, 24, 190, 27, 252, 86, 62, 75, 198, 210, 121, 32, 154, 219, 192, 254, 120, 205, 90, 244, 31, 221, 168, 51, 136, 7, 199, 49, 177, 18, 16, 89, 39, 128, 236, 95, 96, 81, 127, 169, 25, 181, 74, 13, 45, 229, 122, 159, 147, 201, 156, 239, 160, 224, 59, 77, 174, 42, 245, 176, 200, 235, 187, 60, 131, 83, 153, 97, 23, 43, 4, 126, 186, 119, 214, 38, 225, 105, 20, 99, 85, 33, 12, 125];
    var T1 = [3328402341, 4168907908, 4000806809, 4135287693, 4294111757, 3597364157, 3731845041, 2445657428, 1613770832, 33620227, 3462883241, 1445669757, 3892248089, 3050821474, 1303096294, 3967186586, 2412431941, 528646813, 2311702848, 4202528135, 4026202645, 2992200171, 2387036105, 4226871307, 1101901292, 3017069671, 1604494077, 1169141738, 597466303, 1403299063, 3832705686, 2613100635, 1974974402, 3791519004, 1033081774, 1277568618, 1815492186, 2118074177, 4126668546, 2211236943, 1748251740, 1369810420, 3521504564, 4193382664, 3799085459, 2883115123, 1647391059, 706024767, 134480908, 2512897874, 1176707941, 2646852446, 806885416, 932615841, 168101135, 798661301, 235341577, 605164086, 461406363, 3756188221, 3454790438, 1311188841, 2142417613, 3933566367, 302582043, 495158174, 1479289972, 874125870, 907746093, 3698224818, 3025820398, 1537253627, 2756858614, 1983593293, 3084310113, 2108928974, 1378429307, 3722699582, 1580150641, 327451799, 2790478837, 3117535592, 0, 3253595436, 1075847264, 3825007647, 2041688520, 3059440621, 3563743934, 2378943302, 1740553945, 1916352843, 2487896798, 2555137236, 2958579944, 2244988746, 3151024235, 3320835882, 1336584933, 3992714006, 2252555205, 2588757463, 1714631509, 293963156, 2319795663, 3925473552, 67240454, 4269768577, 2689618160, 2017213508, 631218106, 1269344483, 2723238387, 1571005438, 2151694528, 93294474, 1066570413, 563977660, 1882732616, 4059428100, 1673313503, 2008463041, 2950355573, 1109467491, 537923632, 3858759450, 4260623118, 3218264685, 2177748300, 403442708, 638784309, 3287084079, 3193921505, 899127202, 2286175436, 773265209, 2479146071, 1437050866, 4236148354, 2050833735, 3362022572, 3126681063, 840505643, 3866325909, 3227541664, 427917720, 2655997905, 2749160575, 1143087718, 1412049534, 999329963, 193497219, 2353415882, 3354324521, 1807268051, 672404540, 2816401017, 3160301282, 369822493, 2916866934, 3688947771, 1681011286, 1949973070, 336202270, 2454276571, 201721354, 1210328172, 3093060836, 2680341085, 3184776046, 1135389935, 3294782118, 965841320, 831886756, 3554993207, 4068047243, 3588745010, 2345191491, 1849112409, 3664604599, 26054028, 2983581028, 2622377682, 1235855840, 3630984372, 2891339514, 4092916743, 3488279077, 3395642799, 4101667470, 1202630377, 268961816, 1874508501, 4034427016, 1243948399, 1546530418, 941366308, 1470539505, 1941222599, 2546386513, 3421038627, 2715671932, 3899946140, 1042226977, 2521517021, 1639824860, 227249030, 260737669, 3765465232, 2084453954, 1907733956, 3429263018, 2420656344, 100860677, 4160157185, 470683154, 3261161891, 1781871967, 2924959737, 1773779408, 394692241, 2579611992, 974986535, 664706745, 3655459128, 3958962195, 731420851, 571543859, 3530123707, 2849626480, 126783113, 865375399, 765172662, 1008606754, 361203602, 3387549984, 2278477385, 2857719295, 1344809080, 2782912378, 59542671, 1503764984, 160008576, 437062935, 1707065306, 3622233649, 2218934982, 3496503480, 2185314755, 697932208, 1512910199, 504303377, 2075177163, 2824099068, 1841019862, 739644986];
    var T2 = [2781242211, 2230877308, 2582542199, 2381740923, 234877682, 3184946027, 2984144751, 1418839493, 1348481072, 50462977, 2848876391, 2102799147, 434634494, 1656084439, 3863849899, 2599188086, 1167051466, 2636087938, 1082771913, 2281340285, 368048890, 3954334041, 3381544775, 201060592, 3963727277, 1739838676, 4250903202, 3930435503, 3206782108, 4149453988, 2531553906, 1536934080, 3262494647, 484572669, 2923271059, 1783375398, 1517041206, 1098792767, 49674231, 1334037708, 1550332980, 4098991525, 886171109, 150598129, 2481090929, 1940642008, 1398944049, 1059722517, 201851908, 1385547719, 1699095331, 1587397571, 674240536, 2704774806, 252314885, 3039795866, 151914247, 908333586, 2602270848, 1038082786, 651029483, 1766729511, 3447698098, 2682942837, 454166793, 2652734339, 1951935532, 775166490, 758520603, 3000790638, 4004797018, 4217086112, 4137964114, 1299594043, 1639438038, 3464344499, 2068982057, 1054729187, 1901997871, 2534638724, 4121318227, 1757008337, 0, 750906861, 1614815264, 535035132, 3363418545, 3988151131, 3201591914, 1183697867, 3647454910, 1265776953, 3734260298, 3566750796, 3903871064, 1250283471, 1807470800, 717615087, 3847203498, 384695291, 3313910595, 3617213773, 1432761139, 2484176261, 3481945413, 283769337, 100925954, 2180939647, 4037038160, 1148730428, 3123027871, 3813386408, 4087501137, 4267549603, 3229630528, 2315620239, 2906624658, 3156319645, 1215313976, 82966005, 3747855548, 3245848246, 1974459098, 1665278241, 807407632, 451280895, 251524083, 1841287890, 1283575245, 337120268, 891687699, 801369324, 3787349855, 2721421207, 3431482436, 959321879, 1469301956, 4065699751, 2197585534, 1199193405, 2898814052, 3887750493, 724703513, 2514908019, 2696962144, 2551808385, 3516813135, 2141445340, 1715741218, 2119445034, 2872807568, 2198571144, 3398190662, 700968686, 3547052216, 1009259540, 2041044702, 3803995742, 487983883, 1991105499, 1004265696, 1449407026, 1316239930, 504629770, 3683797321, 168560134, 1816667172, 3837287516, 1570751170, 1857934291, 4014189740, 2797888098, 2822345105, 2754712981, 936633572, 2347923833, 852879335, 1133234376, 1500395319, 3084545389, 2348912013, 1689376213, 3533459022, 3762923945, 3034082412, 4205598294, 133428468, 634383082, 2949277029, 2398386810, 3913789102, 403703816, 3580869306, 2297460856, 1867130149, 1918643758, 607656988, 4049053350, 3346248884, 1368901318, 600565992, 2090982877, 2632479860, 557719327, 3717614411, 3697393085, 2249034635, 2232388234, 2430627952, 1115438654, 3295786421, 2865522278, 3633334344, 84280067, 33027830, 303828494, 2747425121, 1600795957, 4188952407, 3496589753, 2434238086, 1486471617, 658119965, 3106381470, 953803233, 334231800, 3005978776, 857870609, 3151128937, 1890179545, 2298973838, 2805175444, 3056442267, 574365214, 2450884487, 550103529, 1233637070, 4289353045, 2018519080, 2057691103, 2399374476, 4166623649, 2148108681, 387583245, 3664101311, 836232934, 3330556482, 3100665960, 3280093505, 2955516313, 2002398509, 287182607, 3413881008, 4238890068, 3597515707, 975967766];
    var T3 = [1671808611, 2089089148, 2006576759, 2072901243, 4061003762, 1807603307, 1873927791, 3310653893, 810573872, 16974337, 1739181671, 729634347, 4263110654, 3613570519, 2883997099, 1989864566, 3393556426, 2191335298, 3376449993, 2106063485, 4195741690, 1508618841, 1204391495, 4027317232, 2917941677, 3563566036, 2734514082, 2951366063, 2629772188, 2767672228, 1922491506, 3227229120, 3082974647, 4246528509, 2477669779, 644500518, 911895606, 1061256767, 4144166391, 3427763148, 878471220, 2784252325, 3845444069, 4043897329, 1905517169, 3631459288, 827548209, 356461077, 67897348, 3344078279, 593839651, 3277757891, 405286936, 2527147926, 84871685, 2595565466, 118033927, 305538066, 2157648768, 3795705826, 3945188843, 661212711, 2999812018, 1973414517, 152769033, 2208177539, 745822252, 439235610, 455947803, 1857215598, 1525593178, 2700827552, 1391895634, 994932283, 3596728278, 3016654259, 695947817, 3812548067, 795958831, 2224493444, 1408607827, 3513301457, 0, 3979133421, 543178784, 4229948412, 2982705585, 1542305371, 1790891114, 3410398667, 3201918910, 961245753, 1256100938, 1289001036, 1491644504, 3477767631, 3496721360, 4012557807, 2867154858, 4212583931, 1137018435, 1305975373, 861234739, 2241073541, 1171229253, 4178635257, 33948674, 2139225727, 1357946960, 1011120188, 2679776671, 2833468328, 1374921297, 2751356323, 1086357568, 2408187279, 2460827538, 2646352285, 944271416, 4110742005, 3168756668, 3066132406, 3665145818, 560153121, 271589392, 4279952895, 4077846003, 3530407890, 3444343245, 202643468, 322250259, 3962553324, 1608629855, 2543990167, 1154254916, 389623319, 3294073796, 2817676711, 2122513534, 1028094525, 1689045092, 1575467613, 422261273, 1939203699, 1621147744, 2174228865, 1339137615, 3699352540, 577127458, 712922154, 2427141008, 2290289544, 1187679302, 3995715566, 3100863416, 339486740, 3732514782, 1591917662, 186455563, 3681988059, 3762019296, 844522546, 978220090, 169743370, 1239126601, 101321734, 611076132, 1558493276, 3260915650, 3547250131, 2901361580, 1655096418, 2443721105, 2510565781, 3828863972, 2039214713, 3878868455, 3359869896, 928607799, 1840765549, 2374762893, 3580146133, 1322425422, 2850048425, 1823791212, 1459268694, 4094161908, 3928346602, 1706019429, 2056189050, 2934523822, 135794696, 3134549946, 2022240376, 628050469, 779246638, 472135708, 2800834470, 3032970164, 3327236038, 3894660072, 3715932637, 1956440180, 522272287, 1272813131, 3185336765, 2340818315, 2323976074, 1888542832, 1044544574, 3049550261, 1722469478, 1222152264, 50660867, 4127324150, 236067854, 1638122081, 895445557, 1475980887, 3117443513, 2257655686, 3243809217, 489110045, 2662934430, 3778599393, 4162055160, 2561878936, 288563729, 1773916777, 3648039385, 2391345038, 2493985684, 2612407707, 505560094, 2274497927, 3911240169, 3460925390, 1442818645, 678973480, 3749357023, 2358182796, 2717407649, 2306869641, 219617805, 3218761151, 3862026214, 1120306242, 1756942440, 1103331905, 2578459033, 762796589, 252780047, 2966125488, 1425844308, 3151392187, 372911126];
    var T4 = [1667474886, 2088535288, 2004326894, 2071694838, 4075949567, 1802223062, 1869591006, 3318043793, 808472672, 16843522, 1734846926, 724270422, 4278065639, 3621216949, 2880169549, 1987484396, 3402253711, 2189597983, 3385409673, 2105378810, 4210693615, 1499065266, 1195886990, 4042263547, 2913856577, 3570689971, 2728590687, 2947541573, 2627518243, 2762274643, 1920112356, 3233831835, 3082273397, 4261223649, 2475929149, 640051788, 909531756, 1061110142, 4160160501, 3435941763, 875846760, 2779116625, 3857003729, 4059105529, 1903268834, 3638064043, 825316194, 353713962, 67374088, 3351728789, 589522246, 3284360861, 404236336, 2526454071, 84217610, 2593830191, 117901582, 303183396, 2155911963, 3806477791, 3958056653, 656894286, 2998062463, 1970642922, 151591698, 2206440989, 741110872, 437923380, 454765878, 1852748508, 1515908788, 2694904667, 1381168804, 993742198, 3604373943, 3014905469, 690584402, 3823320797, 791638366, 2223281939, 1398011302, 3520161977, 0, 3991743681, 538992704, 4244381667, 2981218425, 1532751286, 1785380564, 3419096717, 3200178535, 960056178, 1246420628, 1280103576, 1482221744, 3486468741, 3503319995, 4025428677, 2863326543, 4227536621, 1128514950, 1296947098, 859002214, 2240123921, 1162203018, 4193849577, 33687044, 2139062782, 1347481760, 1010582648, 2678045221, 2829640523, 1364325282, 2745433693, 1077985408, 2408548869, 2459086143, 2644360225, 943212656, 4126475505, 3166494563, 3065430391, 3671750063, 555836226, 269496352, 4294908645, 4092792573, 3537006015, 3452783745, 202118168, 320025894, 3974901699, 1600119230, 2543297077, 1145359496, 387397934, 3301201811, 2812801621, 2122220284, 1027426170, 1684319432, 1566435258, 421079858, 1936954854, 1616945344, 2172753945, 1330631070, 3705438115, 572679748, 707427924, 2425400123, 2290647819, 1179044492, 4008585671, 3099120491, 336870440, 3739122087, 1583276732, 185277718, 3688593069, 3772791771, 842159716, 976899700, 168435220, 1229577106, 101059084, 606366792, 1549591736, 3267517855, 3553849021, 2897014595, 1650632388, 2442242105, 2509612081, 3840161747, 2038008818, 3890688725, 3368567691, 926374254, 1835907034, 2374863873, 3587531953, 1313788572, 2846482505, 1819063512, 1448540844, 4109633523, 3941213647, 1701162954, 2054852340, 2930698567, 134748176, 3132806511, 2021165296, 623210314, 774795868, 471606328, 2795958615, 3031746419, 3334885783, 3907527627, 3722280097, 1953799400, 522133822, 1263263126, 3183336545, 2341176845, 2324333839, 1886425312, 1044267644, 3048588401, 1718004428, 1212733584, 50529542, 4143317495, 235803164, 1633788866, 892690282, 1465383342, 3115962473, 2256965911, 3250673817, 488449850, 2661202215, 3789633753, 4177007595, 2560144171, 286339874, 1768537042, 3654906025, 2391705863, 2492770099, 2610673197, 505291324, 2273808917, 3924369609, 3469625735, 1431699370, 673740880, 3755965093, 2358021891, 2711746649, 2307489801, 218961690, 3217021541, 3873845719, 1111672452, 1751693520, 1094828930, 2576986153, 757954394, 252645662, 2964376443, 1414855848, 3149649517, 370555436];
    var T5 = [1374988112, 2118214995, 437757123, 975658646, 1001089995, 530400753, 2902087851, 1273168787, 540080725, 2910219766, 2295101073, 4110568485, 1340463100, 3307916247, 641025152, 3043140495, 3736164937, 632953703, 1172967064, 1576976609, 3274667266, 2169303058, 2370213795, 1809054150, 59727847, 361929877, 3211623147, 2505202138, 3569255213, 1484005843, 1239443753, 2395588676, 1975683434, 4102977912, 2572697195, 666464733, 3202437046, 4035489047, 3374361702, 2110667444, 1675577880, 3843699074, 2538681184, 1649639237, 2976151520, 3144396420, 4269907996, 4178062228, 1883793496, 2403728665, 2497604743, 1383856311, 2876494627, 1917518562, 3810496343, 1716890410, 3001755655, 800440835, 2261089178, 3543599269, 807962610, 599762354, 33778362, 3977675356, 2328828971, 2809771154, 4077384432, 1315562145, 1708848333, 101039829, 3509871135, 3299278474, 875451293, 2733856160, 92987698, 2767645557, 193195065, 1080094634, 1584504582, 3178106961, 1042385657, 2531067453, 3711829422, 1306967366, 2438237621, 1908694277, 67556463, 1615861247, 429456164, 3602770327, 2302690252, 1742315127, 2968011453, 126454664, 3877198648, 2043211483, 2709260871, 2084704233, 4169408201, 0, 159417987, 841739592, 504459436, 1817866830, 4245618683, 260388950, 1034867998, 908933415, 168810852, 1750902305, 2606453969, 607530554, 202008497, 2472011535, 3035535058, 463180190, 2160117071, 1641816226, 1517767529, 470948374, 3801332234, 3231722213, 1008918595, 303765277, 235474187, 4069246893, 766945465, 337553864, 1475418501, 2943682380, 4003061179, 2743034109, 4144047775, 1551037884, 1147550661, 1543208500, 2336434550, 3408119516, 3069049960, 3102011747, 3610369226, 1113818384, 328671808, 2227573024, 2236228733, 3535486456, 2935566865, 3341394285, 496906059, 3702665459, 226906860, 2009195472, 733156972, 2842737049, 294930682, 1206477858, 2835123396, 2700099354, 1451044056, 573804783, 2269728455, 3644379585, 2362090238, 2564033334, 2801107407, 2776292904, 3669462566, 1068351396, 742039012, 1350078989, 1784663195, 1417561698, 4136440770, 2430122216, 775550814, 2193862645, 2673705150, 1775276924, 1876241833, 3475313331, 3366754619, 270040487, 3902563182, 3678124923, 3441850377, 1851332852, 3969562369, 2203032232, 3868552805, 2868897406, 566021896, 4011190502, 3135740889, 1248802510, 3936291284, 699432150, 832877231, 708780849, 3332740144, 899835584, 1951317047, 4236429990, 3767586992, 866637845, 4043610186, 1106041591, 2144161806, 395441711, 1984812685, 1139781709, 3433712980, 3835036895, 2664543715, 1282050075, 3240894392, 1181045119, 2640243204, 25965917, 4203181171, 4211818798, 3009879386, 2463879762, 3910161971, 1842759443, 2597806476, 933301370, 1509430414, 3943906441, 3467192302, 3076639029, 3776767469, 2051518780, 2631065433, 1441952575, 404016761, 1942435775, 1408749034, 1610459739, 3745345300, 2017778566, 3400528769, 3110650942, 941896748, 3265478751, 371049330, 3168937228, 675039627, 4279080257, 967311729, 135050206, 3635733660, 1683407248, 2076935265, 3576870512, 1215061108, 3501741890];
    var T6 = [1347548327, 1400783205, 3273267108, 2520393566, 3409685355, 4045380933, 2880240216, 2471224067, 1428173050, 4138563181, 2441661558, 636813900, 4233094615, 3620022987, 2149987652, 2411029155, 1239331162, 1730525723, 2554718734, 3781033664, 46346101, 310463728, 2743944855, 3328955385, 3875770207, 2501218972, 3955191162, 3667219033, 768917123, 3545789473, 692707433, 1150208456, 1786102409, 2029293177, 1805211710, 3710368113, 3065962831, 401639597, 1724457132, 3028143674, 409198410, 2196052529, 1620529459, 1164071807, 3769721975, 2226875310, 486441376, 2499348523, 1483753576, 428819965, 2274680428, 3075636216, 598438867, 3799141122, 1474502543, 711349675, 129166120, 53458370, 2592523643, 2782082824, 4063242375, 2988687269, 3120694122, 1559041666, 730517276, 2460449204, 4042459122, 2706270690, 3446004468, 3573941694, 533804130, 2328143614, 2637442643, 2695033685, 839224033, 1973745387, 957055980, 2856345839, 106852767, 1371368976, 4181598602, 1033297158, 2933734917, 1179510461, 3046200461, 91341917, 1862534868, 4284502037, 605657339, 2547432937, 3431546947, 2003294622, 3182487618, 2282195339, 954669403, 3682191598, 1201765386, 3917234703, 3388507166, 0, 2198438022, 1211247597, 2887651696, 1315723890, 4227665663, 1443857720, 507358933, 657861945, 1678381017, 560487590, 3516619604, 975451694, 2970356327, 261314535, 3535072918, 2652609425, 1333838021, 2724322336, 1767536459, 370938394, 182621114, 3854606378, 1128014560, 487725847, 185469197, 2918353863, 3106780840, 3356761769, 2237133081, 1286567175, 3152976349, 4255350624, 2683765030, 3160175349, 3309594171, 878443390, 1988838185, 3704300486, 1756818940, 1673061617, 3403100636, 272786309, 1075025698, 545572369, 2105887268, 4174560061, 296679730, 1841768865, 1260232239, 4091327024, 3960309330, 3497509347, 1814803222, 2578018489, 4195456072, 575138148, 3299409036, 446754879, 3629546796, 4011996048, 3347532110, 3252238545, 4270639778, 915985419, 3483825537, 681933534, 651868046, 2755636671, 3828103837, 223377554, 2607439820, 1649704518, 3270937875, 3901806776, 1580087799, 4118987695, 3198115200, 2087309459, 2842678573, 3016697106, 1003007129, 2802849917, 1860738147, 2077965243, 164439672, 4100872472, 32283319, 2827177882, 1709610350, 2125135846, 136428751, 3874428392, 3652904859, 3460984630, 3572145929, 3593056380, 2939266226, 824852259, 818324884, 3224740454, 930369212, 2801566410, 2967507152, 355706840, 1257309336, 4148292826, 243256656, 790073846, 2373340630, 1296297904, 1422699085, 3756299780, 3818836405, 457992840, 3099667487, 2135319889, 77422314, 1560382517, 1945798516, 788204353, 1521706781, 1385356242, 870912086, 325965383, 2358957921, 2050466060, 2388260884, 2313884476, 4006521127, 901210569, 3990953189, 1014646705, 1503449823, 1062597235, 2031621326, 3212035895, 3931371469, 1533017514, 350174575, 2256028891, 2177544179, 1052338372, 741876788, 1606591296, 1914052035, 213705253, 2334669897, 1107234197, 1899603969, 3725069491, 2631447780, 2422494913, 1635502980, 1893020342, 1950903388, 1120974935];
    var T7 = [2807058932, 1699970625, 2764249623, 1586903591, 1808481195, 1173430173, 1487645946, 59984867, 4199882800, 1844882806, 1989249228, 1277555970, 3623636965, 3419915562, 1149249077, 2744104290, 1514790577, 459744698, 244860394, 3235995134, 1963115311, 4027744588, 2544078150, 4190530515, 1608975247, 2627016082, 2062270317, 1507497298, 2200818878, 567498868, 1764313568, 3359936201, 2305455554, 2037970062, 1047239000, 1910319033, 1337376481, 2904027272, 2892417312, 984907214, 1243112415, 830661914, 861968209, 2135253587, 2011214180, 2927934315, 2686254721, 731183368, 1750626376, 4246310725, 1820824798, 4172763771, 3542330227, 48394827, 2404901663, 2871682645, 671593195, 3254988725, 2073724613, 145085239, 2280796200, 2779915199, 1790575107, 2187128086, 472615631, 3029510009, 4075877127, 3802222185, 4107101658, 3201631749, 1646252340, 4270507174, 1402811438, 1436590835, 3778151818, 3950355702, 3963161475, 4020912224, 2667994737, 273792366, 2331590177, 104699613, 95345982, 3175501286, 2377486676, 1560637892, 3564045318, 369057872, 4213447064, 3919042237, 1137477952, 2658625497, 1119727848, 2340947849, 1530455833, 4007360968, 172466556, 266959938, 516552836, 0, 2256734592, 3980931627, 1890328081, 1917742170, 4294704398, 945164165, 3575528878, 958871085, 3647212047, 2787207260, 1423022939, 775562294, 1739656202, 3876557655, 2530391278, 2443058075, 3310321856, 547512796, 1265195639, 437656594, 3121275539, 719700128, 3762502690, 387781147, 218828297, 3350065803, 2830708150, 2848461854, 428169201, 122466165, 3720081049, 1627235199, 648017665, 4122762354, 1002783846, 2117360635, 695634755, 3336358691, 4234721005, 4049844452, 3704280881, 2232435299, 574624663, 287343814, 612205898, 1039717051, 840019705, 2708326185, 793451934, 821288114, 1391201670, 3822090177, 376187827, 3113855344, 1224348052, 1679968233, 2361698556, 1058709744, 752375421, 2431590963, 1321699145, 3519142200, 2734591178, 188127444, 2177869557, 3727205754, 2384911031, 3215212461, 2648976442, 2450346104, 3432737375, 1180849278, 331544205, 3102249176, 4150144569, 2952102595, 2159976285, 2474404304, 766078933, 313773861, 2570832044, 2108100632, 1668212892, 3145456443, 2013908262, 418672217, 3070356634, 2594734927, 1852171925, 3867060991, 3473416636, 3907448597, 2614737639, 919489135, 164948639, 2094410160, 2997825956, 590424639, 2486224549, 1723872674, 3157750862, 3399941250, 3501252752, 3625268135, 2555048196, 3673637356, 1343127501, 4130281361, 3599595085, 2957853679, 1297403050, 81781910, 3051593425, 2283490410, 532201772, 1367295589, 3926170974, 895287692, 1953757831, 1093597963, 492483431, 3528626907, 1446242576, 1192455638, 1636604631, 209336225, 344873464, 1015671571, 669961897, 3375740769, 3857572124, 2973530695, 3747192018, 1933530610, 3464042516, 935293895, 3454686199, 2858115069, 1863638845, 3683022916, 4085369519, 3292445032, 875313188, 1080017571, 3279033885, 621591778, 1233856572, 2504130317, 24197544, 3017672716, 3835484340, 3247465558, 2220981195, 3060847922, 1551124588, 1463996600];
    var T8 = [4104605777, 1097159550, 396673818, 660510266, 2875968315, 2638606623, 4200115116, 3808662347, 821712160, 1986918061, 3430322568, 38544885, 3856137295, 718002117, 893681702, 1654886325, 2975484382, 3122358053, 3926825029, 4274053469, 796197571, 1290801793, 1184342925, 3556361835, 2405426947, 2459735317, 1836772287, 1381620373, 3196267988, 1948373848, 3764988233, 3385345166, 3263785589, 2390325492, 1480485785, 3111247143, 3780097726, 2293045232, 548169417, 3459953789, 3746175075, 439452389, 1362321559, 1400849762, 1685577905, 1806599355, 2174754046, 137073913, 1214797936, 1174215055, 3731654548, 2079897426, 1943217067, 1258480242, 529487843, 1437280870, 3945269170, 3049390895, 3313212038, 923313619, 679998000, 3215307299, 57326082, 377642221, 3474729866, 2041877159, 133361907, 1776460110, 3673476453, 96392454, 878845905, 2801699524, 777231668, 4082475170, 2330014213, 4142626212, 2213296395, 1626319424, 1906247262, 1846563261, 562755902, 3708173718, 1040559837, 3871163981, 1418573201, 3294430577, 114585348, 1343618912, 2566595609, 3186202582, 1078185097, 3651041127, 3896688048, 2307622919, 425408743, 3371096953, 2081048481, 1108339068, 2216610296, 0, 2156299017, 736970802, 292596766, 1517440620, 251657213, 2235061775, 2933202493, 758720310, 265905162, 1554391400, 1532285339, 908999204, 174567692, 1474760595, 4002861748, 2610011675, 3234156416, 3693126241, 2001430874, 303699484, 2478443234, 2687165888, 585122620, 454499602, 151849742, 2345119218, 3064510765, 514443284, 4044981591, 1963412655, 2581445614, 2137062819, 19308535, 1928707164, 1715193156, 4219352155, 1126790795, 600235211, 3992742070, 3841024952, 836553431, 1669664834, 2535604243, 3323011204, 1243905413, 3141400786, 4180808110, 698445255, 2653899549, 2989552604, 2253581325, 3252932727, 3004591147, 1891211689, 2487810577, 3915653703, 4237083816, 4030667424, 2100090966, 865136418, 1229899655, 953270745, 3399679628, 3557504664, 4118925222, 2061379749, 3079546586, 2915017791, 983426092, 2022837584, 1607244650, 2118541908, 2366882550, 3635996816, 972512814, 3283088770, 1568718495, 3499326569, 3576539503, 621982671, 2895723464, 410887952, 2623762152, 1002142683, 645401037, 1494807662, 2595684844, 1335535747, 2507040230, 4293295786, 3167684641, 367585007, 3885750714, 1865862730, 2668221674, 2960971305, 2763173681, 1059270954, 2777952454, 2724642869, 1320957812, 2194319100, 2429595872, 2815956275, 77089521, 3973773121, 3444575871, 2448830231, 1305906550, 4021308739, 2857194700, 2516901860, 3518358430, 1787304780, 740276417, 1699839814, 1592394909, 2352307457, 2272556026, 188821243, 1729977011, 3687994002, 274084841, 3594982253, 3613494426, 2701949495, 4162096729, 322734571, 2837966542, 1640576439, 484830689, 1202797690, 3537852828, 4067639125, 349075736, 3342319475, 4157467219, 4255800159, 1030690015, 1155237496, 2951971274, 1757691577, 607398968, 2738905026, 499347990, 3794078908, 1011452712, 227885567, 2818666809, 213114376, 3034881240, 1455525988, 3414450555, 850817237, 1817998408, 3092726480];
    var U1 = [0, 235474187, 470948374, 303765277, 941896748, 908933415, 607530554, 708780849, 1883793496, 2118214995, 1817866830, 1649639237, 1215061108, 1181045119, 1417561698, 1517767529, 3767586992, 4003061179, 4236429990, 4069246893, 3635733660, 3602770327, 3299278474, 3400528769, 2430122216, 2664543715, 2362090238, 2193862645, 2835123396, 2801107407, 3035535058, 3135740889, 3678124923, 3576870512, 3341394285, 3374361702, 3810496343, 3977675356, 4279080257, 4043610186, 2876494627, 2776292904, 3076639029, 3110650942, 2472011535, 2640243204, 2403728665, 2169303058, 1001089995, 899835584, 666464733, 699432150, 59727847, 226906860, 530400753, 294930682, 1273168787, 1172967064, 1475418501, 1509430414, 1942435775, 2110667444, 1876241833, 1641816226, 2910219766, 2743034109, 2976151520, 3211623147, 2505202138, 2606453969, 2302690252, 2269728455, 3711829422, 3543599269, 3240894392, 3475313331, 3843699074, 3943906441, 4178062228, 4144047775, 1306967366, 1139781709, 1374988112, 1610459739, 1975683434, 2076935265, 1775276924, 1742315127, 1034867998, 866637845, 566021896, 800440835, 92987698, 193195065, 429456164, 395441711, 1984812685, 2017778566, 1784663195, 1683407248, 1315562145, 1080094634, 1383856311, 1551037884, 101039829, 135050206, 437757123, 337553864, 1042385657, 807962610, 573804783, 742039012, 2531067453, 2564033334, 2328828971, 2227573024, 2935566865, 2700099354, 3001755655, 3168937228, 3868552805, 3902563182, 4203181171, 4102977912, 3736164937, 3501741890, 3265478751, 3433712980, 1106041591, 1340463100, 1576976609, 1408749034, 2043211483, 2009195472, 1708848333, 1809054150, 832877231, 1068351396, 766945465, 599762354, 159417987, 126454664, 361929877, 463180190, 2709260871, 2943682380, 3178106961, 3009879386, 2572697195, 2538681184, 2236228733, 2336434550, 3509871135, 3745345300, 3441850377, 3274667266, 3910161971, 3877198648, 4110568485, 4211818798, 2597806476, 2497604743, 2261089178, 2295101073, 2733856160, 2902087851, 3202437046, 2968011453, 3936291284, 3835036895, 4136440770, 4169408201, 3535486456, 3702665459, 3467192302, 3231722213, 2051518780, 1951317047, 1716890410, 1750902305, 1113818384, 1282050075, 1584504582, 1350078989, 168810852, 67556463, 371049330, 404016761, 841739592, 1008918595, 775550814, 540080725, 3969562369, 3801332234, 4035489047, 4269907996, 3569255213, 3669462566, 3366754619, 3332740144, 2631065433, 2463879762, 2160117071, 2395588676, 2767645557, 2868897406, 3102011747, 3069049960, 202008497, 33778362, 270040487, 504459436, 875451293, 975658646, 675039627, 641025152, 2084704233, 1917518562, 1615861247, 1851332852, 1147550661, 1248802510, 1484005843, 1451044056, 933301370, 967311729, 733156972, 632953703, 260388950, 25965917, 328671808, 496906059, 1206477858, 1239443753, 1543208500, 1441952575, 2144161806, 1908694277, 1675577880, 1842759443, 3610369226, 3644379585, 3408119516, 3307916247, 4011190502, 3776767469, 4077384432, 4245618683, 2809771154, 2842737049, 3144396420, 3043140495, 2673705150, 2438237621, 2203032232, 2370213795];
    var U2 = [0, 185469197, 370938394, 487725847, 741876788, 657861945, 975451694, 824852259, 1483753576, 1400783205, 1315723890, 1164071807, 1950903388, 2135319889, 1649704518, 1767536459, 2967507152, 3152976349, 2801566410, 2918353863, 2631447780, 2547432937, 2328143614, 2177544179, 3901806776, 3818836405, 4270639778, 4118987695, 3299409036, 3483825537, 3535072918, 3652904859, 2077965243, 1893020342, 1841768865, 1724457132, 1474502543, 1559041666, 1107234197, 1257309336, 598438867, 681933534, 901210569, 1052338372, 261314535, 77422314, 428819965, 310463728, 3409685355, 3224740454, 3710368113, 3593056380, 3875770207, 3960309330, 4045380933, 4195456072, 2471224067, 2554718734, 2237133081, 2388260884, 3212035895, 3028143674, 2842678573, 2724322336, 4138563181, 4255350624, 3769721975, 3955191162, 3667219033, 3516619604, 3431546947, 3347532110, 2933734917, 2782082824, 3099667487, 3016697106, 2196052529, 2313884476, 2499348523, 2683765030, 1179510461, 1296297904, 1347548327, 1533017514, 1786102409, 1635502980, 2087309459, 2003294622, 507358933, 355706840, 136428751, 53458370, 839224033, 957055980, 605657339, 790073846, 2373340630, 2256028891, 2607439820, 2422494913, 2706270690, 2856345839, 3075636216, 3160175349, 3573941694, 3725069491, 3273267108, 3356761769, 4181598602, 4063242375, 4011996048, 3828103837, 1033297158, 915985419, 730517276, 545572369, 296679730, 446754879, 129166120, 213705253, 1709610350, 1860738147, 1945798516, 2029293177, 1239331162, 1120974935, 1606591296, 1422699085, 4148292826, 4233094615, 3781033664, 3931371469, 3682191598, 3497509347, 3446004468, 3328955385, 2939266226, 2755636671, 3106780840, 2988687269, 2198438022, 2282195339, 2501218972, 2652609425, 1201765386, 1286567175, 1371368976, 1521706781, 1805211710, 1620529459, 2105887268, 1988838185, 533804130, 350174575, 164439672, 46346101, 870912086, 954669403, 636813900, 788204353, 2358957921, 2274680428, 2592523643, 2441661558, 2695033685, 2880240216, 3065962831, 3182487618, 3572145929, 3756299780, 3270937875, 3388507166, 4174560061, 4091327024, 4006521127, 3854606378, 1014646705, 930369212, 711349675, 560487590, 272786309, 457992840, 106852767, 223377554, 1678381017, 1862534868, 1914052035, 2031621326, 1211247597, 1128014560, 1580087799, 1428173050, 32283319, 182621114, 401639597, 486441376, 768917123, 651868046, 1003007129, 818324884, 1503449823, 1385356242, 1333838021, 1150208456, 1973745387, 2125135846, 1673061617, 1756818940, 2970356327, 3120694122, 2802849917, 2887651696, 2637442643, 2520393566, 2334669897, 2149987652, 3917234703, 3799141122, 4284502037, 4100872472, 3309594171, 3460984630, 3545789473, 3629546796, 2050466060, 1899603969, 1814803222, 1730525723, 1443857720, 1560382517, 1075025698, 1260232239, 575138148, 692707433, 878443390, 1062597235, 243256656, 91341917, 409198410, 325965383, 3403100636, 3252238545, 3704300486, 3620022987, 3874428392, 3990953189, 4042459122, 4227665663, 2460449204, 2578018489, 2226875310, 2411029155, 3198115200, 3046200461, 2827177882, 2743944855];
    var U3 = [0, 218828297, 437656594, 387781147, 875313188, 958871085, 775562294, 590424639, 1750626376, 1699970625, 1917742170, 2135253587, 1551124588, 1367295589, 1180849278, 1265195639, 3501252752, 3720081049, 3399941250, 3350065803, 3835484340, 3919042237, 4270507174, 4085369519, 3102249176, 3051593425, 2734591178, 2952102595, 2361698556, 2177869557, 2530391278, 2614737639, 3145456443, 3060847922, 2708326185, 2892417312, 2404901663, 2187128086, 2504130317, 2555048196, 3542330227, 3727205754, 3375740769, 3292445032, 3876557655, 3926170974, 4246310725, 4027744588, 1808481195, 1723872674, 1910319033, 2094410160, 1608975247, 1391201670, 1173430173, 1224348052, 59984867, 244860394, 428169201, 344873464, 935293895, 984907214, 766078933, 547512796, 1844882806, 1627235199, 2011214180, 2062270317, 1507497298, 1423022939, 1137477952, 1321699145, 95345982, 145085239, 532201772, 313773861, 830661914, 1015671571, 731183368, 648017665, 3175501286, 2957853679, 2807058932, 2858115069, 2305455554, 2220981195, 2474404304, 2658625497, 3575528878, 3625268135, 3473416636, 3254988725, 3778151818, 3963161475, 4213447064, 4130281361, 3599595085, 3683022916, 3432737375, 3247465558, 3802222185, 4020912224, 4172763771, 4122762354, 3201631749, 3017672716, 2764249623, 2848461854, 2331590177, 2280796200, 2431590963, 2648976442, 104699613, 188127444, 472615631, 287343814, 840019705, 1058709744, 671593195, 621591778, 1852171925, 1668212892, 1953757831, 2037970062, 1514790577, 1463996600, 1080017571, 1297403050, 3673637356, 3623636965, 3235995134, 3454686199, 4007360968, 3822090177, 4107101658, 4190530515, 2997825956, 3215212461, 2830708150, 2779915199, 2256734592, 2340947849, 2627016082, 2443058075, 172466556, 122466165, 273792366, 492483431, 1047239000, 861968209, 612205898, 695634755, 1646252340, 1863638845, 2013908262, 1963115311, 1446242576, 1530455833, 1277555970, 1093597963, 1636604631, 1820824798, 2073724613, 1989249228, 1436590835, 1487645946, 1337376481, 1119727848, 164948639, 81781910, 331544205, 516552836, 1039717051, 821288114, 669961897, 719700128, 2973530695, 3157750862, 2871682645, 2787207260, 2232435299, 2283490410, 2667994737, 2450346104, 3647212047, 3564045318, 3279033885, 3464042516, 3980931627, 3762502690, 4150144569, 4199882800, 3070356634, 3121275539, 2904027272, 2686254721, 2200818878, 2384911031, 2570832044, 2486224549, 3747192018, 3528626907, 3310321856, 3359936201, 3950355702, 3867060991, 4049844452, 4234721005, 1739656202, 1790575107, 2108100632, 1890328081, 1402811438, 1586903591, 1233856572, 1149249077, 266959938, 48394827, 369057872, 418672217, 1002783846, 919489135, 567498868, 752375421, 209336225, 24197544, 376187827, 459744698, 945164165, 895287692, 574624663, 793451934, 1679968233, 1764313568, 2117360635, 1933530610, 1343127501, 1560637892, 1243112415, 1192455638, 3704280881, 3519142200, 3336358691, 3419915562, 3907448597, 3857572124, 4075877127, 4294704398, 3029510009, 3113855344, 2927934315, 2744104290, 2159976285, 2377486676, 2594734927, 2544078150];
    var U4 = [0, 151849742, 303699484, 454499602, 607398968, 758720310, 908999204, 1059270954, 1214797936, 1097159550, 1517440620, 1400849762, 1817998408, 1699839814, 2118541908, 2001430874, 2429595872, 2581445614, 2194319100, 2345119218, 3034881240, 3186202582, 2801699524, 2951971274, 3635996816, 3518358430, 3399679628, 3283088770, 4237083816, 4118925222, 4002861748, 3885750714, 1002142683, 850817237, 698445255, 548169417, 529487843, 377642221, 227885567, 77089521, 1943217067, 2061379749, 1640576439, 1757691577, 1474760595, 1592394909, 1174215055, 1290801793, 2875968315, 2724642869, 3111247143, 2960971305, 2405426947, 2253581325, 2638606623, 2487810577, 3808662347, 3926825029, 4044981591, 4162096729, 3342319475, 3459953789, 3576539503, 3693126241, 1986918061, 2137062819, 1685577905, 1836772287, 1381620373, 1532285339, 1078185097, 1229899655, 1040559837, 923313619, 740276417, 621982671, 439452389, 322734571, 137073913, 19308535, 3871163981, 4021308739, 4104605777, 4255800159, 3263785589, 3414450555, 3499326569, 3651041127, 2933202493, 2815956275, 3167684641, 3049390895, 2330014213, 2213296395, 2566595609, 2448830231, 1305906550, 1155237496, 1607244650, 1455525988, 1776460110, 1626319424, 2079897426, 1928707164, 96392454, 213114376, 396673818, 514443284, 562755902, 679998000, 865136418, 983426092, 3708173718, 3557504664, 3474729866, 3323011204, 4180808110, 4030667424, 3945269170, 3794078908, 2507040230, 2623762152, 2272556026, 2390325492, 2975484382, 3092726480, 2738905026, 2857194700, 3973773121, 3856137295, 4274053469, 4157467219, 3371096953, 3252932727, 3673476453, 3556361835, 2763173681, 2915017791, 3064510765, 3215307299, 2156299017, 2307622919, 2459735317, 2610011675, 2081048481, 1963412655, 1846563261, 1729977011, 1480485785, 1362321559, 1243905413, 1126790795, 878845905, 1030690015, 645401037, 796197571, 274084841, 425408743, 38544885, 188821243, 3613494426, 3731654548, 3313212038, 3430322568, 4082475170, 4200115116, 3780097726, 3896688048, 2668221674, 2516901860, 2366882550, 2216610296, 3141400786, 2989552604, 2837966542, 2687165888, 1202797690, 1320957812, 1437280870, 1554391400, 1669664834, 1787304780, 1906247262, 2022837584, 265905162, 114585348, 499347990, 349075736, 736970802, 585122620, 972512814, 821712160, 2595684844, 2478443234, 2293045232, 2174754046, 3196267988, 3079546586, 2895723464, 2777952454, 3537852828, 3687994002, 3234156416, 3385345166, 4142626212, 4293295786, 3841024952, 3992742070, 174567692, 57326082, 410887952, 292596766, 777231668, 660510266, 1011452712, 893681702, 1108339068, 1258480242, 1343618912, 1494807662, 1715193156, 1865862730, 1948373848, 2100090966, 2701949495, 2818666809, 3004591147, 3122358053, 2235061775, 2352307457, 2535604243, 2653899549, 3915653703, 3764988233, 4219352155, 4067639125, 3444575871, 3294430577, 3746175075, 3594982253, 836553431, 953270745, 600235211, 718002117, 367585007, 484830689, 133361907, 251657213, 2041877159, 1891211689, 1806599355, 1654886325, 1568718495, 1418573201, 1335535747, 1184342925];
    function convertToInt32(bytes) {
      var result = [];
      for (var i = 0;i < bytes.length; i += 4) {
        result.push(bytes[i] << 24 | bytes[i + 1] << 16 | bytes[i + 2] << 8 | bytes[i + 3]);
      }
      return result;
    }
    var AES = function(key) {
      if (!(this instanceof AES)) {
        throw Error("AES must be instanitated with `new`");
      }
      Object.defineProperty(this, "key", {
        value: coerceArray(key, true)
      });
      this._prepare();
    };
    AES.prototype._prepare = function() {
      var rounds = numberOfRounds[this.key.length];
      if (rounds == null) {
        throw new Error("invalid key size (must be 16, 24 or 32 bytes)");
      }
      this._Ke = [];
      this._Kd = [];
      for (var i = 0;i <= rounds; i++) {
        this._Ke.push([0, 0, 0, 0]);
        this._Kd.push([0, 0, 0, 0]);
      }
      var roundKeyCount = (rounds + 1) * 4;
      var KC = this.key.length / 4;
      var tk = convertToInt32(this.key);
      var index;
      for (var i = 0;i < KC; i++) {
        index = i >> 2;
        this._Ke[index][i % 4] = tk[i];
        this._Kd[rounds - index][i % 4] = tk[i];
      }
      var rconpointer = 0;
      var t = KC, tt;
      while (t < roundKeyCount) {
        tt = tk[KC - 1];
        tk[0] ^= S[tt >> 16 & 255] << 24 ^ S[tt >> 8 & 255] << 16 ^ S[tt & 255] << 8 ^ S[tt >> 24 & 255] ^ rcon[rconpointer] << 24;
        rconpointer += 1;
        if (KC != 8) {
          for (var i = 1;i < KC; i++) {
            tk[i] ^= tk[i - 1];
          }
        } else {
          for (var i = 1;i < KC / 2; i++) {
            tk[i] ^= tk[i - 1];
          }
          tt = tk[KC / 2 - 1];
          tk[KC / 2] ^= S[tt & 255] ^ S[tt >> 8 & 255] << 8 ^ S[tt >> 16 & 255] << 16 ^ S[tt >> 24 & 255] << 24;
          for (var i = KC / 2 + 1;i < KC; i++) {
            tk[i] ^= tk[i - 1];
          }
        }
        var i = 0, r, c;
        while (i < KC && t < roundKeyCount) {
          r = t >> 2;
          c = t % 4;
          this._Ke[r][c] = tk[i];
          this._Kd[rounds - r][c] = tk[i++];
          t++;
        }
      }
      for (var r = 1;r < rounds; r++) {
        for (var c = 0;c < 4; c++) {
          tt = this._Kd[r][c];
          this._Kd[r][c] = U1[tt >> 24 & 255] ^ U2[tt >> 16 & 255] ^ U3[tt >> 8 & 255] ^ U4[tt & 255];
        }
      }
    };
    AES.prototype.encrypt = function(plaintext) {
      if (plaintext.length != 16) {
        throw new Error("invalid plaintext size (must be 16 bytes)");
      }
      var rounds = this._Ke.length - 1;
      var a = [0, 0, 0, 0];
      var t = convertToInt32(plaintext);
      for (var i = 0;i < 4; i++) {
        t[i] ^= this._Ke[0][i];
      }
      for (var r = 1;r < rounds; r++) {
        for (var i = 0;i < 4; i++) {
          a[i] = T1[t[i] >> 24 & 255] ^ T2[t[(i + 1) % 4] >> 16 & 255] ^ T3[t[(i + 2) % 4] >> 8 & 255] ^ T4[t[(i + 3) % 4] & 255] ^ this._Ke[r][i];
        }
        t = a.slice();
      }
      var result = createArray(16), tt;
      for (var i = 0;i < 4; i++) {
        tt = this._Ke[rounds][i];
        result[4 * i] = (S[t[i] >> 24 & 255] ^ tt >> 24) & 255;
        result[4 * i + 1] = (S[t[(i + 1) % 4] >> 16 & 255] ^ tt >> 16) & 255;
        result[4 * i + 2] = (S[t[(i + 2) % 4] >> 8 & 255] ^ tt >> 8) & 255;
        result[4 * i + 3] = (S[t[(i + 3) % 4] & 255] ^ tt) & 255;
      }
      return result;
    };
    AES.prototype.decrypt = function(ciphertext) {
      if (ciphertext.length != 16) {
        throw new Error("invalid ciphertext size (must be 16 bytes)");
      }
      var rounds = this._Kd.length - 1;
      var a = [0, 0, 0, 0];
      var t = convertToInt32(ciphertext);
      for (var i = 0;i < 4; i++) {
        t[i] ^= this._Kd[0][i];
      }
      for (var r = 1;r < rounds; r++) {
        for (var i = 0;i < 4; i++) {
          a[i] = T5[t[i] >> 24 & 255] ^ T6[t[(i + 3) % 4] >> 16 & 255] ^ T7[t[(i + 2) % 4] >> 8 & 255] ^ T8[t[(i + 1) % 4] & 255] ^ this._Kd[r][i];
        }
        t = a.slice();
      }
      var result = createArray(16), tt;
      for (var i = 0;i < 4; i++) {
        tt = this._Kd[rounds][i];
        result[4 * i] = (Si[t[i] >> 24 & 255] ^ tt >> 24) & 255;
        result[4 * i + 1] = (Si[t[(i + 3) % 4] >> 16 & 255] ^ tt >> 16) & 255;
        result[4 * i + 2] = (Si[t[(i + 2) % 4] >> 8 & 255] ^ tt >> 8) & 255;
        result[4 * i + 3] = (Si[t[(i + 1) % 4] & 255] ^ tt) & 255;
      }
      return result;
    };
    var ModeOfOperationECB = function(key) {
      if (!(this instanceof ModeOfOperationECB)) {
        throw Error("AES must be instanitated with `new`");
      }
      this.description = "Electronic Code Block";
      this.name = "ecb";
      this._aes = new AES(key);
    };
    ModeOfOperationECB.prototype.encrypt = function(plaintext) {
      plaintext = coerceArray(plaintext);
      if (plaintext.length % 16 !== 0) {
        throw new Error("invalid plaintext size (must be multiple of 16 bytes)");
      }
      var ciphertext = createArray(plaintext.length);
      var block = createArray(16);
      for (var i = 0;i < plaintext.length; i += 16) {
        copyArray(plaintext, block, 0, i, i + 16);
        block = this._aes.encrypt(block);
        copyArray(block, ciphertext, i);
      }
      return ciphertext;
    };
    ModeOfOperationECB.prototype.decrypt = function(ciphertext) {
      ciphertext = coerceArray(ciphertext);
      if (ciphertext.length % 16 !== 0) {
        throw new Error("invalid ciphertext size (must be multiple of 16 bytes)");
      }
      var plaintext = createArray(ciphertext.length);
      var block = createArray(16);
      for (var i = 0;i < ciphertext.length; i += 16) {
        copyArray(ciphertext, block, 0, i, i + 16);
        block = this._aes.decrypt(block);
        copyArray(block, plaintext, i);
      }
      return plaintext;
    };
    var ModeOfOperationCBC = function(key, iv) {
      if (!(this instanceof ModeOfOperationCBC)) {
        throw Error("AES must be instanitated with `new`");
      }
      this.description = "Cipher Block Chaining";
      this.name = "cbc";
      if (!iv) {
        iv = createArray(16);
      } else if (iv.length != 16) {
        throw new Error("invalid initialation vector size (must be 16 bytes)");
      }
      this._lastCipherblock = coerceArray(iv, true);
      this._aes = new AES(key);
    };
    ModeOfOperationCBC.prototype.encrypt = function(plaintext) {
      plaintext = coerceArray(plaintext);
      if (plaintext.length % 16 !== 0) {
        throw new Error("invalid plaintext size (must be multiple of 16 bytes)");
      }
      var ciphertext = createArray(plaintext.length);
      var block = createArray(16);
      for (var i = 0;i < plaintext.length; i += 16) {
        copyArray(plaintext, block, 0, i, i + 16);
        for (var j = 0;j < 16; j++) {
          block[j] ^= this._lastCipherblock[j];
        }
        this._lastCipherblock = this._aes.encrypt(block);
        copyArray(this._lastCipherblock, ciphertext, i);
      }
      return ciphertext;
    };
    ModeOfOperationCBC.prototype.decrypt = function(ciphertext) {
      ciphertext = coerceArray(ciphertext);
      if (ciphertext.length % 16 !== 0) {
        throw new Error("invalid ciphertext size (must be multiple of 16 bytes)");
      }
      var plaintext = createArray(ciphertext.length);
      var block = createArray(16);
      for (var i = 0;i < ciphertext.length; i += 16) {
        copyArray(ciphertext, block, 0, i, i + 16);
        block = this._aes.decrypt(block);
        for (var j = 0;j < 16; j++) {
          plaintext[i + j] = block[j] ^ this._lastCipherblock[j];
        }
        copyArray(ciphertext, this._lastCipherblock, 0, i, i + 16);
      }
      return plaintext;
    };
    var ModeOfOperationCFB = function(key, iv, segmentSize) {
      if (!(this instanceof ModeOfOperationCFB)) {
        throw Error("AES must be instanitated with `new`");
      }
      this.description = "Cipher Feedback";
      this.name = "cfb";
      if (!iv) {
        iv = createArray(16);
      } else if (iv.length != 16) {
        throw new Error("invalid initialation vector size (must be 16 size)");
      }
      if (!segmentSize) {
        segmentSize = 1;
      }
      this.segmentSize = segmentSize;
      this._shiftRegister = coerceArray(iv, true);
      this._aes = new AES(key);
    };
    ModeOfOperationCFB.prototype.encrypt = function(plaintext) {
      if (plaintext.length % this.segmentSize != 0) {
        throw new Error("invalid plaintext size (must be segmentSize bytes)");
      }
      var encrypted = coerceArray(plaintext, true);
      var xorSegment;
      for (var i = 0;i < encrypted.length; i += this.segmentSize) {
        xorSegment = this._aes.encrypt(this._shiftRegister);
        for (var j = 0;j < this.segmentSize; j++) {
          encrypted[i + j] ^= xorSegment[j];
        }
        copyArray(this._shiftRegister, this._shiftRegister, 0, this.segmentSize);
        copyArray(encrypted, this._shiftRegister, 16 - this.segmentSize, i, i + this.segmentSize);
      }
      return encrypted;
    };
    ModeOfOperationCFB.prototype.decrypt = function(ciphertext) {
      if (ciphertext.length % this.segmentSize != 0) {
        throw new Error("invalid ciphertext size (must be segmentSize bytes)");
      }
      var plaintext = coerceArray(ciphertext, true);
      var xorSegment;
      for (var i = 0;i < plaintext.length; i += this.segmentSize) {
        xorSegment = this._aes.encrypt(this._shiftRegister);
        for (var j = 0;j < this.segmentSize; j++) {
          plaintext[i + j] ^= xorSegment[j];
        }
        copyArray(this._shiftRegister, this._shiftRegister, 0, this.segmentSize);
        copyArray(ciphertext, this._shiftRegister, 16 - this.segmentSize, i, i + this.segmentSize);
      }
      return plaintext;
    };
    var ModeOfOperationOFB = function(key, iv) {
      if (!(this instanceof ModeOfOperationOFB)) {
        throw Error("AES must be instanitated with `new`");
      }
      this.description = "Output Feedback";
      this.name = "ofb";
      if (!iv) {
        iv = createArray(16);
      } else if (iv.length != 16) {
        throw new Error("invalid initialation vector size (must be 16 bytes)");
      }
      this._lastPrecipher = coerceArray(iv, true);
      this._lastPrecipherIndex = 16;
      this._aes = new AES(key);
    };
    ModeOfOperationOFB.prototype.encrypt = function(plaintext) {
      var encrypted = coerceArray(plaintext, true);
      for (var i = 0;i < encrypted.length; i++) {
        if (this._lastPrecipherIndex === 16) {
          this._lastPrecipher = this._aes.encrypt(this._lastPrecipher);
          this._lastPrecipherIndex = 0;
        }
        encrypted[i] ^= this._lastPrecipher[this._lastPrecipherIndex++];
      }
      return encrypted;
    };
    ModeOfOperationOFB.prototype.decrypt = ModeOfOperationOFB.prototype.encrypt;
    var Counter = function(initialValue) {
      if (!(this instanceof Counter)) {
        throw Error("Counter must be instanitated with `new`");
      }
      if (initialValue !== 0 && !initialValue) {
        initialValue = 1;
      }
      if (typeof initialValue === "number") {
        this._counter = createArray(16);
        this.setValue(initialValue);
      } else {
        this.setBytes(initialValue);
      }
    };
    Counter.prototype.setValue = function(value) {
      if (typeof value !== "number" || parseInt(value) != value) {
        throw new Error("invalid counter value (must be an integer)");
      }
      if (value > Number.MAX_SAFE_INTEGER) {
        throw new Error("integer value out of safe range");
      }
      for (var index = 15;index >= 0; --index) {
        this._counter[index] = value % 256;
        value = parseInt(value / 256);
      }
    };
    Counter.prototype.setBytes = function(bytes) {
      bytes = coerceArray(bytes, true);
      if (bytes.length != 16) {
        throw new Error("invalid counter bytes size (must be 16 bytes)");
      }
      this._counter = bytes;
    };
    Counter.prototype.increment = function() {
      for (var i = 15;i >= 0; i--) {
        if (this._counter[i] === 255) {
          this._counter[i] = 0;
        } else {
          this._counter[i]++;
          break;
        }
      }
    };
    var ModeOfOperationCTR = function(key, counter) {
      if (!(this instanceof ModeOfOperationCTR)) {
        throw Error("AES must be instanitated with `new`");
      }
      this.description = "Counter";
      this.name = "ctr";
      if (!(counter instanceof Counter)) {
        counter = new Counter(counter);
      }
      this._counter = counter;
      this._remainingCounter = null;
      this._remainingCounterIndex = 16;
      this._aes = new AES(key);
    };
    ModeOfOperationCTR.prototype.encrypt = function(plaintext) {
      var encrypted = coerceArray(plaintext, true);
      for (var i = 0;i < encrypted.length; i++) {
        if (this._remainingCounterIndex === 16) {
          this._remainingCounter = this._aes.encrypt(this._counter._counter);
          this._remainingCounterIndex = 0;
          this._counter.increment();
        }
        encrypted[i] ^= this._remainingCounter[this._remainingCounterIndex++];
      }
      return encrypted;
    };
    ModeOfOperationCTR.prototype.decrypt = ModeOfOperationCTR.prototype.encrypt;
    function pkcs7pad(data) {
      data = coerceArray(data, true);
      var padder = 16 - data.length % 16;
      var result = createArray(data.length + padder);
      copyArray(data, result);
      for (var i = data.length;i < result.length; i++) {
        result[i] = padder;
      }
      return result;
    }
    function pkcs7strip(data) {
      data = coerceArray(data, true);
      if (data.length < 16) {
        throw new Error("PKCS#7 invalid length");
      }
      var padder = data[data.length - 1];
      if (padder > 16) {
        throw new Error("PKCS#7 padding byte out of range");
      }
      var length = data.length - padder;
      for (var i = 0;i < padder; i++) {
        if (data[length + i] !== padder) {
          throw new Error("PKCS#7 invalid padding byte");
        }
      }
      var result = createArray(length);
      copyArray(data, result, 0, 0, length);
      return result;
    }
    var aesjs = {
      AES,
      Counter,
      ModeOfOperation: {
        ecb: ModeOfOperationECB,
        cbc: ModeOfOperationCBC,
        cfb: ModeOfOperationCFB,
        ofb: ModeOfOperationOFB,
        ctr: ModeOfOperationCTR
      },
      utils: {
        hex: convertHex,
        utf8: convertUtf8
      },
      padding: {
        pkcs7: {
          pad: pkcs7pad,
          strip: pkcs7strip
        }
      },
      _arrayTest: {
        coerceArray,
        createArray,
        copyArray
      }
    };
    if (typeof exports !== "undefined") {
      module.exports = aesjs;
    } else if (typeof define === "function" && define.amd) {
      define([], function() {
        return aesjs;
      });
    } else {
      if (root.aesjs) {
        aesjs._aesjs = root.aesjs;
      }
      root.aesjs = aesjs;
    }
  })(exports);
});

// src/moyu/constants.ts
var KEY = new Uint8Array([
  21,
  119,
  58,
  92,
  103,
  14,
  45,
  31,
  23,
  103,
  42,
  19,
  155,
  103,
  82,
  87
]);
var IV = new Uint8Array([
  17,
  35,
  38,
  37,
  134,
  42,
  44,
  59,
  85,
  6,
  127,
  49,
  126,
  103,
  33,
  87
]);
var MOYU_SERVICE = "0783b03e-7735-b5a0-1760-a305d2795cb0";
var MOYU_READ_CHARACTERISTIC = "0783b03e-7735-b5a0-1760-a305d2795cb1";
var MOYU_WRITE_CHARACTERISTIC = "0783b03e-7735-b5a0-1760-a305d2795cb2";

// src/lib/bits.ts
class BitReader {
  bytes;
  limit;
  offset = 0;
  constructor(bytes, limit = bytes.length * 8) {
    this.bytes = bytes;
    this.limit = limit;
    if (!Number.isInteger(limit) || limit < 0 || limit > bytes.length * 8) {
      throw new Error("Invalid packet bit limit");
    }
  }
  get remaining() {
    return this.limit - this.offset;
  }
  read(width, little = false) {
    if (!Number.isInteger(width) || width < 0 || width > 32 || width > this.remaining) {
      throw new Error("Truncated or invalid packet field");
    }
    let value = 0;
    let consumed = 0;
    while (consumed < width) {
      const take = Math.min(width - consumed, 8 - this.offset % 8);
      const part = this.bytes[this.offset >> 3] >> 8 - this.offset % 8 - take & 2 ** take - 1;
      value += part * 2 ** (little ? consumed : width - consumed - take);
      consumed += take;
      this.offset += take;
    }
    return value;
  }
  array(count, width, little = false) {
    if (!Number.isInteger(width) || width < 1 || width > 32 || !Number.isInteger(count) || count < 0 || count * width > this.remaining) {
      throw new Error("Truncated or invalid packet array");
    }
    return Array.from({ length: count }, () => this.read(width, little));
  }
  signedMagnitude(width) {
    const sign = this.read(1);
    return (sign ? -1 : 1) * this.read(width - 1);
  }
}

class BitWriter {
  bits = [];
  write(width, value, little = false) {
    if (!Number.isInteger(width) || width < 0 || width > 32 || !Number.isInteger(value) || value < 0 || value >= 2 ** width) {
      throw new Error(`Value ${value} does not fit ${width} bits`);
    }
    let written = 0;
    while (written < width) {
      const take = Math.min(width - written, 8 - this.bits.length % 8);
      const part = Math.floor(value / 2 ** (little ? written : width - written - take)) % 2 ** take;
      for (let bit = take - 1;bit >= 0; bit--) {
        this.bits.push(part >> bit & 1);
      }
      written += take;
    }
    return this;
  }
  bytes(minLength = 0) {
    const result = new Uint8Array(Math.max(minLength, Math.ceil(this.bits.length / 8)));
    this.bits.forEach((bit, i) => {
      result[i >> 3] |= bit << 7 - i % 8;
    });
    return result;
  }
}
function dataViewBytes(view) {
  return new Uint8Array(view.buffer, view.byteOffset, view.byteLength).slice();
}
function crc16ccitt(bytes) {
  let crc = 65535;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let i = 0;i < 8; i++) {
      crc = (crc << 1 ^ (crc & 32768 ? 4129 : 0)) & 65535;
    }
  }
  return crc;
}

// src/lib/cubies.ts
var corners = [
  [8, 9, 20],
  [6, 18, 38],
  [0, 36, 47],
  [2, 45, 11],
  [29, 26, 15],
  [27, 44, 24],
  [33, 53, 42],
  [35, 17, 51]
];
var edges = [
  [5, 10],
  [7, 19],
  [3, 37],
  [1, 46],
  [32, 16],
  [28, 25],
  [30, 43],
  [34, 52],
  [23, 12],
  [21, 41],
  [50, 39],
  [48, 14]
];
var colors = "URFDLB";
function cubiesToFacelets(cp, co, ep, eo) {
  const out = [...colors].flatMap((f) => Array(9).fill(f));
  for (const [positions, pieces, orientations, mod] of [
    [corners, cp, co, 3],
    [edges, ep, eo, 2]
  ]) {
    if (pieces.length !== positions.length || orientations.length !== positions.length || new Set(pieces).size !== positions.length) {
      throw new Error("Invalid cubie permutation");
    }
    for (let i = 0;i < positions.length; i++) {
      if (!Number.isInteger(pieces[i]) || !positions[pieces[i]] || !Number.isInteger(orientations[i]) || orientations[i] < 0 || orientations[i] >= mod) {
        throw new Error("Invalid cubie data");
      }
      for (let j = 0;j < mod; j++) {
        out[positions[i][(j + orientations[i]) % mod]] = colors[Math.floor(positions[pieces[i]][j] / 9)];
      }
    }
  }
  return out.join("");
}

// src/moyu/protocol.ts
var moveName = (code, version) => {
  const face = (version === 4 ? "URFDLBMES" : "FBUDLRMES")[code >> 1];
  if (!face) {
    throw new Error("Invalid MoYu move");
  }
  return face + (code % 2 ? "'" : "");
};
function readFacelets(r) {
  const faces = Array.from({ length: 6 }, (_, face) => {
    const values = r.array(8, 3).map((value) => {
      if (value > 5) {
        throw new Error("Invalid MoYu face color");
      }
      return "FBUDLR"[value];
    });
    values.splice(4, 0, "FBUDLR"[face]);
    return values.join("");
  });
  return [2, 5, 0, 3, 4, 1].map((i) => faces[i]).join("");
}
function readInfo({ r, p, version }) {
  p.name = String.fromCharCode(...r.array(version === 4 ? 6 : 8, 8)).replace(/\0+$/, "");
  if (!/^[\x20-\x7e]+$/.test(p.name)) {
    throw new Error("Invalid MoYu device information; check MAC");
  }
  p.hardwareVersion = r.array(2, 8).join(".");
  p.firmwareVersion = r.array(2, 8).join(".");
  const [outage, gyro, calibrated, magnetic, magneticCalibrated] = r.array(5, 1);
  p.gyroEnabled = !!gyro;
  p.data = { outage, calibrated, magnetic, magneticCalibrated };
  if (version === 5) {
    p.step = r.read(8);
    p.data.formula = r.read(5);
    p.data.angle = r.read(9);
    p.data.relativeAngle = r.read(9);
  }
}
function readState({ r, p, version }) {
  if (version === 5) {
    p.facelets = readFacelets(r);
    if (p.opcode === 163 /* CubeStatus */) {
      p.step = r.read(8);
    }
    if (p.opcode === 174 /* CubeSolving */) {
      p.data.solving = !!r.read(1);
    }
  } else {
    p.battery = r.read(8);
    p.data.chargingState = r.read(8);
    p.charging = p.data.chargingState === 1;
    p.step = r.read(8);
    const ep = r.array(12, 4);
    const eo = r.array(12, 1);
    const co = r.array(8, 2);
    const cp = r.array(8, 3);
    p.facelets = cubiesToFacelets(cp, co, ep, eo);
    p.data.calibrated = !!r.read(1);
    p.data.formula = r.read(5);
    p.data.angle = r.read(9);
    p.data.relativeAngle = r.read(9);
  }
}
function readPower({ r, p }) {
  p.battery = r.read(8);
  p.data.chargingState = r.read(8);
  p.charging = p.data.chargingState === 1;
}
function readMoves({ r, p, version }) {
  const count = version === 5 && p.opcode === 165 /* CubeMove */ ? 5 : 6;
  p.durations = r.array(count, 16);
  p.step = r.read(8);
  p.moves = r.array(count, 5).map((code) => moveName(code, version));
  if (version === 5 && p.opcode === 165 /* CubeMove */) {
    p.data.adjacentFaces = r.read(6);
  }
  if (p.opcode === 166 /* CubeMoveGyro */ || version === 5 && p.opcode === 165 /* CubeMove */) {
    p.data.angle = r.read(9);
    p.data.relativeAngle = r.read(9);
  }
  if (p.opcode === 167 /* CubeMoveExtend */) {
    p.data.extendedTiming = r.read(16);
  }
}
function readHistory({ r, p, version }) {
  const count = r.read(8);
  p.step = r.read(8);
  const width = p.opcode === 168 /* CubeMoveHistory */ ? 5 : 16;
  if (count > Math.floor(r.remaining / width)) {
    throw new Error("Truncated MoYu history");
  }
  if (p.opcode === 168 /* CubeMoveHistory */) {
    p.moves = r.array(count, 5).map((code) => moveName(code, version));
  } else {
    p.durations = r.array(count, 16);
  }
}
function readOrientation({ r, p, version, bytes }) {
  let w;
  let x;
  let y;
  let z;
  if (version === 4) {
    const velocities = r.array(6, 4).map((v) => (v & 8 ? -1 : 1) * (v & 7));
    p.data.velocities = velocities;
    p.angularVelocity = {
      x: velocities[3],
      y: velocities[4],
      z: velocities[5]
    };
    p.data.firstQuaternion = Array.from({ length: 4 }, () => r.signedMagnitude(16));
    [w, x, y, z] = Array.from({ length: 4 }, () => r.signedMagnitude(16));
  } else {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    [w, x, y, z] = [1, 5, 9, 13].map((offset) => view.getInt32(offset, true) / 2 ** 30);
  }
  p.quaternion = { w, x, y: -z, z: y };
}
function readGyro({ r, p }) {
  p.data.calibrated = !!r.read(8);
  p.gyroEnabled = !!r.read(8);
}
function readAccount({ r, p }) {
  p.data.account = r.read(32);
}
function readName({ r, p }) {
  const length = r.read(8);
  if (length > 18) {
    throw new Error("Invalid MoYu name length");
  }
  p.name = String.fromCharCode(...r.array(length, 8));
}
var commonReaders = {
  [161 /* CubeInfo */]: readInfo,
  [163 /* CubeStatus */]: readState,
  [164 /* CubePower */]: readPower,
  [165 /* CubeMove */]: readMoves,
  [171 /* CubeGyroUpdate */]: readOrientation,
  [170 /* CubeBindAccount */]: readAccount
};
var readers = {
  4: {
    ...commonReaders,
    [166 /* CubeMoveGyro */]: readMoves,
    [167 /* CubeMoveExtend */]: readMoves,
    [168 /* CubeMoveHistory */]: readHistory,
    [169 /* CubeMoveTime */]: readHistory
  },
  5: {
    ...commonReaders,
    [162 /* CubeReset */]: readState,
    [174 /* CubeSolving */]: readState,
    [168 /* CubeMoveHistory */]: readMoves,
    [172 /* CubeGyroOperation */]: readGyro,
    [173 /* CubeChangeName */]: readName
  }
};
function parseMoyu(bytes, version) {
  if (bytes.length !== 20) {
    throw new Error("MoYu packets must contain 20 bytes");
  }
  const r = new BitReader(bytes);
  const opcode = r.read(8);
  const p = { opcode, data: {} };
  readers[version][opcode]?.({ r, p, version, bytes });
  if (p.battery !== undefined && p.battery > 100) {
    throw new Error("Invalid battery level");
  }
  return p;
}
function moyuCommand(opcode, ...parameters) {
  if (!Number.isInteger(opcode) || opcode < 0 || opcode > 255 || parameters.length > 19 || parameters.some((v) => !Number.isInteger(v) || v < 0 || v > 255)) {
    throw new Error("Invalid MoYu command parameters");
  }
  return Uint8Array.from([opcode, ...parameters, ...Array(19 - parameters.length).fill(0)]);
}
function moyuReset(version) {
  const writer = new BitWriter().write(8, 162 /* CubeReset */);
  if (version === 5) {
    for (let f = 0;f < 6; f++) {
      for (let i = 0;i < 8; i++) {
        writer.write(3, f);
      }
    }
  } else {
    for (let i = 0;i < 12; i++) {
      writer.write(4, i);
    }
    for (let i = 0;i < 12; i++) {
      writer.write(1, 0);
    }
    for (let i = 0;i < 8; i++) {
      writer.write(2, 0);
    }
    for (let i = 0;i < 8; i++) {
      writer.write(3, i);
    }
  }
  return writer.bytes(20);
}

// node_modules/cubing/dist/lib/cubing/chunks/chunk-3YVVF3KK.js
init_chunk_SWKNZGJF();
function combineTransformationData(definition, transformationData1, transformationData2) {
  const newTransformationData = {};
  for (const orbitDefinition of definition.orbits) {
    const orbit1 = transformationData1[orbitDefinition.orbitName];
    const orbit2 = transformationData2[orbitDefinition.orbitName];
    if (isOrbitTransformationDataIdentityUncached(orbitDefinition.numOrientations, orbit2)) {
      newTransformationData[orbitDefinition.orbitName] = orbit1;
    } else if (isOrbitTransformationDataIdentityUncached(orbitDefinition.numOrientations, orbit1)) {
      newTransformationData[orbitDefinition.orbitName] = orbit2;
    } else {
      const newPerm = new Array(orbitDefinition.numPieces);
      if (orbitDefinition.numOrientations === 1) {
        for (let idx = 0;idx < orbitDefinition.numPieces; idx++) {
          newPerm[idx] = orbit1.permutation[orbit2.permutation[idx]];
        }
        newTransformationData[orbitDefinition.orbitName] = {
          permutation: newPerm,
          orientationDelta: orbit1.orientationDelta
        };
      } else {
        const newOri = new Array(orbitDefinition.numPieces);
        for (let idx = 0;idx < orbitDefinition.numPieces; idx++) {
          newOri[idx] = (orbit1.orientationDelta[orbit2.permutation[idx]] + orbit2.orientationDelta[idx]) % orbitDefinition.numOrientations;
          newPerm[idx] = orbit1.permutation[orbit2.permutation[idx]];
        }
        newTransformationData[orbitDefinition.orbitName] = {
          permutation: newPerm,
          orientationDelta: newOri
        };
      }
    }
  }
  return newTransformationData;
}
function applyTransformationDataToKPatternData(definition, patternData, transformationData) {
  const newPatternData = {};
  for (const orbitDefinition of definition.orbits) {
    const patternOrbit = patternData[orbitDefinition.orbitName];
    const transformationOrbit = transformationData[orbitDefinition.orbitName];
    if (isOrbitTransformationDataIdentityUncached(orbitDefinition.numOrientations, transformationOrbit)) {
      newPatternData[orbitDefinition.orbitName] = patternOrbit;
    } else {
      const newPieces = new Array(orbitDefinition.numPieces);
      if (orbitDefinition.numOrientations === 1) {
        for (let idx = 0;idx < orbitDefinition.numPieces; idx++) {
          newPieces[idx] = patternOrbit.pieces[transformationOrbit.permutation[idx]];
        }
        const newOrbitData = {
          pieces: newPieces,
          orientation: patternOrbit.orientation
        };
        newPatternData[orbitDefinition.orbitName] = newOrbitData;
      } else {
        const newOrientation = new Array(orbitDefinition.numPieces);
        const newOrientationMod = patternOrbit.orientationMod ? new Array(orbitDefinition.numPieces) : undefined;
        for (let idx = 0;idx < orbitDefinition.numPieces; idx++) {
          const transformationIdx = transformationOrbit.permutation[idx];
          let mod = orbitDefinition.numOrientations;
          if (patternOrbit.orientationMod) {
            const orientationMod = patternOrbit.orientationMod[transformationIdx];
            newOrientationMod[idx] = orientationMod;
            mod = orientationMod || orbitDefinition.numOrientations;
          }
          newOrientation[idx] = (patternOrbit.orientation[transformationIdx] + transformationOrbit.orientationDelta[idx]) % mod;
          newPieces[idx] = patternOrbit.pieces[transformationIdx];
        }
        const newOrbitData = {
          pieces: newPieces,
          orientation: newOrientation
        };
        if (newOrientationMod) {
          newOrbitData.orientationMod = newOrientationMod;
        }
        newPatternData[orbitDefinition.orbitName] = newOrbitData;
      }
    }
  }
  return newPatternData;
}
var FREEZE = false;
var identityOrbitCache = /* @__PURE__ */ new Map;
function constructIdentityOrbitTransformation(numPieces) {
  const cached = identityOrbitCache.get(numPieces);
  if (cached) {
    return cached;
  }
  const newPermutation = new Array(numPieces);
  const newOrientation = new Array(numPieces);
  for (let i = 0;i < numPieces; i++) {
    newPermutation[i] = i;
    newOrientation[i] = 0;
  }
  const orbitTransformation = {
    permutation: newPermutation,
    orientationDelta: newOrientation
  };
  if (FREEZE) {
    Object.freeze(newPermutation);
    Object.freeze(newOrientation);
    Object.freeze(orbitTransformation);
  }
  identityOrbitCache.set(numPieces, orbitTransformation);
  return orbitTransformation;
}
function constructIdentityTransformationDataUncached(definition) {
  const transformation = {};
  for (const orbitDefinition of definition.orbits) {
    transformation[orbitDefinition.orbitName] = constructIdentityOrbitTransformation(orbitDefinition.numPieces);
  }
  if (FREEZE) {
    Object.freeze(transformation);
  }
  return transformation;
}
function moveToTransformationUncached(kpuzzle, move) {
  function getTransformationData(key, multiplyAmount) {
    const s = key.toString();
    const movesDef = kpuzzle.definition.moves[s];
    if (movesDef) {
      return repeatTransformationUncached(kpuzzle, movesDef, multiplyAmount);
    }
    const derivedDef = kpuzzle.definition.derivedMoves?.[s];
    if (derivedDef) {
      return repeatTransformationUncached(kpuzzle, kpuzzle.algToTransformation(derivedDef).transformationData, multiplyAmount);
    }
    return;
  }
  const data = getTransformationData(move.quantum, move.amount) ?? getTransformationData(move, 1) ?? getTransformationData(move.invert, -1);
  if (data) {
    return data;
  }
  throw new Error(`Invalid move for KPuzzle (${kpuzzle.name()}): ${move}`);
}
var KTransformation = class _KTransformation {
  constructor(kpuzzle, transformationData) {
    this.kpuzzle = kpuzzle;
    this.transformationData = transformationData;
  }
  toJSON() {
    return {
      experimentalPuzzleName: this.kpuzzle.name(),
      transformationData: this.transformationData
    };
  }
  invert() {
    return new _KTransformation(this.kpuzzle, invertTransformation(this.kpuzzle, this.transformationData));
  }
  #cachedIsIdentity;
  isIdentityTransformation() {
    return this.#cachedIsIdentity ??= this.isIdentical(this.kpuzzle.identityTransformation());
  }
  static experimentalConstructIdentity(kpuzzle) {
    const transformation = new _KTransformation(kpuzzle, constructIdentityTransformationDataUncached(kpuzzle.definition));
    transformation.#cachedIsIdentity = true;
    return transformation;
  }
  isIdentical(t2) {
    return isTransformationDataIdentical(this.kpuzzle, this.transformationData, t2.transformationData);
  }
  apply(source) {
    return this.applyTransformation(this.kpuzzle.toTransformation(source));
  }
  applyTransformation(t2) {
    if (this.kpuzzle !== t2.kpuzzle) {
      throw new Error(`Tried to apply a transformation for a KPuzzle (${t2.kpuzzle.name()}) to a different KPuzzle (${this.kpuzzle.name()}).`);
    }
    if (this.#cachedIsIdentity) {
      return new _KTransformation(this.kpuzzle, t2.transformationData);
    }
    if (t2.#cachedIsIdentity) {
      return new _KTransformation(this.kpuzzle, this.transformationData);
    }
    return new _KTransformation(this.kpuzzle, combineTransformationData(this.kpuzzle.definition, this.transformationData, t2.transformationData));
  }
  applyMove(move) {
    return this.applyTransformation(this.kpuzzle.moveToTransformation(move));
  }
  applyAlg(alg) {
    return this.applyTransformation(this.kpuzzle.algToTransformation(alg));
  }
  toKPattern() {
    return KPattern.fromTransformation(this);
  }
  repetitionOrder() {
    return transformationRepetitionOrder(this.kpuzzle.definition, this);
  }
  selfMultiply(amount) {
    return new _KTransformation(this.kpuzzle, repeatTransformationUncached(this.kpuzzle, this.transformationData, amount));
  }
};
function isOrbitTransformationDataIdentityUncached(numOrientations, orbitTransformationData) {
  if (!orbitTransformationData.permutation) {
    console.log(orbitTransformationData);
  }
  const { permutation } = orbitTransformationData;
  const numPieces = permutation.length;
  for (let idx = 0;idx < numPieces; idx++) {
    if (permutation[idx] !== idx) {
      return false;
    }
  }
  if (numOrientations > 1) {
    const { orientationDelta: orientation } = orbitTransformationData;
    for (let idx = 0;idx < numPieces; idx++) {
      if (orientation[idx] !== 0) {
        return false;
      }
    }
  }
  return true;
}
function isOrbitTransformationDataIdentical(orbitDefinition, orbitTransformationData1, orbitTransformationData2, options = {}) {
  for (let idx = 0;idx < orbitDefinition.numPieces; idx++) {
    if (!options?.ignorePieceOrientations && orbitTransformationData1.orientationDelta[idx] !== orbitTransformationData2.orientationDelta[idx]) {
      return false;
    }
    if (!options?.ignorePiecePermutation && orbitTransformationData1.permutation[idx] !== orbitTransformationData2.permutation[idx]) {
      return false;
    }
  }
  return true;
}
function isTransformationDataIdentical(kpuzzle, transformationData1, transformationData2) {
  for (const orbitDefinition of kpuzzle.definition.orbits) {
    if (!isOrbitTransformationDataIdentical(orbitDefinition, transformationData1[orbitDefinition.orbitName], transformationData2[orbitDefinition.orbitName])) {
      return false;
    }
  }
  return true;
}
function isOrbitPatternDataIdentical(orbitDefinition, orbitPatternData1, orbitPatternData2, options = {}) {
  for (let idx = 0;idx < orbitDefinition.numPieces; idx++) {
    if (!options?.ignorePieceOrientations && (orbitPatternData1.orientation[idx] !== orbitPatternData2.orientation[idx] || (orbitPatternData1.orientationMod?.[idx] ?? 0) !== (orbitPatternData2.orientationMod?.[idx] ?? 0))) {
      return false;
    }
    if (!options?.ignorePieceIndices && orbitPatternData1.pieces[idx] !== orbitPatternData2.pieces[idx]) {
      return false;
    }
  }
  return true;
}
function isPatternDataIdentical(kpuzzle, patternData1, patternData2) {
  for (const orbitDefinition of kpuzzle.definition.orbits) {
    if (!isOrbitPatternDataIdentical(orbitDefinition, patternData1[orbitDefinition.orbitName], patternData2[orbitDefinition.orbitName])) {
      return false;
    }
  }
  return true;
}
function invertTransformation(kpuzzle, transformationData) {
  const newTransformationData = {};
  for (const orbitDefinition of kpuzzle.definition.orbits) {
    const orbitTransformationData = transformationData[orbitDefinition.orbitName];
    if (isOrbitTransformationDataIdentityUncached(orbitDefinition.numOrientations, orbitTransformationData)) {
      newTransformationData[orbitDefinition.orbitName] = orbitTransformationData;
    } else if (orbitDefinition.numOrientations === 1) {
      const newPerm = new Array(orbitDefinition.numPieces);
      for (let idx = 0;idx < orbitDefinition.numPieces; idx++) {
        newPerm[orbitTransformationData.permutation[idx]] = idx;
      }
      newTransformationData[orbitDefinition.orbitName] = {
        permutation: newPerm,
        orientationDelta: orbitTransformationData.orientationDelta
      };
    } else {
      const newPerm = new Array(orbitDefinition.numPieces);
      const newOri = new Array(orbitDefinition.numPieces);
      for (let idx = 0;idx < orbitDefinition.numPieces; idx++) {
        const fromIdx = orbitTransformationData.permutation[idx];
        newPerm[fromIdx] = idx;
        newOri[fromIdx] = (orbitDefinition.numOrientations - orbitTransformationData.orientationDelta[idx] + orbitDefinition.numOrientations) % orbitDefinition.numOrientations;
      }
      newTransformationData[orbitDefinition.orbitName] = {
        permutation: newPerm,
        orientationDelta: newOri
      };
    }
  }
  return newTransformationData;
}
function repeatTransformationUncached(kpuzzle, transformationData, amount) {
  if (amount === 1) {
    return transformationData;
  }
  if (amount < 0) {
    return repeatTransformationUncached(kpuzzle, invertTransformation(kpuzzle, transformationData), -amount);
  }
  if (amount === 0) {
    const { transformationData: transformationData2 } = kpuzzle.identityTransformation();
    return transformationData2;
  }
  let halfish = transformationData;
  if (amount !== 2) {
    halfish = repeatTransformationUncached(kpuzzle, transformationData, Math.floor(amount / 2));
  }
  const twiceHalfish = combineTransformationData(kpuzzle.definition, halfish, halfish);
  if (amount % 2 === 0) {
    return twiceHalfish;
  } else {
    return combineTransformationData(kpuzzle.definition, transformationData, twiceHalfish);
  }
}
var AlgToTransformationTraversal = class extends TraversalDownUp {
  traverseAlg(alg, kpuzzle) {
    let transformation = null;
    for (const algNode of alg.childAlgNodes()) {
      if (transformation) {
        transformation = transformation.applyTransformation(this.traverseAlgNode(algNode, kpuzzle));
      } else {
        transformation = this.traverseAlgNode(algNode, kpuzzle);
      }
    }
    return transformation ?? kpuzzle.identityTransformation();
  }
  traverseGrouping(grouping, kpuzzle) {
    const algTransformation = this.traverseAlg(grouping.alg, kpuzzle);
    return new KTransformation(kpuzzle, repeatTransformationUncached(kpuzzle, algTransformation.transformationData, grouping.amount));
  }
  traverseMove(move, kpuzzle) {
    return kpuzzle.moveToTransformation(move);
  }
  traverseCommutator(commutator, kpuzzle) {
    const aTransformation = this.traverseAlg(commutator.A, kpuzzle);
    const bTransformation = this.traverseAlg(commutator.B, kpuzzle);
    return aTransformation.applyTransformation(bTransformation).applyTransformation(aTransformation.invert()).applyTransformation(bTransformation.invert());
  }
  traverseConjugate(conjugate, kpuzzle) {
    const aTransformation = this.traverseAlg(conjugate.A, kpuzzle);
    const bTransformation = this.traverseAlg(conjugate.B, kpuzzle);
    return aTransformation.applyTransformation(bTransformation).applyTransformation(aTransformation.invert());
  }
  traversePause(_, kpuzzle) {
    return kpuzzle.identityTransformation();
  }
  traverseNewline(_, kpuzzle) {
    return kpuzzle.identityTransformation();
  }
  traverseLineComment(_, kpuzzle) {
    return kpuzzle.identityTransformation();
  }
};
var algToTransformation = functionFromTraversal(AlgToTransformationTraversal);
function gcd(a, b) {
  if (b) {
    return gcd(b, a % b);
  }
  return a;
}
function transformationRepetitionOrder(definition, transformation) {
  let order = 1;
  for (const orbitDefinition of definition.orbits) {
    const transformationOrbit = transformation.transformationData[orbitDefinition.orbitName];
    const orbitPieces = new Array(orbitDefinition.numPieces);
    for (let startIdx = 0;startIdx < orbitDefinition.numPieces; startIdx++) {
      if (!orbitPieces[startIdx]) {
        let currentIdx = startIdx;
        let orientationSum = 0;
        let cycleLength = 0;
        for (;; ) {
          orbitPieces[currentIdx] = true;
          orientationSum = orientationSum + transformationOrbit.orientationDelta[currentIdx];
          cycleLength = cycleLength + 1;
          currentIdx = transformationOrbit.permutation[currentIdx];
          if (currentIdx === startIdx) {
            break;
          }
        }
        if (orientationSum !== 0) {
          cycleLength = cycleLength * orbitDefinition.numOrientations / gcd(orbitDefinition.numOrientations, Math.abs(orientationSum));
        }
        order = order * cycleLength / gcd(order, cycleLength);
      }
    }
  }
  return order;
}
var KPattern = class _KPattern {
  constructor(kpuzzle, patternData) {
    this.kpuzzle = kpuzzle;
    this.patternData = patternData;
  }
  toJSON() {
    return {
      experimentalPuzzleName: this.kpuzzle.name(),
      patternData: this.patternData
    };
  }
  static fromTransformation(transformation) {
    const newPatternData = applyTransformationDataToKPatternData(transformation.kpuzzle.definition, transformation.kpuzzle.definition.defaultPattern, transformation.transformationData);
    return new _KPattern(transformation.kpuzzle, newPatternData);
  }
  apply(source) {
    return this.applyTransformation(this.kpuzzle.toTransformation(source));
  }
  applyTransformation(transformation) {
    if (transformation.isIdentityTransformation()) {
      return new _KPattern(this.kpuzzle, this.patternData);
    }
    const newPatternData = applyTransformationDataToKPatternData(this.kpuzzle.definition, this.patternData, transformation.transformationData);
    return new _KPattern(this.kpuzzle, newPatternData);
  }
  applyMove(move) {
    return this.applyTransformation(this.kpuzzle.moveToTransformation(move));
  }
  applyAlg(alg) {
    return this.applyTransformation(this.kpuzzle.algToTransformation(alg));
  }
  isIdentical(other) {
    return isPatternDataIdentical(this.kpuzzle, this.patternData, other.patternData);
  }
  experimentalToTransformation() {
    if (!this.kpuzzle.canConvertDefaultPatternToUniqueTransformation()) {
      return null;
    }
    const transformationData = {};
    for (const [orbitName, patternOrbitData] of Object.entries(this.patternData)) {
      const transformationOrbit = {
        permutation: patternOrbitData.pieces,
        orientationDelta: patternOrbitData.orientation
      };
      transformationData[orbitName] = transformationOrbit;
    }
    return new KTransformation(this.kpuzzle, transformationData);
  }
  experimentalIsSolved(options) {
    if (!this.kpuzzle.definition.experimentalIsPatternSolved) {
      throw new Error("`KPattern.experimentalIsPatternSolved()` is not supported for this puzzle at the moment.");
    }
    return this.kpuzzle.definition.experimentalIsPatternSolved(this, options);
  }
};
var KPuzzle = class {
  constructor(definition, options) {
    this.definition = definition;
    this.experimentalPGNotation = options?.experimentalPGNotation;
  }
  experimentalPGNotation;
  #indexedOrbits;
  lookupOrbitDefinition(orbitName) {
    this.#indexedOrbits ||= (() => {
      const indexedOrbits = {};
      for (const orbitDefinition of this.definition.orbits) {
        indexedOrbits[orbitDefinition.orbitName] = orbitDefinition;
      }
      return indexedOrbits;
    })();
    return this.#indexedOrbits[orbitName];
  }
  name() {
    return this.definition.name;
  }
  identityTransformation() {
    return KTransformation.experimentalConstructIdentity(this);
  }
  #moveToTransformationDataCache = /* @__PURE__ */ new Map;
  moveToTransformation(move) {
    if (typeof move === "string") {
      move = new Move(move);
    }
    const cacheKey = move.toString();
    const cachedTransformationData = this.#moveToTransformationDataCache.get(cacheKey);
    if (cachedTransformationData) {
      return new KTransformation(this, cachedTransformationData);
    }
    if (this.experimentalPGNotation) {
      const transformationData2 = this.experimentalPGNotation.lookupMove(move);
      if (!transformationData2) {
        throw new Error(`could not map to internal move: ${move}`);
      }
      this.#moveToTransformationDataCache.set(cacheKey, transformationData2);
      return new KTransformation(this, transformationData2);
    }
    const transformationData = moveToTransformationUncached(this, move);
    this.#moveToTransformationDataCache.set(cacheKey, transformationData);
    return new KTransformation(this, transformationData);
  }
  algToTransformation(alg) {
    if (typeof alg === "string") {
      alg = new Alg(alg);
    }
    return algToTransformation(alg, this);
  }
  toTransformation(source) {
    if (typeof source === "string") {
      return this.algToTransformation(source);
    } else if (source?.is?.(Alg)) {
      return this.algToTransformation(source);
    } else if (source?.is?.(Move)) {
      return this.moveToTransformation(source);
    } else {
      return source;
    }
  }
  defaultPattern() {
    return new KPattern(this, this.definition.defaultPattern);
  }
  #cachedCanConvertDefaultPatternToUniqueTransformation;
  canConvertDefaultPatternToUniqueTransformation() {
    return this.#cachedCanConvertDefaultPatternToUniqueTransformation ??= (() => {
      for (const orbitDefinition of this.definition.orbits) {
        const pieces = new Array(orbitDefinition.numPieces).fill(false);
        for (const piece of this.definition.defaultPattern[orbitDefinition.orbitName].pieces) {
          pieces[piece] = true;
        }
        for (const piece of pieces) {
          if (!piece) {
            return false;
          }
        }
      }
      return true;
    })();
  }
};

// node_modules/cubing/dist/lib/cubing/kpuzzle/index.js
init_chunk_SWKNZGJF();

// node_modules/cubing/dist/lib/cubing/chunks/chunk-666TWRT6.js
init_chunk_SWKNZGJF();
var PLazy = class _PLazy extends Promise {
  constructor(executor) {
    super((resolve) => {
      resolve();
    });
    this._executor = executor;
  }
  static from(function_) {
    return new _PLazy((resolve) => {
      resolve(function_());
    });
  }
  static resolve(value) {
    return new _PLazy((resolve) => {
      resolve(value);
    });
  }
  static reject(error) {
    return new _PLazy((_resolve, reject) => {
      reject(error);
    });
  }
  then(onFulfilled, onRejected) {
    this._promise = this._promise || new Promise(this._executor);
    return this._promise.then(onFulfilled, onRejected);
  }
  catch(onRejected) {
    this._promise = this._promise || new Promise(this._executor);
    return this._promise.catch(onRejected);
  }
};
function from(function_) {
  return new PLazy((resolve) => {
    resolve(function_());
  });
}
var PieceAnnotation = class {
  stickerings = /* @__PURE__ */ new Map;
  constructor(kpuzzle, defaultValue) {
    for (const orbitDefinition of kpuzzle.definition.orbits) {
      this.stickerings.set(orbitDefinition.orbitName, new Array(orbitDefinition.numPieces).fill(defaultValue));
    }
  }
};
var regular = "regular";
var ignored = "ignored";
var oriented = "oriented";
var experimentalOriented2 = "experimentalOriented2";
var invisible = "invisible";
var dim = "dim";
var mystery = "mystery";
var pieceStickerings = {
  ["Regular"]: {
    facelets: [regular, regular, regular, regular, regular]
  },
  ["Ignored"]: {
    facelets: [ignored, ignored, ignored, ignored, ignored]
  },
  ["OrientationStickers"]: {
    facelets: [oriented, oriented, oriented, oriented, oriented]
  },
  ["IgnoreNonPrimary"]: {
    facelets: [regular, ignored, ignored, ignored, ignored]
  },
  ["Invisible"]: {
    facelets: [invisible, invisible, invisible, invisible, invisible]
  },
  ["PermuteNonPrimary"]: {
    facelets: [dim, regular, regular, regular, regular]
  },
  ["Dim"]: {
    facelets: [dim, dim, dim, dim, dim]
  },
  ["Ignoriented"]: {
    facelets: [dim, ignored, ignored, ignored, ignored]
  },
  ["OrientationWithoutPermutation"]: {
    facelets: [oriented, ignored, ignored, ignored, ignored]
  },
  ["ExperimentalOrientationWithoutPermutation2"]: {
    facelets: [experimentalOriented2, ignored, ignored, ignored, ignored]
  },
  ["Mystery"]: {
    facelets: [mystery, mystery, mystery, mystery, mystery]
  }
};
function getPieceStickeringMask(pieceStickering) {
  return pieceStickerings[pieceStickering];
}
var PuzzleStickering = class extends PieceAnnotation {
  constructor(kpuzzle) {
    super(kpuzzle, "Regular");
  }
  set(pieceSet, pieceStickering) {
    for (const [orbitName, pieces] of this.stickerings.entries()) {
      for (let i = 0;i < pieces.length; i++) {
        if (pieceSet.stickerings.get(orbitName)[i]) {
          pieces[i] = pieceStickering;
        }
      }
    }
    return this;
  }
  toStickeringMask() {
    const stickeringMask = { orbits: {} };
    for (const [orbitName, pieceStickerings2] of this.stickerings.entries()) {
      const pieces = [];
      const orbitStickeringMask = {
        pieces
      };
      stickeringMask.orbits[orbitName] = orbitStickeringMask;
      for (const pieceStickering of pieceStickerings2) {
        pieces.push(getPieceStickeringMask(pieceStickering));
      }
    }
    return stickeringMask;
  }
};
var StickeringManager = class {
  constructor(kpuzzle) {
    this.kpuzzle = kpuzzle;
  }
  and(pieceSets) {
    const newPieceSet = new PieceAnnotation(this.kpuzzle, false);
    for (const orbitDefinition of this.kpuzzle.definition.orbits) {
      pieceLoop:
        for (let i = 0;i < orbitDefinition.numPieces; i++) {
          newPieceSet.stickerings.get(orbitDefinition.orbitName)[i] = true;
          for (const pieceSet of pieceSets) {
            if (!pieceSet.stickerings.get(orbitDefinition.orbitName)[i]) {
              newPieceSet.stickerings.get(orbitDefinition.orbitName)[i] = false;
              continue pieceLoop;
            }
          }
        }
    }
    return newPieceSet;
  }
  or(pieceSets) {
    const newPieceSet = new PieceAnnotation(this.kpuzzle, false);
    for (const orbitDefinition of this.kpuzzle.definition.orbits) {
      pieceLoop:
        for (let i = 0;i < orbitDefinition.numPieces; i++) {
          newPieceSet.stickerings.get(orbitDefinition.orbitName)[i] = false;
          for (const pieceSet of pieceSets) {
            if (pieceSet.stickerings.get(orbitDefinition.orbitName)[i]) {
              newPieceSet.stickerings.get(orbitDefinition.orbitName)[i] = true;
              continue pieceLoop;
            }
          }
        }
    }
    return newPieceSet;
  }
  not(pieceSet) {
    const newPieceSet = new PieceAnnotation(this.kpuzzle, false);
    for (const orbitDefinition of this.kpuzzle.definition.orbits) {
      for (let i = 0;i < orbitDefinition.numPieces; i++) {
        newPieceSet.stickerings.get(orbitDefinition.orbitName)[i] = !pieceSet.stickerings.get(orbitDefinition.orbitName)[i];
      }
    }
    return newPieceSet;
  }
  all() {
    return this.and(this.moves([]));
  }
  move(moveSource) {
    const transformation = this.kpuzzle.moveToTransformation(moveSource);
    const newPieceSet = new PieceAnnotation(this.kpuzzle, false);
    for (const orbitDefinition of this.kpuzzle.definition.orbits) {
      for (let i = 0;i < orbitDefinition.numPieces; i++) {
        if (transformation.transformationData[orbitDefinition.orbitName].permutation[i] !== i || transformation.transformationData[orbitDefinition.orbitName].orientationDelta[i] !== 0) {
          newPieceSet.stickerings.get(orbitDefinition.orbitName)[i] = true;
        }
      }
    }
    return newPieceSet;
  }
  moves(moveSources) {
    return moveSources.map((moveSource) => this.move(moveSource));
  }
  orbits(orbitNames) {
    const pieceSet = new PieceAnnotation(this.kpuzzle, false);
    for (const orbitName of orbitNames) {
      pieceSet.stickerings.get(orbitName).fill(true);
    }
    return pieceSet;
  }
  orbitPrefix(orbitPrefix) {
    const pieceSet = new PieceAnnotation(this.kpuzzle, false);
    for (const orbitDefinition of this.kpuzzle.definition.orbits) {
      if (orbitDefinition.orbitName.startsWith(orbitPrefix)) {
        pieceSet.stickerings.get(orbitDefinition.orbitName).fill(true);
      }
    }
    return pieceSet;
  }
};
var LL = "Last Layer";
var LS = "Last Slot";
var megaAnd3x3x3LL = {
  "3x3x3": LL,
  megaminx: LL
};
var megaAnd3x3x3LS = {
  "3x3x3": LS,
  megaminx: LS
};
var experimentalStickerings = {
  full: { groups: { "3x3x3": "Stickering", megaminx: "Stickering" } },
  OLL: { groups: megaAnd3x3x3LL },
  PLL: { groups: megaAnd3x3x3LL },
  LL: { groups: megaAnd3x3x3LL },
  EOLL: { groups: megaAnd3x3x3LL },
  COLL: { groups: megaAnd3x3x3LL },
  OCLL: { groups: megaAnd3x3x3LL },
  CPLL: { groups: megaAnd3x3x3LL },
  CLL: { groups: megaAnd3x3x3LL },
  EPLL: { groups: megaAnd3x3x3LL },
  ELL: { groups: megaAnd3x3x3LL },
  ZBLL: { groups: megaAnd3x3x3LL },
  LS: { groups: megaAnd3x3x3LS },
  LSOLL: { groups: megaAnd3x3x3LS },
  LSOCLL: { groups: megaAnd3x3x3LS },
  ELS: { groups: megaAnd3x3x3LS },
  CLS: { groups: megaAnd3x3x3LS },
  ZBLS: { groups: megaAnd3x3x3LS },
  VLS: { groups: megaAnd3x3x3LS },
  WVLS: { groups: megaAnd3x3x3LS },
  F2L: { groups: { "3x3x3": "CFOP (Fridrich)" } },
  Daisy: { groups: { "3x3x3": "CFOP (Fridrich)" } },
  Cross: { groups: { "3x3x3": "CFOP (Fridrich)" } },
  EO: { groups: { "3x3x3": "ZZ" } },
  EOline: { groups: { "3x3x3": "ZZ" } },
  EOcross: { groups: { "3x3x3": "ZZ" } },
  FirstBlock: { groups: { "3x3x3": "Roux" } },
  SecondBlock: { groups: { "3x3x3": "Roux" } },
  CMLL: { groups: { "3x3x3": "Roux" } },
  L10P: { groups: { "3x3x3": "Roux" } },
  L6E: { groups: { "3x3x3": "Roux" } },
  L6EO: { groups: { "3x3x3": "Roux" } },
  "2x2x2": { groups: { "3x3x3": "Petrus" } },
  "2x2x3": { groups: { "3x3x3": "Petrus" } },
  EODF: { groups: { "3x3x3": "Nautilus" } },
  G1: { groups: { "3x3x3": "FMC" } },
  L2C: {
    groups: {
      "4x4x4": "Reduction",
      "5x5x5": "Reduction",
      "6x6x6": "Reduction"
    }
  },
  PBL: {
    groups: {
      "2x2x2": "Ortega"
    }
  },
  "Void Cube": { groups: { "3x3x3": "Miscellaneous" } },
  invisible: { groups: { "3x3x3": "Miscellaneous" } },
  picture: { groups: { "3x3x3": "Miscellaneous" } },
  "centers-only": { groups: { "3x3x3": "Miscellaneous" } },
  "opposite-centers": { groups: { "4x4x4": "Reduction" } },
  "experimental-centers-U": {},
  "experimental-centers-U-D": {},
  "experimental-centers-U-L-D": {},
  "experimental-centers-U-L-B-D": {},
  "experimental-centers": {},
  "experimental-fto-fc": { groups: { fto: "Bencisco" } },
  "experimental-fto-f2t": { groups: { fto: "Bencisco" } },
  "experimental-fto-sc": { groups: { fto: "Bencisco" } },
  "experimental-fto-l2c": { groups: { fto: "Bencisco" } },
  "experimental-fto-lbt": { groups: { fto: "Bencisco" } },
  "experimental-fto-l3t": { groups: { fto: "Bencisco" } }
};
async function cubeLikeStickeringMask(puzzleLoader, stickering) {
  return (await cubeLikePuzzleStickering(puzzleLoader, stickering)).toStickeringMask();
}
async function cubeLikePuzzleStickering(puzzleLoader, stickering) {
  const kpuzzle = await puzzleLoader.kpuzzle();
  const puzzleStickering = new PuzzleStickering(kpuzzle);
  const m = new StickeringManager(kpuzzle);
  const LL2 = () => m.move("U");
  const orUD = () => m.or(m.moves(["U", "D"]));
  const orLR = () => m.or(m.moves(["L", "R"]));
  const M = () => m.not(orLR());
  const F2L = () => m.not(LL2());
  const CENTERS = () => m.orbitPrefix("CENTER");
  const CENTER = (faceMove) => m.and([m.move(faceMove), CENTERS()]);
  const EDGES = () => m.orbitPrefix("EDGE");
  const EDGE = (faceMoves) => m.and([m.and(m.moves(faceMoves)), EDGES()]);
  const CORNERS = () => m.or([
    m.orbitPrefix("CORNER"),
    m.orbitPrefix("C4RNER"),
    m.orbitPrefix("C5RNER")
  ]);
  const L6E = () => m.or([M(), m.and([LL2(), EDGES()])]);
  const centerLL = () => m.and([LL2(), CENTERS()]);
  const edgeFR = () => m.and([m.and(m.moves(["F", "R"])), EDGES()]);
  const cornerDFR = () => m.and([m.and(m.moves(["F", "R"])), CORNERS(), m.not(LL2())]);
  const slotFR = () => m.or([cornerDFR(), edgeFR()]);
  function dimF2L() {
    puzzleStickering.set(F2L(), "Dim");
  }
  function setPLL() {
    puzzleStickering.set(LL2(), "PermuteNonPrimary");
    puzzleStickering.set(centerLL(), "Dim");
  }
  function setOLL() {
    puzzleStickering.set(LL2(), "IgnoreNonPrimary");
    puzzleStickering.set(centerLL(), "Regular");
  }
  function dimOLL() {
    puzzleStickering.set(LL2(), "Ignoriented");
    puzzleStickering.set(centerLL(), "Dim");
  }
  switch (stickering) {
    case "full":
      break;
    case "PLL": {
      dimF2L();
      setPLL();
      break;
    }
    case "CLS": {
      dimF2L();
      puzzleStickering.set(cornerDFR(), "Regular");
      puzzleStickering.set(LL2(), "Ignoriented");
      puzzleStickering.set(m.and([LL2(), CENTERS()]), "Dim");
      puzzleStickering.set(m.and([LL2(), CORNERS()]), "IgnoreNonPrimary");
      break;
    }
    case "OLL": {
      dimF2L();
      setOLL();
      break;
    }
    case "EOLL": {
      dimF2L();
      setOLL();
      puzzleStickering.set(m.and([LL2(), CORNERS()]), "Ignored");
      break;
    }
    case "COLL": {
      dimF2L();
      puzzleStickering.set(m.and([LL2(), EDGES()]), "Ignoriented");
      puzzleStickering.set(m.and([LL2(), CENTERS()]), "Dim");
      puzzleStickering.set(m.and([LL2(), CORNERS()]), "Regular");
      break;
    }
    case "OCLL": {
      dimF2L();
      dimOLL();
      puzzleStickering.set(m.and([LL2(), CORNERS()]), "IgnoreNonPrimary");
      break;
    }
    case "CPLL": {
      dimF2L();
      puzzleStickering.set(m.and([CORNERS(), LL2()]), "PermuteNonPrimary");
      puzzleStickering.set(m.and([m.not(CORNERS()), LL2()]), "Dim");
      break;
    }
    case "CLL": {
      dimF2L();
      puzzleStickering.set(m.not(m.and([CORNERS(), LL2()])), "Dim");
      break;
    }
    case "EPLL": {
      dimF2L();
      puzzleStickering.set(LL2(), "Dim");
      puzzleStickering.set(m.and([LL2(), EDGES()]), "PermuteNonPrimary");
      break;
    }
    case "ELL": {
      dimF2L();
      puzzleStickering.set(LL2(), "Dim");
      puzzleStickering.set(m.and([LL2(), EDGES()]), "Regular");
      break;
    }
    case "ELS": {
      dimF2L();
      setOLL();
      puzzleStickering.set(m.and([LL2(), CORNERS()]), "Ignored");
      puzzleStickering.set(edgeFR(), "Regular");
      puzzleStickering.set(cornerDFR(), "Ignored");
      break;
    }
    case "LL": {
      dimF2L();
      break;
    }
    case "F2L": {
      puzzleStickering.set(LL2(), "Ignored");
      break;
    }
    case "ZBLL": {
      dimF2L();
      puzzleStickering.set(LL2(), "PermuteNonPrimary");
      puzzleStickering.set(centerLL(), "Dim");
      puzzleStickering.set(m.and([LL2(), CORNERS()]), "Regular");
      break;
    }
    case "ZBLS": {
      dimF2L();
      puzzleStickering.set(slotFR(), "Regular");
      setOLL();
      puzzleStickering.set(m.and([LL2(), CORNERS()]), "Ignored");
      break;
    }
    case "VLS": {
      dimF2L();
      puzzleStickering.set(slotFR(), "Regular");
      setOLL();
      break;
    }
    case "WVLS": {
      dimF2L();
      puzzleStickering.set(slotFR(), "Regular");
      puzzleStickering.set(m.and([LL2(), EDGES()]), "Ignoriented");
      puzzleStickering.set(m.and([LL2(), CENTERS()]), "Dim");
      puzzleStickering.set(m.and([LL2(), CORNERS()]), "IgnoreNonPrimary");
      break;
    }
    case "LS": {
      dimF2L();
      puzzleStickering.set(slotFR(), "Regular");
      puzzleStickering.set(LL2(), "Ignored");
      puzzleStickering.set(centerLL(), "Dim");
      break;
    }
    case "LSOLL": {
      dimF2L();
      setOLL();
      puzzleStickering.set(slotFR(), "Regular");
      break;
    }
    case "LSOCLL": {
      dimF2L();
      dimOLL();
      puzzleStickering.set(m.and([LL2(), CORNERS()]), "IgnoreNonPrimary");
      puzzleStickering.set(slotFR(), "Regular");
      break;
    }
    case "EO": {
      puzzleStickering.set(CORNERS(), "Ignored");
      puzzleStickering.set(EDGES(), "OrientationWithoutPermutation");
      break;
    }
    case "EOline": {
      puzzleStickering.set(CORNERS(), "Ignored");
      puzzleStickering.set(EDGES(), "OrientationWithoutPermutation");
      puzzleStickering.set(m.and(m.moves(["D", "M"])), "Regular");
      break;
    }
    case "EOcross": {
      puzzleStickering.set(EDGES(), "OrientationWithoutPermutation");
      puzzleStickering.set(m.move("D"), "Regular");
      puzzleStickering.set(CORNERS(), "Ignored");
      break;
    }
    case "CMLL": {
      puzzleStickering.set(F2L(), "Dim");
      puzzleStickering.set(L6E(), "Ignored");
      puzzleStickering.set(m.and([LL2(), CORNERS()]), "Regular");
      break;
    }
    case "L10P": {
      puzzleStickering.set(m.not(L6E()), "Dim");
      puzzleStickering.set(m.and([CORNERS(), LL2()]), "Regular");
      break;
    }
    case "L6E": {
      puzzleStickering.set(m.not(L6E()), "Dim");
      break;
    }
    case "L6EO": {
      puzzleStickering.set(m.not(L6E()), "Dim");
      puzzleStickering.set(L6E(), "ExperimentalOrientationWithoutPermutation2");
      puzzleStickering.set(m.and([CENTERS(), orUD()]), "ExperimentalOrientationWithoutPermutation2");
      puzzleStickering.set(m.and([m.move("M"), m.move("E")]), "Ignored");
      break;
    }
    case "Daisy": {
      puzzleStickering.set(m.all(), "Ignored");
      puzzleStickering.set(CENTERS(), "Dim");
      puzzleStickering.set(m.and([m.move("D"), CENTERS()]), "Regular");
      puzzleStickering.set(m.and([m.move("U"), EDGES()]), "IgnoreNonPrimary");
      break;
    }
    case "Cross": {
      puzzleStickering.set(m.all(), "Ignored");
      puzzleStickering.set(CENTERS(), "Dim");
      puzzleStickering.set(m.and([m.move("D"), CENTERS()]), "Regular");
      puzzleStickering.set(m.and([m.move("D"), EDGES()]), "Regular");
      break;
    }
    case "2x2x2": {
      puzzleStickering.set(m.or(m.moves(["U", "F", "R"])), "Ignored");
      puzzleStickering.set(m.and([m.or(m.moves(["U", "F", "R"])), CENTERS()]), "Dim");
      break;
    }
    case "2x2x3": {
      puzzleStickering.set(m.all(), "Dim");
      puzzleStickering.set(m.or(m.moves(["U", "F", "R"])), "Ignored");
      puzzleStickering.set(m.and([m.or(m.moves(["U", "F", "R"])), CENTERS()]), "Dim");
      puzzleStickering.set(m.and([m.move("F"), m.not(m.or(m.moves(["U", "R"])))]), "Regular");
      break;
    }
    case "G1": {
      puzzleStickering.set(m.all(), "ExperimentalOrientationWithoutPermutation2");
      puzzleStickering.set(m.or(m.moves(["E"])), "OrientationWithoutPermutation");
      puzzleStickering.set(m.and(m.moves(["E", "S"])), "Ignored");
      break;
    }
    case "L2C": {
      puzzleStickering.set(m.or(m.moves(["L", "R", "B", "D"])), "Dim");
      puzzleStickering.set(m.not(CENTERS()), "Ignored");
      break;
    }
    case "PBL": {
      puzzleStickering.set(m.all(), "Ignored");
      puzzleStickering.set(m.or(m.moves(["U", "D"])), "PermuteNonPrimary");
      break;
    }
    case "FirstBlock": {
      puzzleStickering.set(m.not(m.and([m.and(m.moves(["L"])), m.not(LL2())])), "Ignored");
      puzzleStickering.set(CENTER("R"), "Dim");
      break;
    }
    case "SecondBlock": {
      puzzleStickering.set(m.not(m.and([m.and(m.moves(["L"])), m.not(LL2())])), "Ignored");
      puzzleStickering.set(m.and([m.and(m.moves(["L"])), m.not(LL2())]), "Dim");
      puzzleStickering.set(m.and([m.and(m.moves(["R"])), m.not(LL2())]), "Regular");
      break;
    }
    case "EODF": {
      dimF2L();
      puzzleStickering.set(m.or([cornerDFR(), m.and([LL2(), CORNERS()])]), "Ignored");
      puzzleStickering.set(m.or([m.and([LL2(), EDGES()]), edgeFR()]), "OrientationWithoutPermutation");
      puzzleStickering.set(EDGE(["D", "F"]), "Regular");
      puzzleStickering.set(CENTER("F"), "Regular");
      break;
    }
    case "Void Cube": {
      puzzleStickering.set(CENTERS(), "Invisible");
      break;
    }
    case "picture":
    case "invisible": {
      puzzleStickering.set(m.all(), "Invisible");
      break;
    }
    case "centers-only": {
      puzzleStickering.set(m.not(CENTERS()), "Ignored");
      break;
    }
    case "opposite-centers": {
      puzzleStickering.set(m.not(m.and([CENTERS(), m.or(m.moves(["U", "D"]))])), "Ignored");
      break;
    }
    default:
      console.warn(`Unsupported stickering for ${puzzleLoader.id}: ${stickering}. Setting all pieces to dim.`);
      puzzleStickering.set(m.and(m.moves([])), "Dim");
  }
  return puzzleStickering;
}
async function cubeLikeStickeringList(puzzleID, options) {
  const stickerings = [];
  const stickeringsFallback = [];
  for (const [name, info] of Object.entries(experimentalStickerings)) {
    if (info.groups) {
      if (puzzleID in info.groups) {
        stickerings.push(name);
      } else if (options?.use3x3x3Fallbacks && "3x3x3" in info.groups) {
        stickeringsFallback.push(name);
      }
    }
  }
  return stickerings.concat(stickeringsFallback);
}
function getCached(getValue) {
  let cachedPromise = null;
  return () => {
    return cachedPromise ??= getValue();
  };
}
async function asyncGetPuzzleGeometry(puzzleName) {
  const puzzleGeometry = await Promise.resolve().then(() => (init_puzzle_geometry(), exports_puzzle_geometry));
  return puzzleGeometry.getPuzzleGeometryByName(puzzleName, {
    allMoves: true,
    orientCenters: true,
    addRotations: true
  });
}
async function asyncGetBasePuzzleGeometry(puzzleName) {
  const puzzleGeometry = await Promise.resolve().then(() => (init_puzzle_geometry(), exports_puzzle_geometry));
  return puzzleGeometry.getPuzzleGeometryByName(puzzleName);
}
async function asyncGetKPuzzle(pgPromise, puzzleName, setOrientationModTo1ForPiecesOfOrbits) {
  const pg = await pgPromise;
  const kpuzzleDefinition = pg.getKPuzzleDefinition(true);
  kpuzzleDefinition.name = puzzleName;
  const puzzleGeometry = await Promise.resolve().then(() => (init_puzzle_geometry(), exports_puzzle_geometry));
  const pgNotation = new puzzleGeometry.ExperimentalPGNotation(pg, pg.getOrbitsDef(true));
  if (setOrientationModTo1ForPiecesOfOrbits) {
    const setOrientationModTo1ForPiecesOfOrbitsSet = new Set(setOrientationModTo1ForPiecesOfOrbits);
    for (const [orbitName, orbitData] of Object.entries(kpuzzleDefinition.defaultPattern)) {
      if (setOrientationModTo1ForPiecesOfOrbitsSet.has(orbitName)) {
        orbitData.orientationMod = new Array(orbitData.pieces.length).fill(1);
      }
    }
  }
  return new KPuzzle(pgNotation.remapKPuzzleDefinition(kpuzzleDefinition), {
    experimentalPGNotation: pgNotation
  });
}
var PGPuzzleLoader = class {
  pgId;
  id;
  fullName;
  inventedBy;
  inventionYear;
  #setOrientationModTo1ForPiecesOfOrbits;
  constructor(info) {
    this.pgId = info.pgID;
    this.id = info.id;
    this.fullName = info.fullName;
    this.inventedBy = info.inventedBy;
    this.inventionYear = info.inventionYear;
    this.#setOrientationModTo1ForPiecesOfOrbits = info.setOrientationModTo1ForPiecesOfOrbits;
  }
  #cachedPG;
  pg() {
    return this.#cachedPG ??= asyncGetPuzzleGeometry(this.pgId ?? this.id);
  }
  #cachedBasePG;
  basePG() {
    return this.#cachedBasePG ??= asyncGetBasePuzzleGeometry(this.pgId ?? this.id);
  }
  #cachedKPuzzle;
  kpuzzle() {
    return this.#cachedKPuzzle ??= asyncGetKPuzzle(this.pg(), this.id, this.#setOrientationModTo1ForPiecesOfOrbits);
  }
  #cachedSVG;
  svg() {
    return this.#cachedSVG ??= (async () => (await this.pg()).generatesvg())();
  }
  puzzleSpecificSimplifyOptionsPromise = puzzleSpecificSimplifyOptionsPromise(this.kpuzzle.bind(this));
};
var CubePGPuzzleLoader = class extends PGPuzzleLoader {
  stickeringMask(stickering) {
    return cubeLikeStickeringMask(this, stickering);
  }
  stickerings = () => cubeLikeStickeringList(this.id, { use3x3x3Fallbacks: true });
};
function puzzleSpecificSimplifyOptionsPromise(kpuzzlePromiseFn) {
  return new PLazy(async (resolve) => {
    const kpuzzle = await kpuzzlePromiseFn();
    resolve({
      quantumMoveOrder: (m) => {
        return kpuzzle.moveToTransformation(new Move(m)).repetitionOrder();
      }
    });
  });
}
var cube3x3x3KPuzzleDefinition = {
  name: "3x3x3",
  orbits: [
    { orbitName: "EDGES", numPieces: 12, numOrientations: 2 },
    { orbitName: "CORNERS", numPieces: 8, numOrientations: 3 },
    { orbitName: "CENTERS", numPieces: 6, numOrientations: 4 }
  ],
  defaultPattern: {
    EDGES: {
      pieces: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      orientation: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    },
    CORNERS: {
      pieces: [0, 1, 2, 3, 4, 5, 6, 7],
      orientation: [0, 0, 0, 0, 0, 0, 0, 0]
    },
    CENTERS: {
      pieces: [0, 1, 2, 3, 4, 5],
      orientation: [0, 0, 0, 0, 0, 0],
      orientationMod: [1, 1, 1, 1, 1, 1]
    }
  },
  moves: {
    U: {
      EDGES: {
        permutation: [1, 2, 3, 0, 4, 5, 6, 7, 8, 9, 10, 11],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      },
      CORNERS: {
        permutation: [1, 2, 3, 0, 4, 5, 6, 7],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0]
      },
      CENTERS: {
        permutation: [0, 1, 2, 3, 4, 5],
        orientationDelta: [1, 0, 0, 0, 0, 0]
      }
    },
    y: {
      EDGES: {
        permutation: [1, 2, 3, 0, 5, 6, 7, 4, 10, 8, 11, 9],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1]
      },
      CORNERS: {
        permutation: [1, 2, 3, 0, 7, 4, 5, 6],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0]
      },
      CENTERS: {
        permutation: [0, 2, 3, 4, 1, 5],
        orientationDelta: [1, 0, 0, 0, 0, 3]
      }
    },
    x: {
      EDGES: {
        permutation: [4, 8, 0, 9, 6, 10, 2, 11, 5, 7, 1, 3],
        orientationDelta: [1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0]
      },
      CORNERS: {
        permutation: [4, 0, 3, 5, 7, 6, 2, 1],
        orientationDelta: [2, 1, 2, 1, 1, 2, 1, 2]
      },
      CENTERS: {
        permutation: [2, 1, 5, 3, 0, 4],
        orientationDelta: [0, 3, 0, 1, 2, 2]
      }
    },
    L: {
      EDGES: {
        permutation: [0, 1, 2, 11, 4, 5, 6, 9, 8, 3, 10, 7],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      },
      CORNERS: {
        permutation: [0, 1, 6, 2, 4, 3, 5, 7],
        orientationDelta: [0, 0, 2, 1, 0, 2, 1, 0]
      },
      CENTERS: {
        permutation: [0, 1, 2, 3, 4, 5],
        orientationDelta: [0, 1, 0, 0, 0, 0]
      }
    },
    F: {
      EDGES: {
        permutation: [9, 1, 2, 3, 8, 5, 6, 7, 0, 4, 10, 11],
        orientationDelta: [1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0]
      },
      CORNERS: {
        permutation: [3, 1, 2, 5, 0, 4, 6, 7],
        orientationDelta: [1, 0, 0, 2, 2, 1, 0, 0]
      },
      CENTERS: {
        permutation: [0, 1, 2, 3, 4, 5],
        orientationDelta: [0, 0, 1, 0, 0, 0]
      }
    },
    R: {
      EDGES: {
        permutation: [0, 8, 2, 3, 4, 10, 6, 7, 5, 9, 1, 11],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      },
      CORNERS: {
        permutation: [4, 0, 2, 3, 7, 5, 6, 1],
        orientationDelta: [2, 1, 0, 0, 1, 0, 0, 2]
      },
      CENTERS: {
        permutation: [0, 1, 2, 3, 4, 5],
        orientationDelta: [0, 0, 0, 1, 0, 0]
      }
    },
    B: {
      EDGES: {
        permutation: [0, 1, 10, 3, 4, 5, 11, 7, 8, 9, 6, 2],
        orientationDelta: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1]
      },
      CORNERS: {
        permutation: [0, 7, 1, 3, 4, 5, 2, 6],
        orientationDelta: [0, 2, 1, 0, 0, 0, 2, 1]
      },
      CENTERS: {
        permutation: [0, 1, 2, 3, 4, 5],
        orientationDelta: [0, 0, 0, 0, 1, 0]
      }
    },
    D: {
      EDGES: {
        permutation: [0, 1, 2, 3, 7, 4, 5, 6, 8, 9, 10, 11],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      },
      CORNERS: {
        permutation: [0, 1, 2, 3, 5, 6, 7, 4],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0]
      },
      CENTERS: {
        permutation: [0, 1, 2, 3, 4, 5],
        orientationDelta: [0, 0, 0, 0, 0, 1]
      }
    },
    z: {
      EDGES: {
        permutation: [9, 3, 11, 7, 8, 1, 10, 5, 0, 4, 2, 6],
        orientationDelta: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
      },
      CORNERS: {
        permutation: [3, 2, 6, 5, 0, 4, 7, 1],
        orientationDelta: [1, 2, 1, 2, 2, 1, 2, 1]
      },
      CENTERS: {
        permutation: [1, 5, 2, 0, 4, 3],
        orientationDelta: [1, 1, 1, 1, 3, 1]
      }
    },
    M: {
      EDGES: {
        permutation: [2, 1, 6, 3, 0, 5, 4, 7, 8, 9, 10, 11],
        orientationDelta: [1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0]
      },
      CORNERS: {
        permutation: [0, 1, 2, 3, 4, 5, 6, 7],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0]
      },
      CENTERS: {
        permutation: [4, 1, 0, 3, 5, 2],
        orientationDelta: [2, 0, 0, 0, 2, 0]
      }
    },
    E: {
      EDGES: {
        permutation: [0, 1, 2, 3, 4, 5, 6, 7, 9, 11, 8, 10],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1]
      },
      CORNERS: {
        permutation: [0, 1, 2, 3, 4, 5, 6, 7],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0]
      },
      CENTERS: {
        permutation: [0, 4, 1, 2, 3, 5],
        orientationDelta: [0, 0, 0, 0, 0, 0]
      }
    },
    S: {
      EDGES: {
        permutation: [0, 3, 2, 7, 4, 1, 6, 5, 8, 9, 10, 11],
        orientationDelta: [0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0]
      },
      CORNERS: {
        permutation: [0, 1, 2, 3, 4, 5, 6, 7],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0]
      },
      CENTERS: {
        permutation: [1, 5, 2, 0, 4, 3],
        orientationDelta: [1, 1, 0, 1, 0, 1]
      }
    },
    u: {
      EDGES: {
        permutation: [1, 2, 3, 0, 4, 5, 6, 7, 10, 8, 11, 9],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1]
      },
      CORNERS: {
        permutation: [1, 2, 3, 0, 4, 5, 6, 7],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0]
      },
      CENTERS: {
        permutation: [0, 2, 3, 4, 1, 5],
        orientationDelta: [1, 0, 0, 0, 0, 0]
      }
    },
    l: {
      EDGES: {
        permutation: [2, 1, 6, 11, 0, 5, 4, 9, 8, 3, 10, 7],
        orientationDelta: [1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0]
      },
      CORNERS: {
        permutation: [0, 1, 6, 2, 4, 3, 5, 7],
        orientationDelta: [0, 0, 2, 1, 0, 2, 1, 0]
      },
      CENTERS: {
        permutation: [4, 1, 0, 3, 5, 2],
        orientationDelta: [2, 1, 0, 0, 2, 0]
      }
    },
    f: {
      EDGES: {
        permutation: [9, 3, 2, 7, 8, 1, 6, 5, 0, 4, 10, 11],
        orientationDelta: [1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0]
      },
      CORNERS: {
        permutation: [3, 1, 2, 5, 0, 4, 6, 7],
        orientationDelta: [1, 0, 0, 2, 2, 1, 0, 0]
      },
      CENTERS: {
        permutation: [1, 5, 2, 0, 4, 3],
        orientationDelta: [1, 1, 1, 1, 0, 1]
      }
    },
    r: {
      EDGES: {
        permutation: [4, 8, 0, 3, 6, 10, 2, 7, 5, 9, 1, 11],
        orientationDelta: [1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0]
      },
      CORNERS: {
        permutation: [4, 0, 2, 3, 7, 5, 6, 1],
        orientationDelta: [2, 1, 0, 0, 1, 0, 0, 2]
      },
      CENTERS: {
        permutation: [2, 1, 5, 3, 0, 4],
        orientationDelta: [0, 0, 0, 1, 2, 2]
      }
    },
    b: {
      EDGES: {
        permutation: [0, 5, 10, 1, 4, 7, 11, 3, 8, 9, 6, 2],
        orientationDelta: [0, 1, 1, 1, 0, 1, 1, 1, 0, 0, 1, 1]
      },
      CORNERS: {
        permutation: [0, 7, 1, 3, 4, 5, 2, 6],
        orientationDelta: [0, 2, 1, 0, 0, 0, 2, 1]
      },
      CENTERS: {
        permutation: [3, 0, 2, 5, 4, 1],
        orientationDelta: [3, 3, 0, 3, 1, 3]
      }
    },
    d: {
      EDGES: {
        permutation: [0, 1, 2, 3, 7, 4, 5, 6, 9, 11, 8, 10],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1]
      },
      CORNERS: {
        permutation: [0, 1, 2, 3, 5, 6, 7, 4],
        orientationDelta: [0, 0, 0, 0, 0, 0, 0, 0]
      },
      CENTERS: {
        permutation: [0, 4, 1, 2, 3, 5],
        orientationDelta: [0, 0, 0, 0, 0, 1]
      }
    }
  },
  derivedMoves: {
    Uw: "u",
    Lw: "l",
    Fw: "f",
    Rw: "r",
    Bw: "b",
    Dw: "d",
    Uv: "y",
    Lv: "x'",
    Fv: "z",
    Rv: "x",
    Bv: "z'",
    Dv: "y'",
    "2U": "u U'",
    "2L": "l L'",
    "2F": "f F'",
    "2R": "r R'",
    "2B": "b B'",
    "2D": "d D'"
  }
};
async function descAsyncGetPuzzleGeometry(desc, options) {
  const puzzleGeometry = await Promise.resolve().then(() => (init_puzzle_geometry(), exports_puzzle_geometry));
  return puzzleGeometry.getPuzzleGeometryByDesc(desc, {
    allMoves: options?.allMoves ?? true,
    orientCenters: options?.orientCenters ?? true,
    addRotations: options?.addRotations ?? true,
    ...options
  });
}
async function asyncGetKPuzzleByDesc(desc, options) {
  const pgPromise = descAsyncGetPuzzleGeometry(desc, options);
  return asyncGetKPuzzle(pgPromise, `description: ${desc}`);
}
function puzzleOrientation2x2x2Idx(pattern) {
  const inverse = pattern.experimentalToTransformation().invert();
  const inverseDFL = inverse.transformationData["CORNERS"];
  return inverseDFL.permutation[6] * 3 + inverseDFL.orientationDelta[6];
}
var puzzleOrientationCacheRaw = new Array(24);
var puzzleOrientationCacheInitialized = false;
function puzzleOrientation2x2x2Cache(kpuzzle) {
  if (!puzzleOrientationCacheInitialized) {
    {
      const uAlgs = ["", "z", "x", "z'", "x'", "x2"].map((s) => Alg.fromString(s));
      const yAlg = new Alg("y");
      for (const uAlg of uAlgs) {
        let transformation = kpuzzle.algToTransformation(uAlg);
        for (let i = 0;i < 4; i++) {
          transformation = transformation.applyAlg(yAlg);
          const idx = puzzleOrientation2x2x2Idx(transformation.toKPattern());
          puzzleOrientationCacheRaw[idx] = {
            transformation: transformation.invert(),
            alg: uAlg.concat(yAlg)
          };
        }
      }
    }
  }
  return puzzleOrientationCacheRaw;
}
function normalize2x2x2Orientation(pattern) {
  const idx = puzzleOrientation2x2x2Idx(pattern);
  const { transformation, alg } = puzzleOrientation2x2x2Cache(pattern.kpuzzle)[idx];
  return {
    normalizedPattern: pattern.applyTransformation(transformation),
    normalizationAlg: alg.invert()
  };
}
function experimentalIs2x2x2Solved(pattern, options) {
  if (options.ignorePuzzleOrientation) {
    pattern = normalize2x2x2Orientation(pattern).normalizedPattern;
  }
  return !!pattern.experimentalToTransformation().isIdentityTransformation();
}
var experimental3x3x3KPuzzle = new KPuzzle(cube3x3x3KPuzzleDefinition);
cube3x3x3KPuzzleDefinition.experimentalIsPatternSolved = experimentalIs3x3x3Solved;
var bigCubePuzzleOrientation = getCached(() => Promise.resolve().then(() => (init_big_puzzle_orientation_SKZG73EB(), exports_big_puzzle_orientation_SKZG73EB)));
function puzzleOrientation3x3x3Idx(pattern) {
  const idxU = pattern.patternData["CENTERS"].pieces[0];
  const idxD = pattern.patternData["CENTERS"].pieces[5];
  const unadjustedIdxL = pattern.patternData["CENTERS"].pieces[1];
  let idxL = unadjustedIdxL;
  if (idxU < unadjustedIdxL) {
    idxL--;
  }
  if (idxD < unadjustedIdxL) {
    idxL--;
  }
  return [idxU, idxL];
}
var puzzleOrientationCacheRaw2 = new Array(6).fill(0).map(() => {
  return new Array(6);
});
var puzzleOrientationCacheInitialized2 = false;
function puzzleOrientation3x3x3Cache() {
  if (!puzzleOrientationCacheInitialized2) {
    {
      const uAlgs = ["", "z", "x", "z'", "x'", "x2"].map((s) => Alg.fromString(s));
      const yAlg = new Alg("y");
      for (const uAlg of uAlgs) {
        let transformation = experimental3x3x3KPuzzle.algToTransformation(uAlg);
        for (let i = 0;i < 4; i++) {
          transformation = transformation.applyAlg(yAlg);
          const [idxU, idxL] = puzzleOrientation3x3x3Idx(transformation.toKPattern());
          puzzleOrientationCacheRaw2[idxU][idxL] = transformation.invert();
        }
      }
    }
  }
  return puzzleOrientationCacheRaw2;
}
function normalize3x3x3Orientation(pattern) {
  const [idxU, idxL] = puzzleOrientation3x3x3Idx(pattern);
  const orientationTransformation = puzzleOrientation3x3x3Cache()[idxU][idxL];
  return pattern.applyTransformation(orientationTransformation);
}
function experimentalIs3x3x3Solved(pattern, options) {
  if (options.ignorePuzzleOrientation) {
    pattern = normalize3x3x3Orientation(pattern);
  }
  if (options.ignoreCenterOrientation) {
    pattern = new KPattern(pattern.kpuzzle, {
      EDGES: pattern.patternData["EDGES"],
      CORNERS: pattern.patternData["CORNERS"],
      CENTERS: {
        pieces: pattern.patternData["CENTERS"].pieces,
        orientation: new Array(6).fill(0)
      }
    });
  }
  return !!pattern.experimentalToTransformation()?.isIdentityTransformation();
}

// node_modules/cubing/dist/lib/cubing/chunks/chunk-CJSXUBHM.js
init_chunk_SWKNZGJF();
var wcaEvents = {
  "333": { puzzleID: "3x3x3", eventName: "3x3x3 Cube" },
  "222": { puzzleID: "2x2x2", eventName: "2x2x2 Cube" },
  "444": { puzzleID: "4x4x4", eventName: "4x4x4 Cube" },
  "555": { puzzleID: "5x5x5", eventName: "5x5x5 Cube" },
  "666": { puzzleID: "6x6x6", eventName: "6x6x6 Cube" },
  "777": { puzzleID: "7x7x7", eventName: "7x7x7 Cube" },
  "333bf": { puzzleID: "3x3x3", eventName: "3x3x3 Blindfolded" },
  "333fm": { puzzleID: "3x3x3", eventName: "3x3x3 Fewest Moves" },
  "333oh": { puzzleID: "3x3x3", eventName: "3x3x3 One-Handed" },
  clock: { puzzleID: "clock", eventName: "Clock" },
  minx: { puzzleID: "megaminx", eventName: "Megaminx" },
  pyram: { puzzleID: "pyraminx", eventName: "Pyraminx" },
  skewb: { puzzleID: "skewb", eventName: "Skewb" },
  sq1: { puzzleID: "square1", eventName: "Square-1" },
  "444bf": { puzzleID: "4x4x4", eventName: "4x4x4 Blindfolded" },
  "555bf": { puzzleID: "5x5x5", eventName: "5x5x5 Blindfolded" },
  "333mbf": { puzzleID: "3x3x3", eventName: "3x3x3 Multi-Blind" }
};
var twizzleEvents = {
  ...wcaEvents,
  fto: { puzzleID: "fto", eventName: "Face-Turning Octahedron" },
  master_tetraminx: {
    puzzleID: "master_tetraminx",
    eventName: "Master Tetraminx"
  },
  kilominx: {
    puzzleID: "kilominx",
    eventName: "Kilominx"
  },
  redi_cube: {
    puzzleID: "redi_cube",
    eventName: "Redi Cube"
  },
  baby_fto: {
    puzzleID: "baby_fto",
    eventName: "Baby FTO"
  },
  loopover: {
    puzzleID: "loopover",
    eventName: "Loopover"
  }
};
var cube2x2x2 = {
  id: "2x2x2",
  fullName: "2×2×2 Cube",
  kpuzzle: getCached(async () => {
    const kpuzzle = new KPuzzle((await Promise.resolve().then(() => (init_puzzles_dynamic_side_events_BOGUHF4Q(), exports_puzzles_dynamic_side_events_BOGUHF4Q))).cube2x2x2JSON);
    kpuzzle.definition.experimentalIsPatternSolved = experimentalIs2x2x2Solved;
    return kpuzzle;
  }),
  svg: async () => (await Promise.resolve().then(() => (init_puzzles_dynamic_side_events_BOGUHF4Q(), exports_puzzles_dynamic_side_events_BOGUHF4Q))).cube2x2x2SVG,
  llSVG: getCached(async () => (await Promise.resolve().then(() => (init_puzzles_dynamic_side_events_BOGUHF4Q(), exports_puzzles_dynamic_side_events_BOGUHF4Q))).cube2x2x2LLSVG),
  pg: getCached(async () => {
    return asyncGetPuzzleGeometry("2x2x2");
  }),
  stickeringMask: (stickering) => cubeLikeStickeringMask(cube2x2x2, stickering),
  stickerings: () => cubeLikeStickeringList("2x2x2", { use3x3x3Fallbacks: true })
};
var cube3x3x3KeyMapping = {
  KeyI: new Move("R"),
  KeyK: new Move("R'"),
  KeyW: new Move("B"),
  KeyO: new Move("B'"),
  KeyS: new Move("D"),
  KeyL: new Move("D'"),
  KeyD: new Move("L"),
  KeyE: new Move("L'"),
  KeyJ: new Move("U"),
  KeyF: new Move("U'"),
  KeyH: new Move("F"),
  KeyG: new Move("F'"),
  KeyC: new Move("l"),
  KeyR: new Move("l'"),
  KeyU: new Move("r"),
  KeyM: new Move("r'"),
  KeyX: new Move("d"),
  Comma: new Move("d'"),
  KeyT: new Move("x"),
  KeyY: new Move("x"),
  KeyV: new Move("x'"),
  KeyN: new Move("x'"),
  Semicolon: new Move("y"),
  KeyA: new Move("y'"),
  KeyP: new Move("z"),
  KeyQ: new Move("z'"),
  KeyZ: new Move("M'"),
  KeyB: new Move("M"),
  Period: new Move("M'"),
  Backquote: new Pause
};
function makeSourceInfo(moveStrings, type, from2, to) {
  const output = [];
  for (const moveString of moveStrings) {
    const move = Move.fromString(moveString);
    const { family, amount: direction } = move;
    if (![-1, 1].includes(direction)) {
      throw new Error("Invalid config move");
    }
    output.push({ family, direction, type, from: from2, to });
  }
  return output;
}
var axisInfos = {
  ["x axis"]: {
    sliceDiameter: 3,
    extendsThroughEntirePuzzle: true,
    moveSourceInfos: [
      ...makeSourceInfo(["R"], 0, 0, 3),
      ...makeSourceInfo(["L'"], 1, 0, 3),
      ...makeSourceInfo(["r", "Rw"], 2, 0, 2),
      ...makeSourceInfo(["l'", "Lw'"], 3, 0, 2),
      ...makeSourceInfo(["M'"], 4, 1, 2),
      ...makeSourceInfo(["x", "Uv", "Dv'"], 5, 0, 3)
    ]
  },
  ["y axis"]: {
    sliceDiameter: 3,
    extendsThroughEntirePuzzle: true,
    moveSourceInfos: [
      ...makeSourceInfo(["U"], 0, 0, 3),
      ...makeSourceInfo(["D'"], 1, 0, 3),
      ...makeSourceInfo(["u", "Uw"], 2, 0, 2),
      ...makeSourceInfo(["d'", "Dw'"], 3, 0, 2),
      ...makeSourceInfo(["E'"], 4, 1, 2),
      ...makeSourceInfo(["y", "Uv", "Dv'"], 5, 0, 3)
    ]
  },
  ["z axis"]: {
    sliceDiameter: 3,
    extendsThroughEntirePuzzle: true,
    moveSourceInfos: [
      ...makeSourceInfo(["F"], 0, 0, 3),
      ...makeSourceInfo(["B'"], 1, 0, 3),
      ...makeSourceInfo(["f", "Fw"], 2, 0, 3),
      ...makeSourceInfo(["b'", "Bw'"], 3, 0, 3),
      ...makeSourceInfo(["S"], 4, 1, 2),
      ...makeSourceInfo(["z", "Fv", "Bv'"], 5, 0, 3)
    ]
  }
};
var byFamily = {};
for (const [axis, info] of Object.entries(axisInfos)) {
  for (const moveSourceInfo of info.moveSourceInfos) {
    byFamily[moveSourceInfo.family] = { axis, moveSourceInfo };
  }
}
var byAxisThenType = {};
for (const axis of Object.keys(axisInfos)) {
  const entry = {};
  byAxisThenType[axis] = entry;
  for (const moveSourceInfo of axisInfos[axis].moveSourceInfos) {
    (entry[moveSourceInfo.type] ??= []).push(moveSourceInfo);
  }
}
var byAxisThenSpecificSlices = {};
for (const axis of Object.keys(axisInfos)) {
  const entry = /* @__PURE__ */ new Map;
  byAxisThenSpecificSlices[axis] = entry;
  for (const moveSourceInfo of axisInfos[axis].moveSourceInfos) {
    if (!entry.get(moveSourceInfo.from)) {
      entry.set(moveSourceInfo.from, moveSourceInfo);
    }
  }
}
function firstOfType(axis, moveSourceType) {
  const entry = byAxisThenType[axis][moveSourceType]?.[0];
  if (!entry) {
    throw new Error(`Could not find a reference move (axis: ${axis}, move source type: ${moveSourceType})`);
  }
  return entry;
}
var areQuantumMovesSameAxis = (quantumMove1, quantumMove2) => {
  return byFamily[quantumMove1.family].axis === byFamily[quantumMove2.family].axis;
};
function simplestMove(axis, from2, to, directedAmount) {
  if (from2 + 1 === to) {
    const sliceSpecificInfo = byAxisThenSpecificSlices[axis].get(from2);
    if (sliceSpecificInfo) {
      return new Move(new QuantumMove(sliceSpecificInfo.family), directedAmount * sliceSpecificInfo.direction);
    }
  }
  const axisInfo = axisInfos[axis];
  const { sliceDiameter } = axisInfo;
  if (from2 === 0 && to === sliceDiameter) {
    const moveSourceInfo2 = firstOfType(axis, 5);
    return new Move(new QuantumMove(moveSourceInfo2.family), directedAmount * moveSourceInfo2.direction);
  }
  const far = from2 + to > sliceDiameter;
  if (far) {
    [from2, to] = [sliceDiameter - to, sliceDiameter - from2];
  }
  let outerLayer = from2 + 1;
  let innerLayer = to;
  const slice = outerLayer === innerLayer;
  if (slice) {
    innerLayer = null;
  }
  if (outerLayer === 1) {
    outerLayer = null;
  }
  if (slice && outerLayer === 1) {
    innerLayer = null;
  }
  if (!slice && innerLayer === 2) {
    innerLayer = null;
  }
  const moveSourceType = slice ? far ? 1 : 0 : far ? 3 : 2;
  const moveSourceInfo = firstOfType(axis, moveSourceType);
  return new Move(new QuantumMove(moveSourceInfo.family, innerLayer, outerLayer), directedAmount * moveSourceInfo.direction);
}
function simplifySameAxisMoves(moves, quantumMod = true) {
  if (moves.length === 0) {
    return [];
  }
  const axis = byFamily[moves[0].family].axis;
  const axisInfo = axisInfos[axis];
  const { sliceDiameter } = axisInfo;
  const sliceDeltas = /* @__PURE__ */ new Map;
  let lastCandidateRange = null;
  function adjustValue(idx, relativeDelta) {
    let newDelta = (sliceDeltas.get(idx) ?? 0) + relativeDelta;
    if (quantumMod) {
      newDelta = newDelta % 4 + 1 - 1;
    }
    if (newDelta === 0) {
      sliceDeltas.delete(idx);
    } else {
      sliceDeltas.set(idx, newDelta);
    }
  }
  let suffixLength = 0;
  for (const move of Array.from(moves).reverse()) {
    suffixLength++;
    const { moveSourceInfo } = byFamily[move.family];
    const directedAmount2 = move.amount * moveSourceInfo.direction;
    switch (moveSourceInfo.type) {
      case 0: {
        const idx = (move.innerLayer ?? 1) - 1;
        adjustValue(idx, directedAmount2);
        adjustValue(idx + 1, -directedAmount2);
        break;
      }
      case 1: {
        const idx = sliceDiameter - (move.innerLayer ?? 1);
        adjustValue(idx, directedAmount2);
        adjustValue(idx + 1, -directedAmount2);
        break;
      }
      case 2: {
        adjustValue((move.outerLayer ?? 1) - 1, directedAmount2);
        adjustValue(move.innerLayer ?? 2, -directedAmount2);
        break;
      }
      case 3: {
        adjustValue(sliceDiameter - (move.innerLayer ?? 2), directedAmount2);
        adjustValue(sliceDiameter - ((move.outerLayer ?? 1) - 1), -directedAmount2);
        break;
      }
      case 4: {
        adjustValue(moveSourceInfo.from, directedAmount2);
        adjustValue(moveSourceInfo.to, -directedAmount2);
        break;
      }
      case 5: {
        adjustValue(0, directedAmount2);
        adjustValue(sliceDiameter, -directedAmount2);
        break;
      }
    }
    if ([0, 2].includes(sliceDeltas.size)) {
      lastCandidateRange = { suffixLength, sliceDeltas: new Map(sliceDeltas) };
    }
  }
  if (sliceDeltas.size === 0) {
    return [];
  }
  if (!lastCandidateRange) {
    return moves;
  }
  let [from2, to] = lastCandidateRange.sliceDeltas.keys();
  if (from2 > to) {
    [from2, to] = [to, from2];
  }
  const directedAmount = lastCandidateRange.sliceDeltas.get(from2);
  return [
    ...moves.slice(0, -lastCandidateRange.suffixLength),
    ...directedAmount !== 0 ? [simplestMove(axis, from2, to, directedAmount)] : []
  ];
}
var puzzleSpecificSimplifyOptions333 = {
  quantumMoveOrder: () => 4,
  axis: { areQuantumMovesSameAxis, simplifySameAxisMoves }
};
var cube3x3x3 = {
  id: "3x3x3",
  fullName: "3×3×3 Cube",
  inventedBy: ["Ernő Rubik"],
  inventionYear: 1974,
  kpuzzle: getCached(async () => {
    return experimental3x3x3KPuzzle;
  }),
  svg: getCached(async () => {
    return (await Promise.resolve().then(() => (init_puzzles_dynamic_3x3x3_JWIWLLZA(), exports_puzzles_dynamic_3x3x3_JWIWLLZA))).cube3x3x3SVG;
  }),
  llSVG: getCached(async () => {
    return (await Promise.resolve().then(() => (init_puzzles_dynamic_3x3x3_JWIWLLZA(), exports_puzzles_dynamic_3x3x3_JWIWLLZA))).cube3x3x3LLSVG;
  }),
  llFaceSVG: getCached(async () => {
    return (await Promise.resolve().then(() => (init_puzzles_dynamic_3x3x3_JWIWLLZA(), exports_puzzles_dynamic_3x3x3_JWIWLLZA))).cube3x3x3LLFaceSVG;
  }),
  pg: getCached(async () => {
    return asyncGetPuzzleGeometry("3x3x3");
  }),
  stickeringMask: (stickering) => cubeLikeStickeringMask(cube3x3x3, stickering),
  stickerings: () => cubeLikeStickeringList("3x3x3"),
  puzzleSpecificSimplifyOptions: puzzleSpecificSimplifyOptions333,
  keyMapping: async () => cube3x3x3KeyMapping
};
var cube4x4x4And5x5x5KeyMapping = {
  ...cube3x3x3KeyMapping,
  KeyZ: new Move("m'"),
  KeyB: new Move("m"),
  Period: new Move("m'")
};
var cube4x4x4 = new CubePGPuzzleLoader({
  id: "4x4x4",
  fullName: "4×4×4 Cube",
  inventedBy: ["Peter Sebestény"],
  inventionYear: 1981
});
cube4x4x4.llSVG = getCached(async () => {
  return (await Promise.resolve().then(() => (init_puzzles_dynamic_4x4x4_REUXFQJ4(), exports_puzzles_dynamic_4x4x4_REUXFQJ4))).cube4x4x4LLSVG;
});
cube4x4x4.keyMapping = async () => cube4x4x4And5x5x5KeyMapping;
cube4x4x4.kpuzzle = getCached(async () => {
  const kpuzzle = await PGPuzzleLoader.prototype.kpuzzle.call(cube4x4x4);
  kpuzzle.definition.defaultPattern["CENTERS"].pieces = [
    0,
    0,
    0,
    0,
    4,
    4,
    4,
    4,
    8,
    8,
    8,
    8,
    12,
    12,
    12,
    12,
    16,
    16,
    16,
    16,
    20,
    20,
    20,
    20
  ];
  const { experimentalIsBigCubeSolved: experimentalIsBigCubeSolved2 } = await bigCubePuzzleOrientation();
  kpuzzle.definition.experimentalIsPatternSolved = experimentalIsBigCubeSolved2;
  return kpuzzle;
});
var cube5x5x5 = new CubePGPuzzleLoader({
  id: "5x5x5",
  fullName: "5×5×5 Cube",
  inventedBy: ["Udo Krell"],
  inventionYear: 1981
});
cube5x5x5.keyMapping = async () => cube4x4x4And5x5x5KeyMapping;
cube5x5x5.kpuzzle = getCached(async () => {
  const kpuzzle = await PGPuzzleLoader.prototype.kpuzzle.call(cube5x5x5);
  const speffzDistinguishableCenters = [
    0,
    0,
    0,
    0,
    4,
    4,
    4,
    4,
    8,
    8,
    8,
    8,
    12,
    12,
    12,
    12,
    16,
    16,
    16,
    16,
    20,
    20,
    20,
    20
  ];
  kpuzzle.definition.defaultPattern["CENTERS"].pieces = speffzDistinguishableCenters;
  kpuzzle.definition.defaultPattern["CENTERS2"].pieces = speffzDistinguishableCenters;
  kpuzzle.definition.defaultPattern["CENTERS3"].orientationMod = new Array(6).fill(1);
  const { experimentalIsBigCubeSolved: experimentalIsBigCubeSolved2 } = await bigCubePuzzleOrientation();
  kpuzzle.definition.experimentalIsPatternSolved = experimentalIsBigCubeSolved2;
  return kpuzzle;
});
async function ftoStickering(puzzleLoader, stickering) {
  const kpuzzle = await puzzleLoader.kpuzzle();
  const puzzleStickering = new PuzzleStickering(kpuzzle);
  const m = new StickeringManager(kpuzzle);
  const experimentalFTO_FC = () => m.and([m.move("U"), m.not(m.or(m.moves(["F", "BL", "BR"])))]);
  const experimentalFTO_F2T = () => m.and([m.move("U"), m.not(m.move("F"))]);
  const experimentalFTO_SC = () => m.or([
    experimentalFTO_F2T(),
    m.and([m.move("F"), m.not(m.or(m.moves(["U", "BL", "BR"])))])
  ]);
  const experimentalFTO_L2C = () => m.not(m.or([
    m.and([m.move("U"), m.move("F")]),
    m.and([m.move("F"), m.move("BL")]),
    m.and([m.move("F"), m.move("BR")]),
    m.and([m.move("BL"), m.move("BR")])
  ]));
  const experimentalFTO_LBT = () => m.not(m.or([
    m.and([m.move("F"), m.move("BL")]),
    m.and([m.move("F"), m.move("BR")]),
    m.and([m.move("BL"), m.move("BR")])
  ]));
  switch (stickering) {
    case "full":
      break;
    case "experimental-fto-fc": {
      puzzleStickering.set(m.not(experimentalFTO_FC()), "Ignored");
      break;
    }
    case "experimental-fto-f2t": {
      puzzleStickering.set(m.not(experimentalFTO_F2T()), "Ignored");
      puzzleStickering.set(experimentalFTO_FC(), "Dim");
      break;
    }
    case "experimental-fto-sc": {
      puzzleStickering.set(m.not(experimentalFTO_SC()), "Ignored");
      puzzleStickering.set(experimentalFTO_F2T(), "Dim");
      break;
    }
    case "experimental-fto-l2c": {
      puzzleStickering.set(m.not(experimentalFTO_L2C()), "Ignored");
      puzzleStickering.set(experimentalFTO_SC(), "Dim");
      break;
    }
    case "experimental-fto-lbt": {
      puzzleStickering.set(m.not(experimentalFTO_LBT()), "Ignored");
      puzzleStickering.set(experimentalFTO_L2C(), "Dim");
      break;
    }
    case "experimental-fto-l3t": {
      puzzleStickering.set(experimentalFTO_LBT(), "Dim");
      break;
    }
    default:
      console.warn(`Unsupported stickering for ${puzzleLoader.id}: ${stickering}. Setting all pieces to dim.`);
      puzzleStickering.set(m.and(m.moves([])), "Dim");
  }
  return puzzleStickering.toStickeringMask();
}
async function ftoStickerings() {
  return [
    "full",
    "experimental-fto-fc",
    "experimental-fto-f2t",
    "experimental-fto-sc",
    "experimental-fto-l2c",
    "experimental-fto-lbt",
    "experimental-fto-l3t"
  ];
}
var ftoKeyMapping = {
  KeyI: new Move("R"),
  KeyK: new Move("R'"),
  KeyW: new Move("B"),
  KeyO: new Move("B'"),
  KeyS: new Move("D"),
  KeyL: new Move("D'"),
  KeyD: new Move("L"),
  KeyE: new Move("L'"),
  KeyJ: new Move("U"),
  KeyF: new Move("U'"),
  KeyH: new Move("F"),
  KeyG: new Move("F'"),
  KeyN: new Move("Rv'"),
  KeyC: new Move("l"),
  KeyR: new Move("l'"),
  KeyU: new Move("r"),
  KeyM: new Move("r'"),
  KeyX: new Move("d"),
  Comma: new Move("d'"),
  KeyT: new Move("Lv'"),
  KeyY: new Move("Rv"),
  KeyV: new Move("Lv"),
  Semicolon: new Move("Uv"),
  KeyA: new Move("Uv'"),
  KeyP: new Move("BR'"),
  KeyQ: new Move("BL"),
  KeyZ: new Move("BL'"),
  KeyB: new Move("T"),
  Period: new Move("BR"),
  Backquote: new Pause
};
var BabyFTOPuzzleLoader = class extends PGPuzzleLoader {
  constructor() {
    super({
      pgID: "skewb diamond",
      id: "baby_fto",
      fullName: "Baby FTO",
      inventedBy: ["Uwe Mèffert"],
      setOrientationModTo1ForPiecesOfOrbits: ["CENTERS"]
    });
  }
  stickeringMask(stickering) {
    return ftoStickering(this, stickering);
  }
  svg = getCached(async () => {
    return (await Promise.resolve().then(() => (init_puzzles_dynamic_unofficial_P3TW433I(), exports_puzzles_dynamic_unofficial_P3TW433I))).babyFTOSVG;
  });
  keyMapping = async () => ftoKeyMapping;
};
var baby_fto = new BabyFTOPuzzleLoader;
var clock = {
  id: "clock",
  fullName: "Clock",
  inventedBy: ["Christopher C. Wiggs", "Christopher J. Taylor"],
  inventionYear: 1988,
  kpuzzle: getCached(async () => new KPuzzle((await Promise.resolve().then(() => (init_puzzles_dynamic_side_events_BOGUHF4Q(), exports_puzzles_dynamic_side_events_BOGUHF4Q))).clockJSON)),
  svg: getCached(async () => {
    return (await Promise.resolve().then(() => (init_puzzles_dynamic_side_events_BOGUHF4Q(), exports_puzzles_dynamic_side_events_BOGUHF4Q))).clockSVG;
  })
};
var FTOPuzzleLoader = class extends PGPuzzleLoader {
  constructor() {
    super({
      pgID: "FTO",
      id: "fto",
      fullName: "Face-Turning Octahedron",
      inventedBy: ["Karl Rohrbach", "David Pitcher"],
      inventionYear: 1983
    });
  }
  stickeringMask(stickering) {
    return ftoStickering(this, stickering);
  }
  stickerings = ftoStickerings;
  svg = getCached(async () => {
    return (await Promise.resolve().then(() => (init_puzzles_dynamic_unofficial_P3TW433I(), exports_puzzles_dynamic_unofficial_P3TW433I))).ftoSVG;
  });
  keyMapping = async () => ftoKeyMapping;
};
var fto = new FTOPuzzleLoader;
var KILOMINX_PUZZLE_DESCRIPTION = "d f 0.56";
var kilominx = {
  id: "kilominx",
  fullName: "Kilominx",
  kpuzzle: getCached(() => asyncGetKPuzzleByDesc(KILOMINX_PUZZLE_DESCRIPTION, {
    includeCenterOrbits: false,
    includeEdgeOrbits: false
  })),
  pg: () => descAsyncGetPuzzleGeometry(KILOMINX_PUZZLE_DESCRIPTION, {
    includeCenterOrbits: false,
    includeEdgeOrbits: false
  }),
  svg: getCached(async () => {
    return (await Promise.resolve().then(() => (init_puzzles_dynamic_unofficial_P3TW433I(), exports_puzzles_dynamic_unofficial_P3TW433I))).kilominxSVG;
  })
};
var loopover = {
  id: "loopover",
  fullName: "Loopover",
  inventedBy: ["Cary Huang"],
  inventionYear: 2018,
  kpuzzle: getCached(async () => new KPuzzle((await Promise.resolve().then(() => (init_puzzles_dynamic_unofficial_P3TW433I(), exports_puzzles_dynamic_unofficial_P3TW433I))).loopoverJSON)),
  svg: async () => {
    return (await Promise.resolve().then(() => (init_puzzles_dynamic_unofficial_P3TW433I(), exports_puzzles_dynamic_unofficial_P3TW433I))).loopoverSVG;
  }
};
async function megaminxStickeringMask(puzzleLoader, stickering) {
  if ((await megaminxStickerings()).includes(stickering)) {
    return cubeLikeStickeringMask(puzzleLoader, stickering);
  }
  console.warn(`Unsupported stickering for ${puzzleLoader.id}: ${stickering}. Setting all pieces to dim.`);
  return cubeLikeStickeringMask(puzzleLoader, "full");
}
var megaminxStickeringListPromise = from(() => cubeLikeStickeringList("megaminx"));
function megaminxStickerings() {
  return megaminxStickeringListPromise;
}
var megaminxKeyMapping = {
  KeyI: new Move("R"),
  KeyK: new Move("R'"),
  KeyW: new Move("B"),
  KeyO: new Move("B'"),
  KeyS: new Move("FR"),
  KeyL: new Move("FR'"),
  KeyD: new Move("L"),
  KeyE: new Move("L'"),
  KeyJ: new Move("U"),
  KeyF: new Move("U'"),
  KeyH: new Move("F"),
  KeyG: new Move("F'"),
  KeyC: new Move("Lw"),
  KeyR: new Move("Lw'"),
  KeyU: new Move("Rw"),
  KeyM: new Move("Rw'"),
  KeyX: new Move("d"),
  Comma: new Move("d'"),
  KeyT: new Move("Rv"),
  KeyY: new Move("Rv"),
  KeyV: new Move("Rv'"),
  KeyN: new Move("Rv'"),
  Semicolon: new Move("y"),
  KeyA: new Move("y'"),
  KeyP: new Move("z"),
  KeyQ: new Move("z'"),
  KeyZ: new Move("2L'"),
  KeyB: new Move("2R"),
  Period: new Move("2R'"),
  Backquote: new Pause
};
var MegaminxPuzzleLoader = class extends PGPuzzleLoader {
  constructor() {
    super({
      id: "megaminx",
      fullName: "Megaminx",
      inventionYear: 1981
    });
  }
  stickeringMask(stickering) {
    return megaminxStickeringMask(this, stickering);
  }
  stickerings = megaminxStickerings;
  llSVG = getCached(async () => {
    return (await Promise.resolve().then(() => (init_puzzles_dynamic_megaminx_2LVHIDL4(), exports_puzzles_dynamic_megaminx_2LVHIDL4))).megaminxLLSVG;
  });
  keyMapping = async () => megaminxKeyMapping;
};
var megaminx = new MegaminxPuzzleLoader;
var melindas2x2x2x2 = {
  id: "melindas2x2x2x2",
  fullName: "Melinda's 2×2×2×2",
  inventedBy: ["Melinda Green"],
  kpuzzle: getCached(async () => new KPuzzle((await Promise.resolve().then(() => (init_puzzles_dynamic_side_events_BOGUHF4Q(), exports_puzzles_dynamic_side_events_BOGUHF4Q))).melindas2x2x2x2OrbitJSON)),
  svg: getCached(async () => {
    return (await Promise.resolve().then(() => (init_puzzles_dynamic_side_events_BOGUHF4Q(), exports_puzzles_dynamic_side_events_BOGUHF4Q))).melindas2x2x2x2OrbitSVG;
  })
};
var PyraminxPuzzleLoader = class extends PGPuzzleLoader {
  constructor() {
    super({
      id: "pyraminx",
      fullName: "Pyraminx",
      inventedBy: ["Uwe Meffert"]
    });
  }
  svg = getCached(async () => {
    return (await Promise.resolve().then(() => (init_puzzles_dynamic_side_events_BOGUHF4Q(), exports_puzzles_dynamic_side_events_BOGUHF4Q))).pyraminxSVG;
  });
};
var pyraminx = new PyraminxPuzzleLoader;
var rediCube = {
  id: "redi_cube",
  fullName: "Redi Cube",
  inventedBy: ["Oskar van Deventer"],
  inventionYear: 2009,
  kpuzzle: getCached(async () => new KPuzzle((await Promise.resolve().then(() => (init_puzzles_dynamic_unofficial_P3TW433I(), exports_puzzles_dynamic_unofficial_P3TW433I))).rediCubeJSON)),
  svg: async () => {
    return (await Promise.resolve().then(() => (init_puzzles_dynamic_unofficial_P3TW433I(), exports_puzzles_dynamic_unofficial_P3TW433I))).rediCubeSVG;
  }
};
var square1 = {
  id: "square1",
  fullName: "Square-1",
  inventedBy: ["Karel Hršel", "Vojtech Kopský"],
  inventionYear: 1990,
  kpuzzle: getCached(async () => new KPuzzle((await Promise.resolve().then(() => (init_puzzles_dynamic_side_events_BOGUHF4Q(), exports_puzzles_dynamic_side_events_BOGUHF4Q))).sq1HyperOrbitJSON)),
  svg: getCached(async () => {
    return (await Promise.resolve().then(() => (init_puzzles_dynamic_side_events_BOGUHF4Q(), exports_puzzles_dynamic_side_events_BOGUHF4Q))).sq1HyperOrbitSVG;
  })
};
var tri_quad = {
  id: "tri_quad",
  fullName: "TriQuad",
  inventedBy: ["Bram Cohen", "Carl Hoff"],
  inventionYear: 2018,
  kpuzzle: getCached(async () => new KPuzzle((await Promise.resolve().then(() => (init_puzzles_dynamic_side_events_BOGUHF4Q(), exports_puzzles_dynamic_side_events_BOGUHF4Q))).triQuadJSON)),
  svg: getCached(async () => {
    return (await Promise.resolve().then(() => (init_puzzles_dynamic_side_events_BOGUHF4Q(), exports_puzzles_dynamic_side_events_BOGUHF4Q))).triQuadSVG;
  })
};
var puzzles = {
  "3x3x3": cube3x3x3,
  "2x2x2": cube2x2x2,
  "4x4x4": cube4x4x4,
  "5x5x5": cube5x5x5,
  "6x6x6": new CubePGPuzzleLoader({ id: "6x6x6", fullName: "6×6×6 Cube" }),
  "7x7x7": new CubePGPuzzleLoader({ id: "7x7x7", fullName: "7×7×7 Cube" }),
  "40x40x40": new CubePGPuzzleLoader({
    id: "40x40x40",
    fullName: "40×40×40 Cube"
  }),
  clock,
  megaminx,
  pyraminx,
  skewb: new PGPuzzleLoader({
    id: "skewb",
    fullName: "Skewb",
    inventedBy: ["Tony Durham"]
  }),
  square1,
  fto,
  gigaminx: new PGPuzzleLoader({
    id: "gigaminx",
    fullName: "Gigaminx",
    inventedBy: ["Tyler Fox"],
    inventionYear: 2006
  }),
  master_tetraminx: new PGPuzzleLoader({
    pgID: "master tetraminx",
    id: "master_tetraminx",
    fullName: "Master Tetraminx",
    inventedBy: ["Katsuhiko Okamoto"],
    inventionYear: 2002
  }),
  kilominx,
  redi_cube: rediCube,
  melindas2x2x2x2,
  loopover,
  tri_quad,
  baby_fto
};

// node_modules/cubing/dist/lib/cubing/puzzles/index.js
init_chunk_SWKNZGJF();

// src/lib/cube-state.ts
var KPUZZLE_333;
var cubeStateReady = cube3x3x3.kpuzzle().then((v) => KPUZZLE_333 = v);
var SOLVED_STATE = "UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB";
var REID_EDGE_ORDER = "UF UR UB UL DF DR DB DL FR FL BR BL".split(" ");
var REID_CORNER_ORDER = "UFR URB UBL ULF DRF DFL DLB DBR".split(" ");
var REID_CENTER_ORDER = "U L F R B D".split(" ");
var REID_TO_FACELETS_MAP = [
  [1, 2, 0],
  [0, 2, 0],
  [1, 1, 0],
  [0, 3, 0],
  [2, 0, 0],
  [0, 1, 0],
  [1, 3, 0],
  [0, 0, 0],
  [1, 0, 0],
  [1, 0, 2],
  [0, 1, 1],
  [1, 1, 1],
  [0, 8, 1],
  [2, 3, 0],
  [0, 10, 1],
  [1, 4, 1],
  [0, 5, 1],
  [1, 7, 2],
  [1, 3, 2],
  [0, 0, 1],
  [1, 0, 1],
  [0, 9, 0],
  [2, 2, 0],
  [0, 8, 0],
  [1, 5, 1],
  [0, 4, 1],
  [1, 4, 2],
  [1, 5, 0],
  [0, 4, 0],
  [1, 4, 0],
  [0, 7, 0],
  [2, 5, 0],
  [0, 5, 0],
  [1, 6, 0],
  [0, 6, 0],
  [1, 7, 0],
  [1, 2, 2],
  [0, 3, 1],
  [1, 3, 1],
  [0, 11, 1],
  [2, 1, 0],
  [0, 9, 1],
  [1, 6, 1],
  [0, 7, 1],
  [1, 5, 2],
  [1, 1, 2],
  [0, 2, 1],
  [1, 2, 1],
  [0, 10, 0],
  [2, 4, 0],
  [0, 11, 0],
  [1, 7, 1],
  [0, 6, 1],
  [1, 6, 2]
];
var CORNER_MAPPING = [
  [0, 21, 15],
  [5, 13, 47],
  [7, 45, 39],
  [2, 37, 23],
  [29, 10, 16],
  [31, 18, 32],
  [26, 34, 40],
  [24, 42, 8]
];
var EDGE_MAPPING = [
  [1, 22],
  [3, 14],
  [6, 46],
  [4, 38],
  [30, 17],
  [27, 9],
  [25, 41],
  [28, 33],
  [19, 12],
  [20, 35],
  [44, 11],
  [43, 36]
];
var FACE_ORDER = "URFDLB";
var PIECE_MAP = {};
REID_EDGE_ORDER.forEach((edge, idx) => {
  for (let i = 0;i < 2; i++) {
    PIECE_MAP[rotateLeft(edge, i)] = { piece: idx, orientation: i };
  }
});
REID_CORNER_ORDER.forEach((corner, idx) => {
  for (let i = 0;i < 3; i++) {
    PIECE_MAP[rotateLeft(corner, i)] = { piece: idx, orientation: i };
  }
});
function rotateLeft(s, i) {
  return s.slice(i) + s.slice(0, i);
}
function toReid333Struct(pattern) {
  const output = [[], []];
  for (let i = 0;i < 12; i++) {
    output[0].push(rotateLeft(REID_EDGE_ORDER[pattern.patternData.EDGES.pieces[i]], pattern.patternData.EDGES.orientation[i]));
  }
  for (let i = 0;i < 8; i++) {
    output[1].push(rotateLeft(REID_CORNER_ORDER[pattern.patternData.CORNERS.pieces[i]], pattern.patternData.CORNERS.orientation[i]));
  }
  output.push(pattern.patternData.CENTERS.pieces.map((piece) => REID_CENTER_ORDER[piece]));
  return output;
}
function patternToFacelets(pattern) {
  const reid = toReid333Struct(pattern);
  return REID_TO_FACELETS_MAP.map(([orbit, perm, ori]) => reid[orbit][perm][ori]).join("");
}
function faceletsToPattern(facelets) {
  if (!KPUZZLE_333) {
    throw new Error("Await cubeStateReady before converting cube state");
  }
  if (!/^[URFDLB]{54}$/.test(facelets) || [...FACE_ORDER].some((f) => facelets.split(f).length !== 10)) {
    throw new Error("Invalid cube facelets");
  }
  const stickers = [];
  facelets.match(/.{9}/g)?.forEach((face) => {
    face.split("").reverse().forEach((s, i) => {
      if (i !== 4) {
        stickers.push(FACE_ORDER.indexOf(s));
      }
    });
  });
  const patternData = {
    CORNERS: {
      pieces: [],
      orientation: []
    },
    EDGES: {
      pieces: [],
      orientation: []
    },
    CENTERS: {
      pieces: [4, 40, 22, 13, 49, 31].map((index) => REID_CENTER_ORDER.indexOf(facelets[index])),
      orientation: [0, 0, 0, 0, 0, 0],
      orientationMod: [1, 1, 1, 1, 1, 1]
    }
  };
  for (const cm of CORNER_MAPPING) {
    const pi = PIECE_MAP[cm.map((i) => FACE_ORDER[stickers[i]]).join("")];
    if (!pi) {
      throw new Error("Invalid corner colors");
    }
    patternData.CORNERS.pieces.push(pi.piece);
    patternData.CORNERS.orientation.push(pi.orientation);
  }
  for (const em of EDGE_MAPPING) {
    const pi = PIECE_MAP[em.map((i) => FACE_ORDER[stickers[i]]).join("")];
    if (!pi) {
      throw new Error("Invalid edge colors");
    }
    patternData.EDGES.pieces.push(pi.piece);
    patternData.EDGES.orientation.push(pi.orientation);
  }
  for (const orbit of ["CORNERS", "EDGES", "CENTERS"]) {
    if (new Set(patternData[orbit].pieces).size !== patternData[orbit].pieces.length) {
      throw new Error("Duplicate cube pieces");
    }
  }
  if (patternData.CORNERS.orientation.reduce((a, b) => a + b, 0) % 3 || patternData.EDGES.orientation.reduce((a, b) => a + b, 0) % 2) {
    throw new Error("Invalid cube orientation parity");
  }
  const parity = (pieces) => pieces.reduce((sum, piece, i) => sum + pieces.slice(i + 1).filter((other) => other < piece).length, 0) % 2;
  if (parity(patternData.CORNERS.pieces) ^ parity(patternData.EDGES.pieces) ^ parity(patternData.CENTERS.pieces)) {
    throw new Error("Invalid cube permutation parity");
  }
  return new KPattern(KPUZZLE_333, patternData);
}
function stateToPattern(state) {
  let facelets = "";
  const COLOR_TO_FACELET = "LRDUFB";
  for (let i = 0;i < state.length; i++) {
    facelets += COLOR_TO_FACELET[state[i] & 15];
    facelets += COLOR_TO_FACELET[state[i] >> 4 & 15];
  }
  return faceletsToPattern(facelets);
}
var FACELET_TO_COLOR = {
  L: 0,
  R: 1,
  D: 2,
  U: 3,
  F: 4,
  B: 5
};
function solvedState() {
  const facelets = SOLVED_STATE;
  const state = new Uint8Array(27);
  for (let i = 0;i < 27; i++) {
    state[i] = FACELET_TO_COLOR[facelets[2 * i]] | FACELET_TO_COLOR[facelets[2 * i + 1]] << 4;
  }
  return state;
}

// src/moyu/handshake.ts
function createMoyuHandshake(candidates, versions, identified, completed) {
  let identity2;
  let ready;
  const identify = (candidate, raw, version) => {
    if (identity2 || raw[0] !== 161 /* CubeInfo */) {
      return false;
    }
    const packet = parseMoyu(raw, version);
    if (!packet.name || !/^[\x20-\x7e]{3,8}$/.test(packet.name)) {
      return false;
    }
    identity2 = { cipher: candidate, raw };
    identified(identity2, packet);
    return true;
  };
  const confirm = (candidate, raw, version) => {
    if (raw[0] !== 163 /* CubeStatus */ || candidate !== identity2?.cipher) {
      return false;
    }
    const packet = parseMoyu(raw, version);
    if (!packet.facelets || !identity2) {
      return false;
    }
    faceletsToPattern(packet.facelets);
    ready = { ...identity2, stateRaw: raw, version, packet };
    completed(ready);
    return true;
  };
  return {
    get identity() {
      return identity2;
    },
    get ready() {
      return ready;
    },
    receive(encrypted) {
      for (const candidate of candidates) {
        const raw = candidate.decrypt(encrypted);
        for (const version of versions) {
          try {
            if (identify(candidate, raw, version) || confirm(candidate, raw, version)) {
              return;
            }
          } catch {}
        }
      }
    }
  };
}
async function probeMoyuCandidates(candidates, complete, send, response, pauseMs) {
  for (let round = 0;round < 2 && !complete(); round++) {
    for (const candidate of candidates) {
      if (complete()) {
        return;
      }
      await send(candidate);
      let timer;
      try {
        await Promise.race([
          response,
          new Promise((resolve) => {
            timer = setTimeout(resolve, pauseMs);
          })
        ]);
      } finally {
        clearTimeout(timer);
      }
    }
  }
}

// src/lib/move-tracker.ts
class MoveTracker {
  modulus;
  emit;
  gap;
  step;
  timestamp = 0;
  constructor(modulus, emit, gap) {
    this.modulus = modulus;
    this.emit = emit;
    this.gap = gap;
  }
  reset(step) {
    this.step = step;
  }
  accept(step, moves, durations = [], absoluteTime, recovered = false) {
    step = (step % this.modulus + this.modulus) % this.modulus;
    if (this.step === undefined) {
      this.step = step;
      return;
    }
    const delta = (step - this.step + this.modulus) % this.modulus;
    if (delta === 0 || delta >= this.modulus / 2) {
      return;
    }
    if (delta > moves.length) {
      this.gap(step, delta);
      return;
    }
    const incoming = moves.slice(0, delta);
    if (incoming.some((move) => !/^[URFDLBMES](2|')?$/.test(move))) {
      throw new Error("Invalid move history");
    }
    this.emitMoves(step, incoming, durations, absoluteTime, recovered);
    this.step = step;
  }
  emitMoves(step, moves, durations, absoluteTime, recovered) {
    const delta = moves.length;
    for (let i = delta - 1;i >= 0; i--) {
      this.timestamp = absoluteTime === undefined ? this.timestamp + (durations[i] ?? 0) : absoluteTime;
      const item = {
        move: moves[i],
        step: (step - i + this.modulus) % this.modulus,
        recovered: recovered || i > 0
      };
      if (absoluteTime !== undefined || durations[i] !== undefined) {
        item.cubeTimestamp = this.timestamp;
      }
      if (i === 0 && !recovered) {
        item.localTimestamp = performance.now();
      }
      this.emit(item);
    }
  }
}

// src/moyu/processor.ts
function createMoyuProcessor(session, getVersion, commands) {
  let gyroEnabled = false;
  let recoveryStep;
  let recoveryTimer;
  const cancelRecovery = () => {
    clearTimeout(recoveryTimer);
    recoveryTimer = recoveryStep = undefined;
  };
  session.cleanup(cancelRecovery);
  let appliedStep;
  const tracker = new MoveTracker(256, (event) => {
    const delta = appliedStep === undefined ? 1 : (event.step - appliedStep + 256) % 256;
    const apply = delta > 0 && delta < 128;
    session.move(event, apply);
    if (apply) {
      appliedStep = event.step;
    }
  }, (step, count) => {
    session.diagnostic(`Missing ${count} moves; requesting history`, "gap", count);
    if (recoveryTimer) {
      return;
    }
    recoveryStep = step;
    commands.requestHistory(step, Math.min(count, getVersion() === 4 ? 27 : 6)).catch((error) => session.diagnostic(String(error)));
    recoveryTimer = setTimeout(() => {
      cancelRecovery();
      if (!session.closed) {
        tracker.step = undefined;
        commands.requestState().catch((error) => session.diagnostic(String(error)));
      }
    }, 500);
  });
  const processState = (facelets, step) => {
    const delta = step === undefined || appliedStep === undefined ? 0 : (step - appliedStep + 256) % 256;
    if (tracker.step === undefined || delta < 128) {
      session.state(facelets, step);
      appliedStep = step;
    }
    if (step !== undefined && tracker.step === undefined) {
      tracker.reset(step);
    }
  };
  const processMoves = (p) => {
    if ([168 /* CubeMoveHistory */, 169 /* CubeMoveTime */].includes(p.opcode) && p.step !== undefined) {
      session.events.history.next({
        type: "history",
        step: p.step,
        moves: p.moves,
        durations: p.durations
      });
    }
    if (p.moves && p.step !== undefined) {
      tracker.accept(p.step, p.moves, p.durations, undefined, p.opcode === 168 /* CubeMoveHistory */);
    }
    if (recoveryStep !== undefined && tracker.step !== undefined && (tracker.step - recoveryStep + 256) % 256 < 128) {
      cancelRecovery();
    }
  };
  const processInfo = (p) => {
    if (p.battery !== undefined) {
      session.events.info.next({
        type: "battery",
        battery: p.battery,
        charging: p.charging
      });
    }
    if (p.name) {
      session.events.info.next({
        type: "device",
        name: p.name,
        hardwareVersion: p.hardwareVersion,
        firmwareVersion: p.firmwareVersion,
        protocol: session.protocol,
        data: p.data
      });
    }
    if (p.gyroEnabled !== undefined) {
      gyroEnabled = p.gyroEnabled;
      session.events.info.next({ type: "gyro", gyroEnabled });
    }
    if (p.quaternion) {
      session.orientation(p.quaternion, p.angularVelocity);
    }
  };
  const processPacket = (p, raw) => {
    if (p.facelets) {
      processState(p.facelets, p.step);
    }
    processMoves(p);
    processInfo(p);
    session.events.protocol.next({
      type: "protocol",
      protocol: session.protocol,
      opcode: p.opcode,
      data: { ...p },
      raw
    });
    if (p.opcode === 160 /* CubeDisconnect */) {
      session.disconnect();
    }
  };
  return {
    processPacket,
    reset: () => {
      cancelRecovery();
      tracker.step = appliedStep = undefined;
    },
    get gyroEnabled() {
      return gyroEnabled;
    },
    set gyroEnabled(enabled) {
      gyroEnabled = enabled;
    }
  };
}

// node_modules/tslib/tslib.es6.mjs
var extendStatics = function(d, b) {
  extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d2, b2) {
    d2.__proto__ = b2;
  } || function(d2, b2) {
    for (var p in b2)
      if (Object.prototype.hasOwnProperty.call(b2, p))
        d2[p] = b2[p];
  };
  return extendStatics(d, b);
};
function __extends(d, b) {
  if (typeof b !== "function" && b !== null)
    throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
  extendStatics(d, b);
  function __() {
    this.constructor = d;
  }
  d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __);
}
function __values(o2) {
  var s = typeof Symbol === "function" && Symbol.iterator, m = s && o2[s], i = 0;
  if (m)
    return m.call(o2);
  if (o2 && typeof o2.length === "number")
    return {
      next: function() {
        if (o2 && i >= o2.length)
          o2 = undefined;
        return { value: o2 && o2[i++], done: !o2 };
      }
    };
  throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
}
function __read(o2, n) {
  var m = typeof Symbol === "function" && o2[Symbol.iterator];
  if (!m)
    return o2;
  var i = m.call(o2), r, ar = [], e;
  try {
    while ((n === undefined || n-- > 0) && !(r = i.next()).done)
      ar.push(r.value);
  } catch (error) {
    e = { error };
  } finally {
    try {
      if (r && !r.done && (m = i["return"]))
        m.call(i);
    } finally {
      if (e)
        throw e.error;
    }
  }
  return ar;
}
function __spreadArray(to, from2, pack) {
  if (pack || arguments.length === 2)
    for (var i = 0, l = from2.length, ar;i < l; i++) {
      if (ar || !(i in from2)) {
        if (!ar)
          ar = Array.prototype.slice.call(from2, 0, i);
        ar[i] = from2[i];
      }
    }
  return to.concat(ar || Array.prototype.slice.call(from2));
}

// node_modules/rxjs/dist/esm5/internal/util/isFunction.js
function isFunction(value) {
  return typeof value === "function";
}

// node_modules/rxjs/dist/esm5/internal/util/createErrorClass.js
function createErrorClass(createImpl) {
  var _super = function(instance) {
    Error.call(instance);
    instance.stack = new Error().stack;
  };
  var ctorFunc = createImpl(_super);
  ctorFunc.prototype = Object.create(Error.prototype);
  ctorFunc.prototype.constructor = ctorFunc;
  return ctorFunc;
}

// node_modules/rxjs/dist/esm5/internal/util/UnsubscriptionError.js
var UnsubscriptionError = createErrorClass(function(_super) {
  return function UnsubscriptionErrorImpl(errors) {
    _super(this);
    this.message = errors ? errors.length + ` errors occurred during unsubscription:
` + errors.map(function(err, i) {
      return i + 1 + ") " + err.toString();
    }).join(`
  `) : "";
    this.name = "UnsubscriptionError";
    this.errors = errors;
  };
});

// node_modules/rxjs/dist/esm5/internal/util/arrRemove.js
function arrRemove(arr, item) {
  if (arr) {
    var index = arr.indexOf(item);
    0 <= index && arr.splice(index, 1);
  }
}

// node_modules/rxjs/dist/esm5/internal/Subscription.js
var Subscription = function() {
  function Subscription2(initialTeardown) {
    this.initialTeardown = initialTeardown;
    this.closed = false;
    this._parentage = null;
    this._finalizers = null;
  }
  Subscription2.prototype.unsubscribe = function() {
    var e_1, _a, e_2, _b;
    var errors;
    if (!this.closed) {
      this.closed = true;
      var _parentage = this._parentage;
      if (_parentage) {
        this._parentage = null;
        if (Array.isArray(_parentage)) {
          try {
            for (var _parentage_1 = __values(_parentage), _parentage_1_1 = _parentage_1.next();!_parentage_1_1.done; _parentage_1_1 = _parentage_1.next()) {
              var parent_1 = _parentage_1_1.value;
              parent_1.remove(this);
            }
          } catch (e_1_1) {
            e_1 = { error: e_1_1 };
          } finally {
            try {
              if (_parentage_1_1 && !_parentage_1_1.done && (_a = _parentage_1.return))
                _a.call(_parentage_1);
            } finally {
              if (e_1)
                throw e_1.error;
            }
          }
        } else {
          _parentage.remove(this);
        }
      }
      var initialFinalizer = this.initialTeardown;
      if (isFunction(initialFinalizer)) {
        try {
          initialFinalizer();
        } catch (e) {
          errors = e instanceof UnsubscriptionError ? e.errors : [e];
        }
      }
      var _finalizers = this._finalizers;
      if (_finalizers) {
        this._finalizers = null;
        try {
          for (var _finalizers_1 = __values(_finalizers), _finalizers_1_1 = _finalizers_1.next();!_finalizers_1_1.done; _finalizers_1_1 = _finalizers_1.next()) {
            var finalizer = _finalizers_1_1.value;
            try {
              execFinalizer(finalizer);
            } catch (err) {
              errors = errors !== null && errors !== undefined ? errors : [];
              if (err instanceof UnsubscriptionError) {
                errors = __spreadArray(__spreadArray([], __read(errors)), __read(err.errors));
              } else {
                errors.push(err);
              }
            }
          }
        } catch (e_2_1) {
          e_2 = { error: e_2_1 };
        } finally {
          try {
            if (_finalizers_1_1 && !_finalizers_1_1.done && (_b = _finalizers_1.return))
              _b.call(_finalizers_1);
          } finally {
            if (e_2)
              throw e_2.error;
          }
        }
      }
      if (errors) {
        throw new UnsubscriptionError(errors);
      }
    }
  };
  Subscription2.prototype.add = function(teardown) {
    var _a;
    if (teardown && teardown !== this) {
      if (this.closed) {
        execFinalizer(teardown);
      } else {
        if (teardown instanceof Subscription2) {
          if (teardown.closed || teardown._hasParent(this)) {
            return;
          }
          teardown._addParent(this);
        }
        (this._finalizers = (_a = this._finalizers) !== null && _a !== undefined ? _a : []).push(teardown);
      }
    }
  };
  Subscription2.prototype._hasParent = function(parent) {
    var _parentage = this._parentage;
    return _parentage === parent || Array.isArray(_parentage) && _parentage.includes(parent);
  };
  Subscription2.prototype._addParent = function(parent) {
    var _parentage = this._parentage;
    this._parentage = Array.isArray(_parentage) ? (_parentage.push(parent), _parentage) : _parentage ? [_parentage, parent] : parent;
  };
  Subscription2.prototype._removeParent = function(parent) {
    var _parentage = this._parentage;
    if (_parentage === parent) {
      this._parentage = null;
    } else if (Array.isArray(_parentage)) {
      arrRemove(_parentage, parent);
    }
  };
  Subscription2.prototype.remove = function(teardown) {
    var _finalizers = this._finalizers;
    _finalizers && arrRemove(_finalizers, teardown);
    if (teardown instanceof Subscription2) {
      teardown._removeParent(this);
    }
  };
  Subscription2.EMPTY = function() {
    var empty = new Subscription2;
    empty.closed = true;
    return empty;
  }();
  return Subscription2;
}();
var EMPTY_SUBSCRIPTION = Subscription.EMPTY;
function isSubscription(value) {
  return value instanceof Subscription || value && "closed" in value && isFunction(value.remove) && isFunction(value.add) && isFunction(value.unsubscribe);
}
function execFinalizer(finalizer) {
  if (isFunction(finalizer)) {
    finalizer();
  } else {
    finalizer.unsubscribe();
  }
}

// node_modules/rxjs/dist/esm5/internal/config.js
var config = {
  onUnhandledError: null,
  onStoppedNotification: null,
  Promise: undefined,
  useDeprecatedSynchronousErrorHandling: false,
  useDeprecatedNextContext: false
};

// node_modules/rxjs/dist/esm5/internal/scheduler/timeoutProvider.js
var timeoutProvider = {
  setTimeout: function(handler, timeout) {
    var args = [];
    for (var _i = 2;_i < arguments.length; _i++) {
      args[_i - 2] = arguments[_i];
    }
    var delegate = timeoutProvider.delegate;
    if (delegate === null || delegate === undefined ? undefined : delegate.setTimeout) {
      return delegate.setTimeout.apply(delegate, __spreadArray([handler, timeout], __read(args)));
    }
    return setTimeout.apply(undefined, __spreadArray([handler, timeout], __read(args)));
  },
  clearTimeout: function(handle) {
    var delegate = timeoutProvider.delegate;
    return ((delegate === null || delegate === undefined ? undefined : delegate.clearTimeout) || clearTimeout)(handle);
  },
  delegate: undefined
};

// node_modules/rxjs/dist/esm5/internal/util/reportUnhandledError.js
function reportUnhandledError(err) {
  timeoutProvider.setTimeout(function() {
    var onUnhandledError = config.onUnhandledError;
    if (onUnhandledError) {
      onUnhandledError(err);
    } else {
      throw err;
    }
  });
}

// node_modules/rxjs/dist/esm5/internal/util/noop.js
function noop() {}

// node_modules/rxjs/dist/esm5/internal/NotificationFactories.js
var COMPLETE_NOTIFICATION = function() {
  return createNotification("C", undefined, undefined);
}();
function errorNotification(error) {
  return createNotification("E", undefined, error);
}
function nextNotification(value) {
  return createNotification("N", value, undefined);
}
function createNotification(kind, value, error) {
  return {
    kind,
    value,
    error
  };
}

// node_modules/rxjs/dist/esm5/internal/util/errorContext.js
var context = null;
function errorContext(cb) {
  if (config.useDeprecatedSynchronousErrorHandling) {
    var isRoot = !context;
    if (isRoot) {
      context = { errorThrown: false, error: null };
    }
    cb();
    if (isRoot) {
      var _a = context, errorThrown = _a.errorThrown, error = _a.error;
      context = null;
      if (errorThrown) {
        throw error;
      }
    }
  } else {
    cb();
  }
}
function captureError(err) {
  if (config.useDeprecatedSynchronousErrorHandling && context) {
    context.errorThrown = true;
    context.error = err;
  }
}

// node_modules/rxjs/dist/esm5/internal/Subscriber.js
var Subscriber = function(_super) {
  __extends(Subscriber2, _super);
  function Subscriber2(destination) {
    var _this = _super.call(this) || this;
    _this.isStopped = false;
    if (destination) {
      _this.destination = destination;
      if (isSubscription(destination)) {
        destination.add(_this);
      }
    } else {
      _this.destination = EMPTY_OBSERVER;
    }
    return _this;
  }
  Subscriber2.create = function(next, error, complete) {
    return new SafeSubscriber(next, error, complete);
  };
  Subscriber2.prototype.next = function(value) {
    if (this.isStopped) {
      handleStoppedNotification(nextNotification(value), this);
    } else {
      this._next(value);
    }
  };
  Subscriber2.prototype.error = function(err) {
    if (this.isStopped) {
      handleStoppedNotification(errorNotification(err), this);
    } else {
      this.isStopped = true;
      this._error(err);
    }
  };
  Subscriber2.prototype.complete = function() {
    if (this.isStopped) {
      handleStoppedNotification(COMPLETE_NOTIFICATION, this);
    } else {
      this.isStopped = true;
      this._complete();
    }
  };
  Subscriber2.prototype.unsubscribe = function() {
    if (!this.closed) {
      this.isStopped = true;
      _super.prototype.unsubscribe.call(this);
      this.destination = null;
    }
  };
  Subscriber2.prototype._next = function(value) {
    this.destination.next(value);
  };
  Subscriber2.prototype._error = function(err) {
    try {
      this.destination.error(err);
    } finally {
      this.unsubscribe();
    }
  };
  Subscriber2.prototype._complete = function() {
    try {
      this.destination.complete();
    } finally {
      this.unsubscribe();
    }
  };
  return Subscriber2;
}(Subscription);
var _bind = Function.prototype.bind;
function bind(fn, thisArg) {
  return _bind.call(fn, thisArg);
}
var ConsumerObserver = function() {
  function ConsumerObserver2(partialObserver) {
    this.partialObserver = partialObserver;
  }
  ConsumerObserver2.prototype.next = function(value) {
    var partialObserver = this.partialObserver;
    if (partialObserver.next) {
      try {
        partialObserver.next(value);
      } catch (error) {
        handleUnhandledError(error);
      }
    }
  };
  ConsumerObserver2.prototype.error = function(err) {
    var partialObserver = this.partialObserver;
    if (partialObserver.error) {
      try {
        partialObserver.error(err);
      } catch (error) {
        handleUnhandledError(error);
      }
    } else {
      handleUnhandledError(err);
    }
  };
  ConsumerObserver2.prototype.complete = function() {
    var partialObserver = this.partialObserver;
    if (partialObserver.complete) {
      try {
        partialObserver.complete();
      } catch (error) {
        handleUnhandledError(error);
      }
    }
  };
  return ConsumerObserver2;
}();
var SafeSubscriber = function(_super) {
  __extends(SafeSubscriber2, _super);
  function SafeSubscriber2(observerOrNext, error, complete) {
    var _this = _super.call(this) || this;
    var partialObserver;
    if (isFunction(observerOrNext) || !observerOrNext) {
      partialObserver = {
        next: observerOrNext !== null && observerOrNext !== undefined ? observerOrNext : undefined,
        error: error !== null && error !== undefined ? error : undefined,
        complete: complete !== null && complete !== undefined ? complete : undefined
      };
    } else {
      var context_1;
      if (_this && config.useDeprecatedNextContext) {
        context_1 = Object.create(observerOrNext);
        context_1.unsubscribe = function() {
          return _this.unsubscribe();
        };
        partialObserver = {
          next: observerOrNext.next && bind(observerOrNext.next, context_1),
          error: observerOrNext.error && bind(observerOrNext.error, context_1),
          complete: observerOrNext.complete && bind(observerOrNext.complete, context_1)
        };
      } else {
        partialObserver = observerOrNext;
      }
    }
    _this.destination = new ConsumerObserver(partialObserver);
    return _this;
  }
  return SafeSubscriber2;
}(Subscriber);
function handleUnhandledError(error) {
  if (config.useDeprecatedSynchronousErrorHandling) {
    captureError(error);
  } else {
    reportUnhandledError(error);
  }
}
function defaultErrorHandler(err) {
  throw err;
}
function handleStoppedNotification(notification, subscriber) {
  var onStoppedNotification = config.onStoppedNotification;
  onStoppedNotification && timeoutProvider.setTimeout(function() {
    return onStoppedNotification(notification, subscriber);
  });
}
var EMPTY_OBSERVER = {
  closed: true,
  next: noop,
  error: defaultErrorHandler,
  complete: noop
};

// node_modules/rxjs/dist/esm5/internal/symbol/observable.js
var observable = function() {
  return typeof Symbol === "function" && Symbol.observable || "@@observable";
}();

// node_modules/rxjs/dist/esm5/internal/util/identity.js
function identity2(x) {
  return x;
}

// node_modules/rxjs/dist/esm5/internal/util/pipe.js
function pipeFromArray(fns) {
  if (fns.length === 0) {
    return identity2;
  }
  if (fns.length === 1) {
    return fns[0];
  }
  return function piped(input) {
    return fns.reduce(function(prev, fn) {
      return fn(prev);
    }, input);
  };
}

// node_modules/rxjs/dist/esm5/internal/Observable.js
var Observable = function() {
  function Observable2(subscribe) {
    if (subscribe) {
      this._subscribe = subscribe;
    }
  }
  Observable2.prototype.lift = function(operator) {
    var observable2 = new Observable2;
    observable2.source = this;
    observable2.operator = operator;
    return observable2;
  };
  Observable2.prototype.subscribe = function(observerOrNext, error, complete) {
    var _this = this;
    var subscriber = isSubscriber(observerOrNext) ? observerOrNext : new SafeSubscriber(observerOrNext, error, complete);
    errorContext(function() {
      var _a = _this, operator = _a.operator, source = _a.source;
      subscriber.add(operator ? operator.call(subscriber, source) : source ? _this._subscribe(subscriber) : _this._trySubscribe(subscriber));
    });
    return subscriber;
  };
  Observable2.prototype._trySubscribe = function(sink) {
    try {
      return this._subscribe(sink);
    } catch (err) {
      sink.error(err);
    }
  };
  Observable2.prototype.forEach = function(next, promiseCtor) {
    var _this = this;
    promiseCtor = getPromiseCtor(promiseCtor);
    return new promiseCtor(function(resolve, reject) {
      var subscriber = new SafeSubscriber({
        next: function(value) {
          try {
            next(value);
          } catch (err) {
            reject(err);
            subscriber.unsubscribe();
          }
        },
        error: reject,
        complete: resolve
      });
      _this.subscribe(subscriber);
    });
  };
  Observable2.prototype._subscribe = function(subscriber) {
    var _a;
    return (_a = this.source) === null || _a === undefined ? undefined : _a.subscribe(subscriber);
  };
  Observable2.prototype[observable] = function() {
    return this;
  };
  Observable2.prototype.pipe = function() {
    var operations = [];
    for (var _i = 0;_i < arguments.length; _i++) {
      operations[_i] = arguments[_i];
    }
    return pipeFromArray(operations)(this);
  };
  Observable2.prototype.toPromise = function(promiseCtor) {
    var _this = this;
    promiseCtor = getPromiseCtor(promiseCtor);
    return new promiseCtor(function(resolve, reject) {
      var value;
      _this.subscribe(function(x) {
        return value = x;
      }, function(err) {
        return reject(err);
      }, function() {
        return resolve(value);
      });
    });
  };
  Observable2.create = function(subscribe) {
    return new Observable2(subscribe);
  };
  return Observable2;
}();
function getPromiseCtor(promiseCtor) {
  var _a;
  return (_a = promiseCtor !== null && promiseCtor !== undefined ? promiseCtor : config.Promise) !== null && _a !== undefined ? _a : Promise;
}
function isObserver(value) {
  return value && isFunction(value.next) && isFunction(value.error) && isFunction(value.complete);
}
function isSubscriber(value) {
  return value && value instanceof Subscriber || isObserver(value) && isSubscription(value);
}
// node_modules/rxjs/dist/esm5/internal/util/ObjectUnsubscribedError.js
var ObjectUnsubscribedError = createErrorClass(function(_super) {
  return function ObjectUnsubscribedErrorImpl() {
    _super(this);
    this.name = "ObjectUnsubscribedError";
    this.message = "object unsubscribed";
  };
});

// node_modules/rxjs/dist/esm5/internal/Subject.js
var Subject = function(_super) {
  __extends(Subject2, _super);
  function Subject2() {
    var _this = _super.call(this) || this;
    _this.closed = false;
    _this.currentObservers = null;
    _this.observers = [];
    _this.isStopped = false;
    _this.hasError = false;
    _this.thrownError = null;
    return _this;
  }
  Subject2.prototype.lift = function(operator) {
    var subject = new AnonymousSubject(this, this);
    subject.operator = operator;
    return subject;
  };
  Subject2.prototype._throwIfClosed = function() {
    if (this.closed) {
      throw new ObjectUnsubscribedError;
    }
  };
  Subject2.prototype.next = function(value) {
    var _this = this;
    errorContext(function() {
      var e_1, _a;
      _this._throwIfClosed();
      if (!_this.isStopped) {
        if (!_this.currentObservers) {
          _this.currentObservers = Array.from(_this.observers);
        }
        try {
          for (var _b = __values(_this.currentObservers), _c = _b.next();!_c.done; _c = _b.next()) {
            var observer = _c.value;
            observer.next(value);
          }
        } catch (e_1_1) {
          e_1 = { error: e_1_1 };
        } finally {
          try {
            if (_c && !_c.done && (_a = _b.return))
              _a.call(_b);
          } finally {
            if (e_1)
              throw e_1.error;
          }
        }
      }
    });
  };
  Subject2.prototype.error = function(err) {
    var _this = this;
    errorContext(function() {
      _this._throwIfClosed();
      if (!_this.isStopped) {
        _this.hasError = _this.isStopped = true;
        _this.thrownError = err;
        var observers = _this.observers;
        while (observers.length) {
          observers.shift().error(err);
        }
      }
    });
  };
  Subject2.prototype.complete = function() {
    var _this = this;
    errorContext(function() {
      _this._throwIfClosed();
      if (!_this.isStopped) {
        _this.isStopped = true;
        var observers = _this.observers;
        while (observers.length) {
          observers.shift().complete();
        }
      }
    });
  };
  Subject2.prototype.unsubscribe = function() {
    this.isStopped = this.closed = true;
    this.observers = this.currentObservers = null;
  };
  Object.defineProperty(Subject2.prototype, "observed", {
    get: function() {
      var _a;
      return ((_a = this.observers) === null || _a === undefined ? undefined : _a.length) > 0;
    },
    enumerable: false,
    configurable: true
  });
  Subject2.prototype._trySubscribe = function(subscriber) {
    this._throwIfClosed();
    return _super.prototype._trySubscribe.call(this, subscriber);
  };
  Subject2.prototype._subscribe = function(subscriber) {
    this._throwIfClosed();
    this._checkFinalizedStatuses(subscriber);
    return this._innerSubscribe(subscriber);
  };
  Subject2.prototype._innerSubscribe = function(subscriber) {
    var _this = this;
    var _a = this, hasError = _a.hasError, isStopped = _a.isStopped, observers = _a.observers;
    if (hasError || isStopped) {
      return EMPTY_SUBSCRIPTION;
    }
    this.currentObservers = null;
    observers.push(subscriber);
    return new Subscription(function() {
      _this.currentObservers = null;
      arrRemove(observers, subscriber);
    });
  };
  Subject2.prototype._checkFinalizedStatuses = function(subscriber) {
    var _a = this, hasError = _a.hasError, thrownError = _a.thrownError, isStopped = _a.isStopped;
    if (hasError) {
      subscriber.error(thrownError);
    } else if (isStopped) {
      subscriber.complete();
    }
  };
  Subject2.prototype.asObservable = function() {
    var observable2 = new Observable;
    observable2.source = this;
    return observable2;
  };
  Subject2.create = function(destination, source) {
    return new AnonymousSubject(destination, source);
  };
  return Subject2;
}(Observable);
var AnonymousSubject = function(_super) {
  __extends(AnonymousSubject2, _super);
  function AnonymousSubject2(destination, source) {
    var _this = _super.call(this) || this;
    _this.destination = destination;
    _this.source = source;
    return _this;
  }
  AnonymousSubject2.prototype.next = function(value) {
    var _a, _b;
    (_b = (_a = this.destination) === null || _a === undefined ? undefined : _a.next) === null || _b === undefined || _b.call(_a, value);
  };
  AnonymousSubject2.prototype.error = function(err) {
    var _a, _b;
    (_b = (_a = this.destination) === null || _a === undefined ? undefined : _a.error) === null || _b === undefined || _b.call(_a, err);
  };
  AnonymousSubject2.prototype.complete = function() {
    var _a, _b;
    (_b = (_a = this.destination) === null || _a === undefined ? undefined : _a.complete) === null || _b === undefined || _b.call(_a);
  };
  AnonymousSubject2.prototype._subscribe = function(subscriber) {
    var _a, _b;
    return (_b = (_a = this.source) === null || _a === undefined ? undefined : _a.subscribe(subscriber)) !== null && _b !== undefined ? _b : EMPTY_SUBSCRIPTION;
  };
  return AnonymousSubject2;
}(Subject);
// node_modules/rxjs/dist/esm5/internal/scheduler/dateTimestampProvider.js
var dateTimestampProvider = {
  now: function() {
    return (dateTimestampProvider.delegate || Date).now();
  },
  delegate: undefined
};

// node_modules/rxjs/dist/esm5/internal/ReplaySubject.js
var ReplaySubject = function(_super) {
  __extends(ReplaySubject2, _super);
  function ReplaySubject2(_bufferSize, _windowTime, _timestampProvider) {
    if (_bufferSize === undefined) {
      _bufferSize = Infinity;
    }
    if (_windowTime === undefined) {
      _windowTime = Infinity;
    }
    if (_timestampProvider === undefined) {
      _timestampProvider = dateTimestampProvider;
    }
    var _this = _super.call(this) || this;
    _this._bufferSize = _bufferSize;
    _this._windowTime = _windowTime;
    _this._timestampProvider = _timestampProvider;
    _this._buffer = [];
    _this._infiniteTimeWindow = true;
    _this._infiniteTimeWindow = _windowTime === Infinity;
    _this._bufferSize = Math.max(1, _bufferSize);
    _this._windowTime = Math.max(1, _windowTime);
    return _this;
  }
  ReplaySubject2.prototype.next = function(value) {
    var _a = this, isStopped = _a.isStopped, _buffer = _a._buffer, _infiniteTimeWindow = _a._infiniteTimeWindow, _timestampProvider = _a._timestampProvider, _windowTime = _a._windowTime;
    if (!isStopped) {
      _buffer.push(value);
      !_infiniteTimeWindow && _buffer.push(_timestampProvider.now() + _windowTime);
    }
    this._trimBuffer();
    _super.prototype.next.call(this, value);
  };
  ReplaySubject2.prototype._subscribe = function(subscriber) {
    this._throwIfClosed();
    this._trimBuffer();
    var subscription = this._innerSubscribe(subscriber);
    var _a = this, _infiniteTimeWindow = _a._infiniteTimeWindow, _buffer = _a._buffer;
    var copy = _buffer.slice();
    for (var i = 0;i < copy.length && !subscriber.closed; i += _infiniteTimeWindow ? 1 : 2) {
      subscriber.next(copy[i]);
    }
    this._checkFinalizedStatuses(subscriber);
    return subscription;
  };
  ReplaySubject2.prototype._trimBuffer = function() {
    var _a = this, _bufferSize = _a._bufferSize, _timestampProvider = _a._timestampProvider, _buffer = _a._buffer, _infiniteTimeWindow = _a._infiniteTimeWindow;
    var adjustedBufferSize = (_infiniteTimeWindow ? 1 : 2) * _bufferSize;
    _bufferSize < Infinity && adjustedBufferSize < _buffer.length && _buffer.splice(0, _buffer.length - adjustedBufferSize);
    if (!_infiniteTimeWindow) {
      var now = _timestampProvider.now();
      var last = 0;
      for (var i = 1;i < _buffer.length && _buffer[i] <= now; i += 2) {
        last = i;
      }
      last && _buffer.splice(0, last + 1);
    }
  };
  return ReplaySubject2;
}(Subject);
// src/lib/info-stream.ts
class CubeInfoStream extends Observable {
  next;
  complete;
  constructor() {
    const stream = new Subject;
    const latest = new Map;
    let completed = false;
    super((observer) => {
      const cached = [...latest.values()];
      if (completed) {
        for (const event of cached) {
          if (!observer.closed) {
            observer.next(event);
          }
        }
        observer.complete();
        return;
      }
      const subscription = stream.subscribe(observer);
      for (const event of cached) {
        if (!observer.closed) {
          observer.next(event);
        }
      }
      return subscription;
    });
    this.next = (event) => {
      if (stream.isStopped) {
        return;
      }
      const previous = latest.get(event.type);
      if (event.type === "device" && previous?.type === "device") {
        event = {
          ...previous,
          ...event,
          name: event.name ?? previous.name,
          hardwareVersion: event.hardwareVersion ?? previous.hardwareVersion,
          firmwareVersion: event.firmwareVersion ?? previous.firmwareVersion,
          data: { ...previous.data, ...event.data }
        };
      }
      latest.set(event.type, event);
      stream.next(event);
    };
    this.complete = () => {
      completed = true;
      stream.complete();
    };
  }
}

// src/lib/gatt-queue.ts
class GattOperationQueue {
  tail = Promise.resolve();
  enqueue(operation) {
    const result = this.tail.then(operation);
    this.tail = result.catch(() => {});
    return result;
  }
}

// src/lib/session.ts
function createSession(device, protocol, capabilities, options = {}) {
  const events = {
    state: new ReplaySubject(1),
    moves: new Subject,
    info: new CubeInfoStream,
    orientation: new ReplaySubject(1),
    connection: new ReplaySubject(1),
    history: new Subject,
    diagnostics: new Subject,
    protocol: new Subject
  };
  let closed = false;
  let pattern;
  const queue2 = new GattOperationQueue;
  const disposers = [];
  const stopped = new Set;
  const check = () => {
    if (closed || options.signal?.aborted) {
      throw new Error("Cube connection is closed");
    }
  };
  const close = () => {
    if (closed) {
      return;
    }
    closed = true;
    for (const dispose of disposers.splice(0)) {
      dispose();
    }
    for (const reject of stopped) {
      reject(new Error("Cube disconnected"));
    }
    stopped.clear();
    events.connection.next({ type: "disconnected" });
    Object.values(events).forEach((subject) => {
      subject.complete();
    });
  };
  device.addEventListener("gattserverdisconnected", close);
  disposers.push(() => device.removeEventListener("gattserverdisconnected", close));
  const disconnect = async () => {
    close();
    device.gatt?.disconnect();
  };
  const abort = () => {
    disconnect();
  };
  options.signal?.addEventListener("abort", abort, { once: true });
  disposers.push(() => options.signal?.removeEventListener("abort", abort));
  const session = {
    device,
    protocol,
    capabilities,
    events,
    disconnect,
    check,
    get closed() {
      return closed;
    },
    cleanup: (fn) => {
      if (closed) {
        fn();
      } else {
        disposers.push(fn);
      }
    },
    diagnostic(message, type = "error", missingMoves) {
      events.diagnostics.next({ type, message, missingMoves });
    },
    async operation(fn) {
      check();
      return queue2.enqueue(async () => {
        check();
        let timer2;
        let onStop;
        const cancelled = new Promise((_, reject) => {
          onStop = reject;
          stopped.add(onStop);
          timer2 = setTimeout(() => {
            reject(new Error("Bluetooth operation timed out"));
            disconnect();
          }, options.timeoutMs ?? 8000);
        });
        try {
          const value = await Promise.race([fn(), cancelled]);
          check();
          return value;
        } finally {
          clearTimeout(timer2);
          if (onStop) {
            stopped.delete(onStop);
          }
        }
      });
    },
    async write(characteristic, bytes, preferResponse = false) {
      return session.operation(async () => {
        const buffer2 = bytes.slice().buffer;
        if (preferResponse && characteristic.properties.write && characteristic.writeValueWithResponse) {
          await characteristic.writeValueWithResponse(buffer2);
        } else if (characteristic.properties.writeWithoutResponse) {
          await characteristic.writeValueWithoutResponse(buffer2);
        } else if (characteristic.writeValueWithResponse) {
          await characteristic.writeValueWithResponse(buffer2);
        } else {
          await characteristic.writeValue(buffer2);
        }
      });
    },
    async notify(characteristic, handle) {
      const listener = () => {
        if (closed || !characteristic.value) {
          return;
        }
        try {
          handle(dataViewBytes(characteristic.value));
        } catch (error) {
          session.diagnostic(error instanceof Error ? error.message : String(error));
        }
      };
      characteristic.addEventListener("characteristicvaluechanged", listener);
      session.cleanup(() => characteristic.removeEventListener("characteristicvaluechanged", listener));
      await session.operation(() => characteristic.startNotifications());
    },
    state(facelets, step, type = "status") {
      pattern = faceletsToPattern(facelets);
      events.state.next({ type, facelets, pattern, step });
    },
    move(move, apply = true) {
      if (!/^[URFDLBMES](2|')?$/.test(move.move)) {
        throw new Error("Invalid move received");
      }
      if (pattern && apply) {
        pattern = pattern.applyMove(move.move);
        events.state.next({
          type: "state",
          pattern,
          facelets: patternToFacelets(pattern),
          step: move.step
        });
      }
      events.moves.next(move);
    },
    orientation(quaternion, angularVelocity) {
      const length = Math.hypot(quaternion.x, quaternion.y, quaternion.z, quaternion.w);
      if (!Number.isFinite(length) || length < 0.001) {
        throw new Error("Invalid orientation quaternion");
      }
      events.orientation.next({
        type: "orientation",
        quaternion: {
          x: quaternion.x / length,
          y: quaternion.y / length,
          z: quaternion.z / length,
          w: quaternion.w / length
        },
        angularVelocity,
        localTimestamp: performance.now()
      });
    },
    waitFor(test, timeoutMessage) {
      if (closed || options.signal?.aborted) {
        return Promise.reject(new Error("Cube connection is closed"));
      }
      return new Promise((resolve, reject) => {
        let done = false;
        const finish = (result) => {
          if (done) {
            return;
          }
          done = true;
          clearTimeout(timer2);
          subscription.unsubscribe();
          stopped.delete(onStop);
          if (result instanceof Error) {
            reject(result);
          } else {
            resolve(result);
          }
        };
        const onStop = (error) => finish(error);
        const subscription = events.protocol.subscribe((event) => {
          if (test(event)) {
            finish(event);
          }
        });
        const timer2 = setTimeout(() => finish(new Error(timeoutMessage ?? `No valid response from ${device.name ?? "cube"}; check its MAC address and protocol.`)), options.timeoutMs ?? 8000);
        stopped.add(onStop);
      });
    }
  };
  return session;
}

// src/lib/packet-cipher.ts
var import_aes_js = __toESM(require_aes_js(), 1);

// src/lib/mac.ts
function normalizeMac(mac) {
  const compact = mac.trim().replace(/[:-]/g, "");
  if (!/^[0-9a-f]{12}$/i.test(compact)) {
    throw new Error("A full Bluetooth MAC address is required (AA:BB:CC:DD:EE:FF).");
  }
  return Array.from({ length: 6 }, (_, index) => compact.slice(index * 2, index * 2 + 2).toUpperCase()).join(":");
}
function macBytes(mac) {
  return normalizeMac(mac).split(":").map((x) => parseInt(x, 16));
}

// src/lib/packet-cipher.ts
class PacketCipher {
  ecb;
  alignedCBC;
  key;
  iv;
  constructor(key, iv, mac, ecb = false, alignedCBC = true) {
    this.ecb = ecb;
    this.alignedCBC = alignedCBC;
    if (key.length !== 16 || iv.length !== 16) {
      throw new Error("Invalid AES key/IV");
    }
    this.key = Uint8Array.from(key);
    this.iv = Uint8Array.from(iv);
    if (mac) {
      const salt = macBytes(mac);
      for (let i = 0;i < 6; i++) {
        const value = salt[ecb ? i : 5 - i];
        this.key[i] = (this.key[i] + value) % (ecb ? 256 : 255);
        this.iv[i] = (this.iv[i] + value) % (ecb ? 256 : 255);
      }
    }
  }
  block(data, offset, encrypt) {
    const cipher = this.ecb ? new import_aes_js.ModeOfOperation.ecb(this.key) : new import_aes_js.ModeOfOperation.cbc(this.key, this.iv);
    data.set(encrypt ? cipher.encrypt(data.slice(offset, offset + 16)) : cipher.decrypt(data.slice(offset, offset + 16)), offset);
  }
  encrypt(input) {
    if (input.length < 16) {
      throw new Error("Encrypted packets require at least 16 bytes");
    }
    const data = input.slice();
    this.block(data, 0, true);
    if (data.length > 16) {
      this.block(data, data.length - 16, true);
    }
    return data;
  }
  decrypt(input) {
    if (input.length < 16) {
      throw new Error("Truncated encrypted packet");
    }
    const data = input.slice();
    if (this.alignedCBC && data.length % 16 === 0) {
      const cipher = this.ecb ? new import_aes_js.ModeOfOperation.ecb(this.key) : new import_aes_js.ModeOfOperation.cbc(this.key, this.iv);
      return cipher.decrypt(data);
    }
    if (data.length > 16) {
      this.block(data, data.length - 16, false);
    }
    this.block(data, 0, false);
    return data;
  }
}

// src/moyu/mac.ts
function moyuMacCandidates(address, name) {
  const suffix = address.length <= 5 ? address.replace(":", "") : /_([0-9a-f]{4})$/i.exec(name ?? "")?.[1];
  const preferred = address.length > 5 ? [normalizeMac(address)] : [];
  if (suffix && /^[0-9a-f]{4}$/i.test(suffix)) {
    const prefixes = /^WCU_MY33_/i.test(name ?? "") ? [2, 1, 0] : [1, 0, 2];
    preferred.push(...prefixes.map((v) => normalizeMac(`CF:30:16:0${v}:${suffix.slice(0, 2)}:${suffix.slice(2)}`)));
  }
  return [...new Set(preferred)];
}
function moyuProbePacket(candidate, candidates, opcode) {
  const request = moyuCommand(opcode);
  for (let nonce = 0;nonce < 65536; nonce++) {
    request[18] = nonce >> 8;
    request[19] = nonce & 255;
    const packet = candidate.encrypt(request);
    if (candidates.every((other) => other === candidate || other.decrypt(packet)[0] < 128)) {
      return packet;
    }
  }
  throw new Error("Unable to construct a MoYu address probe");
}

// src/moyu/index.ts
async function initCube(device, macAddress, options = {}) {
  if (macAddress.length > 5) {
    macAddress = normalizeMac(macAddress);
  }
  await cubeStateReady;
  let version = options.protocol === "moyu-v4" ? 4 : 5;
  const capabilities = {
    battery: true,
    state: true,
    reset: true,
    history: true,
    orientation: true,
    gyroControl: version === 5,
    rename: version === 5
  };
  const addresses = options.macAddress ? [normalizeMac(macAddress)] : moyuMacCandidates(macAddress, device.name);
  const candidates = addresses.map((mac) => new PacketCipher(KEY, IV, mac, false, false));
  const probeKeys = [
    ...candidates,
    ...moyuMacCandidates(macAddress, device.name).filter((mac) => !addresses.includes(mac)).map((mac) => new PacketCipher(KEY, IV, mac, false, false))
  ];
  const session = createSession(device, `moyu-v${version}`, capabilities, options);
  let cipher;
  let write;
  const send = (bytes) => {
    if (!cipher) {
      throw new Error("MoYu handshake is incomplete");
    }
    return session.write(write, cipher.encrypt(bytes));
  };
  const requestHistory = (step, count2) => {
    if (!Number.isInteger(step) || step < 0 || step > 255 || !Number.isInteger(count2) || count2 < 1 || count2 > 27) {
      throw new Error("History requires step 0–255 and count 1–27");
    }
    return send(version === 4 ? moyuCommand(168 /* CubeMoveHistory */, count2, step) : moyuCommand(168 /* CubeMoveHistory */, step));
  };
  const processor = createMoyuProcessor(session, () => version, {
    requestState: () => send(moyuCommand(163 /* CubeStatus */)),
    requestHistory
  });
  const commands = {
    disconnect: session.disconnect,
    sync: async () => {
      processor.reset();
      await send(moyuReset(version));
      await commands.freshState();
    },
    freshState: () => send(moyuCommand(163 /* CubeStatus */)),
    requestBattery: () => send(moyuCommand(164 /* CubePower */)),
    requestInfo: () => send(moyuCommand(161 /* CubeInfo */)),
    requestHistory
  };
  try {
    session.check();
    const server = await session.operation(async () => {
      const server2 = await device.gatt?.connect();
      if (session.closed) {
        device.gatt?.disconnect();
      }
      return server2;
    });
    if (!server) {
      throw new Error("Bluetooth GATT unavailable");
    }
    const service = await session.operation(() => server.getPrimaryService(MOYU_SERVICE));
    const read = await session.operation(() => service.getCharacteristic(MOYU_READ_CHARACTERISTIC));
    write = await session.operation(() => service.getCharacteristic(MOYU_WRITE_CHARACTERISTIC));
    const identityReady = session.waitFor((event) => event.opcode === 161 /* CubeInfo */, `No device information received from ${device.name ?? "MoYu"}. Wake the cube and close other cube apps; if it still fails, check its full MAC address.`);
    identityReady.catch(() => {});
    const handshake = createMoyuHandshake(candidates, options.protocol ? [version] : [5, 4], (identity5, packet) => session.events.protocol.next({
      type: "protocol",
      protocol: session.protocol,
      opcode: 161 /* CubeInfo */,
      data: { name: packet.name },
      raw: identity5.raw
    }), (ready2) => {
      cipher = ready2.cipher;
      version = ready2.version;
      session.protocol = `moyu-v${version}`;
      capabilities.gyroControl = capabilities.rename = version === 5;
      processor.processPacket(parseMoyu(ready2.raw, version), ready2.raw);
      processor.processPacket(ready2.packet, ready2.stateRaw);
    });
    await session.notify(read, (encrypted) => {
      if (!cipher) {
        handshake.receive(encrypted);
        return;
      }
      const raw = cipher.decrypt(encrypted);
      processor.processPacket(parseMoyu(raw, version), raw);
    });
    const ready = session.waitFor((event) => event.opcode === 163 /* CubeStatus */, `No valid initial state received from ${device.name ?? "MoYu"}. Check the protocol selection and retry the connection.`);
    ready.catch(() => {});
    options.onProgress?.("Initializing MoYu and checking its automatic address candidates…");
    const pauseMs = Math.min(350, Math.max(1, (options.timeoutMs ?? 8000) / (candidates.length * 4)));
    await probeMoyuCandidates(candidates, () => handshake.identity !== undefined, (candidate) => session.write(write, moyuProbePacket(candidate, probeKeys, 161 /* CubeInfo */), true), identityReady, pauseMs);
    await identityReady;
    const identity4 = handshake.identity;
    if (!identity4) {
      throw new Error("MoYu identity handshake is incomplete");
    }
    options.onProgress?.("MoYu identified; reading its initial cube state…");
    await probeMoyuCandidates([identity4.cipher], () => handshake.ready !== undefined, (candidate) => session.write(write, candidate.encrypt(moyuCommand(163 /* CubeStatus */)), true), ready, pauseMs);
    await ready;
    if (version === 4) {
      commands.requestMoveTimes = (step, count2) => {
        if (!Number.isInteger(count2) || count2 < 1 || count2 > 8) {
          throw new Error("MoYu V4 returns at most 8 move durations");
        }
        return send(moyuCommand(169 /* CubeMoveTime */, count2, step));
      };
    }
    if (version === 5) {
      commands.setGyro = async (enabled) => {
        await send(moyuCommand(172 /* CubeGyroOperation */, 0, enabled ? 1 : 0));
        processor.gyroEnabled = enabled;
      };
      commands.calibrateGyro = () => send(moyuCommand(172 /* CubeGyroOperation */, 1, processor.gyroEnabled ? 1 : 0));
      commands.rename = (name) => {
        if (!/^[\x20-\x7e]{1,18}$/.test(name)) {
          throw new Error("Cube name must contain 1–18 ASCII characters");
        }
        return send(moyuCommand(173 /* CubeChangeName */, name.length, ...Array.from(name, (c) => c.charCodeAt(0))));
      };
    }
    await send(moyuCommand(161 /* CubeInfo */));
    await send(moyuCommand(164 /* CubePower */));
    session.events.connection.next({ type: "connected" });
    return {
      device,
      protocol: session.protocol,
      capabilities,
      events: session.events,
      commands,
      macAddress: addresses[candidates.indexOf(identity4.cipher)]
    };
  } catch (error) {
    await session.disconnect();
    throw error;
  }
}
var MOYU = {
  names: ["WCU_MY3", "WCU_MY00", "WCU_MY01", "WCU_MY02"],
  services: [MOYU_SERVICE],
  characteristics: [MOYU_READ_CHARACTERISTIC, MOYU_WRITE_CHARACTERISTIC],
  initCube,
  getMacAddress: async (device) => {
    const suffix = /_([\da-f]{4})$/i.exec(device.name ?? "");
    return suffix ? `${suffix[1].slice(0, 2)}:${suffix[1].slice(2)}` : null;
  }
};

// src/lib/crc.ts
var TABLE = [
  0,
  49345,
  49537,
  320,
  49921,
  960,
  640,
  49729,
  50689,
  1728,
  1920,
  51009,
  1280,
  50625,
  50305,
  1088,
  52225,
  3264,
  3456,
  52545,
  3840,
  53185,
  52865,
  3648,
  2560,
  51905,
  52097,
  2880,
  51457,
  2496,
  2176,
  51265,
  55297,
  6336,
  6528,
  55617,
  6912,
  56257,
  55937,
  6720,
  7680,
  57025,
  57217,
  8000,
  56577,
  7616,
  7296,
  56385,
  5120,
  54465,
  54657,
  5440,
  55041,
  6080,
  5760,
  54849,
  53761,
  4800,
  4992,
  54081,
  4352,
  53697,
  53377,
  4160,
  61441,
  12480,
  12672,
  61761,
  13056,
  62401,
  62081,
  12864,
  13824,
  63169,
  63361,
  14144,
  62721,
  13760,
  13440,
  62529,
  15360,
  64705,
  64897,
  15680,
  65281,
  16320,
  16000,
  65089,
  64001,
  15040,
  15232,
  64321,
  14592,
  63937,
  63617,
  14400,
  10240,
  59585,
  59777,
  10560,
  60161,
  11200,
  10880,
  59969,
  60929,
  11968,
  12160,
  61249,
  11520,
  60865,
  60545,
  11328,
  58369,
  9408,
  9600,
  58689,
  9984,
  59329,
  59009,
  9792,
  8704,
  58049,
  58241,
  9024,
  57601,
  8640,
  8320,
  57409,
  40961,
  24768,
  24960,
  41281,
  25344,
  41921,
  41601,
  25152,
  26112,
  42689,
  42881,
  26432,
  42241,
  26048,
  25728,
  42049,
  27648,
  44225,
  44417,
  27968,
  44801,
  28608,
  28288,
  44609,
  43521,
  27328,
  27520,
  43841,
  26880,
  43457,
  43137,
  26688,
  30720,
  47297,
  47489,
  31040,
  47873,
  31680,
  31360,
  47681,
  48641,
  32448,
  32640,
  48961,
  32000,
  48577,
  48257,
  31808,
  46081,
  29888,
  30080,
  46401,
  30464,
  47041,
  46721,
  30272,
  29184,
  45761,
  45953,
  29504,
  45313,
  29120,
  28800,
  45121,
  20480,
  37057,
  37249,
  20800,
  37633,
  21440,
  21120,
  37441,
  38401,
  22208,
  22400,
  38721,
  21760,
  38337,
  38017,
  21568,
  39937,
  23744,
  23936,
  40257,
  24320,
  40897,
  40577,
  24128,
  23040,
  39617,
  39809,
  23360,
  39169,
  22976,
  22656,
  38977,
  34817,
  18624,
  18816,
  35137,
  19200,
  35777,
  35457,
  19008,
  19968,
  36545,
  36737,
  20288,
  36097,
  19904,
  19584,
  35905,
  17408,
  33985,
  34177,
  17728,
  34561,
  18368,
  18048,
  34369,
  33281,
  17088,
  17280,
  33601,
  16640,
  33217,
  32897,
  16448
];
if (typeof Int32Array !== "undefined") {
  TABLE = new Int32Array(TABLE);
}
var crc16modbus = (current) => {
  let crc = 65535;
  for (let index = 0;index < current.length; index++) {
    crc = (TABLE[(crc ^ current[index]) & 255] ^ crc >> 8) & 65535;
  }
  return crc;
};
var crc_default = crc16modbus;

// src/qysc/protocol.ts
var import_aes_js2 = __toESM(require_aes_js(), 1);
var QYSC_AES_KEY = new Uint8Array([
  87,
  177,
  249,
  171,
  205,
  90,
  232,
  167,
  156,
  185,
  140,
  231,
  87,
  140,
  81,
  8
]);
var QYSC_MAGIC_BYTE = 254;
var crypter = new import_aes_js2.ModeOfOperation.ecb(QYSC_AES_KEY);
function getPacket(message) {
  const packetLength = 1 + 1 + message.length + 2;
  const padding = (16 - packetLength % 16) % 16;
  const packet = new Uint8Array(packetLength + padding);
  packet.set([QYSC_MAGIC_BYTE, packetLength], 0);
  packet.set(message, 2);
  const checksum = crc_default(packet.slice(0, packetLength - 2));
  packet.set([checksum & 255, checksum >> 8 & 255], packetLength - 2);
  return crypter.encrypt(packet);
}
function helloPacket(mac) {
  const message = new Uint8Array(11 + mac.length);
  message.set([0, 107, 1, 0, 0, 34, 6, 0, 2, 8, 0]);
  message.set(mac.slice().reverse(), 11);
  return getPacket(message);
}
function ackPacket(originalMessage) {
  const ackPart = originalMessage.slice(2, 7);
  return getPacket(ackPart);
}
function freshStatePacket() {
  return getPacket(Uint8Array.from([5, 5, 5, 5, 5]));
}
function syncPacket(state) {
  const message = new Uint8Array(state.length + 7);
  message.set([4, 23, 136, 139, 29]);
  message.set(state, 5);
  message.set([0, 0], state.length + 5);
  return getPacket(message);
}
var defaultHandler = (packet) => ({
  raw: packet,
  length: packet[1],
  opcode: packet[2],
  timestamp: new DataView(packet.buffer, packet.byteOffset, packet.byteLength).getUint32(3, false),
  battery: packet[35],
  wholeData: packet.slice(7, packet.length - 2)
});
var opHandlers = {
  [2 /* CubeHello */]: (packet) => {
    const data = defaultHandler(packet);
    return {
      ...data,
      needsAck: true,
      initialState: packet.slice(7, 34),
      battery: packet[35]
    };
  },
  [3 /* CubeState */]: (packet) => {
    const data = defaultHandler(packet);
    return {
      ...data,
      needsAck: packet[91] === 1,
      cubeState: packet.slice(7, 34),
      move: packet[34],
      battery: packet[35],
      previousMoves: packet.slice(36, 91)
    };
  },
  [4 /* CubeSync */]: (packet) => {
    const data = defaultHandler(packet);
    return {
      ...data,
      needsAck: false,
      cubeState: packet.slice(7, 34),
      battery: packet[35]
    };
  },
  [5 /* CubeFreshState */]: (packet) => {
    const data = defaultHandler(packet);
    return {
      ...data,
      needsAck: false,
      cubeState: packet.slice(7, 34),
      battery: packet[35]
    };
  }
};
function decodePacket(encryptedPkt) {
  if (!encryptedPkt.length || encryptedPkt.length % 16) {
    throw new Error("Invalid QiYi encrypted packet length");
  }
  const decrypted = crypter.decrypt(encryptedPkt);
  const length = decrypted[1];
  if (decrypted[0] !== QYSC_MAGIC_BYTE) {
    throw new Error("Invalid QiYi magic byte");
  }
  if (length < 9 || length > decrypted.length) {
    throw new Error("Truncated QiYi packet");
  }
  const packet = decrypted.slice(0, length);
  if (crc_default(packet) !== 0) {
    throw new Error("Invalid QiYi checksum");
  }
  const opcode = packet[2];
  if (!opHandlers[opcode]) {
    throw new Error(`Unknown QiYi opcode ${opcode}`);
  }
  if (length < (opcode === 3 /* CubeState */ ? 94 : 38)) {
    throw new Error("Truncated QiYi state");
  }
  if (packet[35] > 100) {
    throw new Error("Invalid QiYi battery level");
  }
  return opHandlers[opcode](packet);
}
function decodeOrientation(encrypted) {
  if (encrypted.length !== 16) {
    return null;
  }
  const raw = crypter.decrypt(encrypted);
  if (raw[0] !== 204 || raw[1] !== 16) {
    return null;
  }
  if (crc_default(raw) !== 0) {
    throw new Error("Invalid QiYi orientation checksum");
  }
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const [x, y, z, w] = [6, 8, 10, 12].map((i) => view.getInt16(i, false) / 1000);
  return { raw, quaternion: { x, y: -z, z: y, w } };
}

// src/lib/timing.ts
function clock2() {
  if (typeof window !== "undefined" && typeof window.performance?.now === "function") {
    return () => Math.floor(window.performance.now());
  }
  if (typeof process !== "undefined" && typeof process.hrtime?.bigint === "function") {
    return () => Number(process.hrtime.bigint() / 1000000n);
  }
  return () => Date.now();
}
var now = clock2();
function validTime(time) {
  return time !== undefined && Number.isFinite(time) && time >= 0;
}
function interpolateTimes(times) {
  const result = new Array(times.length).fill(0);
  let previous;
  times.forEach((time, index) => {
    if (!validTime(time)) {
      return;
    }
    result[index] = time;
    if (!previous) {
      result.fill(time, 0, index);
    } else {
      const increase = Math.max(0, time - previous.time);
      const width = index - previous.index;
      for (let gap = previous.index + 1;gap < index; gap++) {
        result[gap] = previous.time + increase * (gap - previous.index) / width;
      }
    }
    previous = { index, time };
  });
  if (previous) {
    result.fill(previous.time, previous.index + 1);
  }
  return result;
}
function interpolateMoves(moves) {
  const times = moves.map((move) => move.cubeTimestamp);
  const localTimes = moves.map((move) => move.localTimestamp);
  const interpolatedTimes = interpolateTimes(times);
  const interpolatedLocalTimes = interpolateTimes(localTimes);
  return moves.map((move, index) => ({
    ...move,
    cubeTimestamp: interpolatedTimes[index],
    localTimestamp: interpolatedLocalTimes[index]
  }));
}

// src/qysc/processor.ts
var TIMESTAMP_MODULUS = 4294967296;
var TICKS_PER_MILLISECOND = 1.6;
var STATE_EVENT_TYPES = {
  [2 /* CubeHello */]: "hello",
  [3 /* CubeState */]: "state",
  [4 /* CubeSync */]: "sync",
  [5 /* CubeFreshState */]: "freshState"
};
var MOVES = {
  1: "L'",
  2: "L",
  3: "R'",
  4: "R",
  5: "D'",
  6: "D",
  7: "U'",
  8: "U",
  9: "F'",
  10: "F",
  11: "B'",
  12: "B"
};
function createProcessor(states, moves, info) {
  let lastState;
  let lastTimestamp;
  const recoverMoves = (data, since) => {
    if (data.opcode !== 3 /* CubeState */ || !("previousMoves" in data)) {
      return;
    }
    const candidates = new Map;
    const history = data.previousMoves;
    const view = new DataView(history.buffer, history.byteOffset, history.byteLength);
    for (let offset = 0;offset + 5 <= history.length; offset += 5) {
      const timestamp2 = view.getUint32(offset, false);
      const code = history[offset + 4];
      if (MOVES[code]) {
        candidates.set(timestamp2, code);
      }
    }
    if (MOVES[data.move]) {
      candidates.set(data.timestamp, data.move);
    }
    const pending = [...candidates].map(([timestamp2, code]) => ({
      timestamp: timestamp2,
      code,
      delta: (timestamp2 - since + TIMESTAMP_MODULUS) % TIMESTAMP_MODULUS
    })).filter((move) => move.delta > 0 && move.delta < TIMESTAMP_MODULUS / 2).sort((a, b) => a.delta - b.delta);
    for (const move of pending) {
      moves.next({
        move: MOVES[move.code],
        cubeTimestamp: move.timestamp / TICKS_PER_MILLISECOND,
        localTimestamp: move.timestamp === data.timestamp ? now() : undefined,
        recovered: move.timestamp !== data.timestamp
      });
    }
  };
  const processPacket = (data) => {
    let pattern = stateToPattern("initialState" in data ? data.initialState : data.cubeState);
    if (data.opcode === 3 /* CubeState */ && data.needsAck) {
      pattern = stateToPattern(solvedState());
    }
    if (lastTimestamp !== undefined && data.opcode !== 4 /* CubeSync */) {
      const delta = (data.timestamp - lastTimestamp + TIMESTAMP_MODULUS) % TIMESTAMP_MODULUS;
      if (delta >= TIMESTAMP_MODULUS / 2) {
        return;
      }
      recoverMoves(data, lastTimestamp);
    }
    lastTimestamp = data.timestamp;
    lastState = pattern;
    states.next({
      type: STATE_EVENT_TYPES[data.opcode],
      pattern,
      facelets: patternToFacelets(pattern)
    });
    info.next({ type: "battery", battery: data.battery });
  };
  return { processPacket, currentState: () => lastState };
}

// src/qysc/index.ts
var QYSC_NAME_PREFIX = "QY-QYSC";
var QYSC_SERVICE = 65520;
var QYSC_CHARACTERISTIC = 65526;
var QYSC_MAC_PREFIX = "CC:A3:00:00";
var hardwarePrefixes = new Map([
  ["A", "CC:A2:00:00"],
  ["S", QYSC_MAC_PREFIX],
  ["XMD", "CC:A6:00:00"]
]);
async function getMacAddress(device) {
  const match = /^(QY-QYSC-([AS])|XMD-TornadoV4-i)-([0-9a-f]{4})\s*$/i.exec(device.name ?? "");
  if (!match) {
    return null;
  }
  const prefix = hardwarePrefixes.get(match[2]?.toUpperCase() ?? "XMD");
  if (!prefix) {
    return null;
  }
  return normalizeMac(`${prefix}:${match[3].slice(0, 2)}:${match[3].slice(2)}`);
}
async function initCube2(device, macAddress, options = {}) {
  await cubeStateReady;
  const session = createSession(device, "qiyi", {
    battery: true,
    state: true,
    reset: true,
    history: false,
    orientation: false,
    gyroControl: false,
    rename: false
  }, options);
  try {
    const server = await session.operation(async () => {
      const server2 = await device.gatt?.connect();
      if (session.closed) {
        device.gatt?.disconnect();
      }
      return server2;
    });
    if (!server) {
      throw new Error("Bluetooth GATT unavailable");
    }
    const service = await session.operation(() => server.getPrimaryService(QYSC_SERVICE));
    const characteristic = await session.operation(() => service.getCharacteristic(QYSC_CHARACTERISTIC));
    const processor = createProcessor(session.events.state, session.events.moves, session.events.info);
    const requestState = () => session.write(characteristic, freshStatePacket());
    let refreshTimer;
    const refreshSubscription = session.events.state.subscribe((event) => {
      if (event.type !== "state") {
        return;
      }
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        requestState().catch((error) => {
          if (!session.closed) {
            session.diagnostic(String(error));
          }
        });
      }, 250);
    });
    session.cleanup(() => {
      clearTimeout(refreshTimer);
      refreshSubscription.unsubscribe();
    });
    let incoming = Promise.resolve();
    await session.notify(characteristic, (bytes) => {
      incoming = incoming.then(async () => {
        session.check();
        const orientation2 = decodeOrientation(bytes);
        if (orientation2) {
          session.capabilities.orientation = true;
          session.orientation(orientation2.quaternion);
          return;
        }
        const data = decodePacket(bytes);
        if (data.needsAck) {
          await session.write(characteristic, ackPacket(data.raw));
        }
        processor.processPacket(data);
        session.events.protocol.next({
          type: "protocol",
          protocol: "qiyi",
          opcode: data.opcode,
          data: { ...data },
          raw: data.raw
        });
      }).catch((error) => {
        if (!session.closed) {
          session.diagnostic(String(error));
        }
      });
    });
    const ready = session.waitFor((event) => event.opcode === 2 /* CubeHello */);
    ready.catch(() => {});
    await session.write(characteristic, helloPacket(Uint8Array.from(macBytes(macAddress))));
    await ready;
    const commands = {
      sync: () => session.write(characteristic, syncPacket(solvedState())),
      freshState: requestState,
      requestBattery: requestState,
      disconnect: session.disconnect
    };
    session.events.connection.next({ type: "connected" });
    return {
      device,
      protocol: session.protocol,
      capabilities: session.capabilities,
      events: session.events,
      commands
    };
  } catch (error) {
    await session.disconnect();
    throw error;
  }
}
var QYSC = {
  names: [QYSC_NAME_PREFIX, "XMD-TornadoV4-i"],
  services: [QYSC_SERVICE],
  characteristics: [QYSC_CHARACTERISTIC],
  getMacAddress,
  initCube: initCube2
};

// src/lib/discovery.ts
async function discoverServices(device, options) {
  return discover(device, options, async (server) => (await server.getPrimaryServices()).map((service) => service.uuid.toLowerCase()));
}
async function discover(device, options, read) {
  let timer2;
  let abort;
  let expired = false;
  const cancelled = new Promise((_, reject) => {
    abort = () => {
      expired = true;
      device.gatt?.disconnect();
      reject(new Error("Service discovery cancelled"));
    };
    options.signal?.addEventListener("abort", abort, { once: true });
    if (options.signal?.aborted) {
      abort();
    }
    timer2 = setTimeout(() => {
      expired = true;
      device.gatt?.disconnect();
      reject(new Error("Bluetooth service discovery timed out"));
    }, options.timeoutMs ?? 8000);
  });
  try {
    return await Promise.race([
      (async () => {
        const server = await device.gatt?.connect();
        if (!server) {
          throw new Error("Bluetooth GATT unavailable");
        }
        if (expired || options.signal?.aborted) {
          server.disconnect();
          throw new Error("Connection cancelled");
        }
        return read(server);
      })(),
      cancelled
    ]);
  } catch (error) {
    expired = true;
    device.gatt?.disconnect();
    throw error;
  } finally {
    clearTimeout(timer2);
    if (abort) {
      options.signal?.removeEventListener("abort", abort);
    }
  }
}

// src/gan/constants.ts
var GAN_V2_RECEIVE_HEADER = 85;
var GAN_V2_COMMAND_HEADER = 104;
var GAN_HISTORY_WINDOW = 128;
var GAN_HISTORY_MAX_COUNT = GAN_HISTORY_WINDOW - 2;
var GAN_CLOCK_MODULUS = 4294967296;
var GAN_VERSIONS = [1, 2, 3];
var GAN_PROTOCOLS = {
  1: {
    protocol: "gan-v1",
    service: "6e400001-b5a3-f393-e0a9-e50e24dc4179",
    write: "28be4a4a-cd67-11e9-a32f-2a2ae2dbcce4",
    notify: "28be4cb6-cd67-11e9-a32f-2a2ae2dbcce4",
    state: 4 /* State */,
    move: 2 /* Move */,
    disconnect: 13 /* Disconnect */,
    counterModulus: 256,
    commandLength: 20
  },
  2: {
    protocol: "gan-v2",
    service: "8653000a-43e6-47b7-9cb0-5fc21d4ae340",
    write: "8653000c-43e6-47b7-9cb0-5fc21d4ae340",
    notify: "8653000b-43e6-47b7-9cb0-5fc21d4ae340",
    state: 2 /* State */,
    move: 1 /* Move */,
    disconnect: 17 /* Disconnect */,
    counterModulus: 256,
    commandLength: 16
  },
  3: {
    protocol: "gan-v3",
    service: "00000010-0000-fff7-fff6-fff5fff4fff0",
    write: 65525,
    notify: 65526,
    state: 237 /* State */,
    move: 1 /* Move */,
    disconnect: 234 /* Disconnect */,
    counterModulus: 256,
    commandLength: 20
  }
};
var GAN_SERVICES = GAN_VERSIONS.map((version) => GAN_PROTOCOLS[version].service);
var GAN_CHARACTERISTICS = GAN_VERSIONS.flatMap((version) => [
  GAN_PROTOCOLS[version].write,
  GAN_PROTOCOLS[version].notify
]);
var GAN_KEY = [1, 2, 66, 40, 49, 145, 22, 7, 32, 5, 24, 84, 66, 17, 18, 83];
var GAN_IV = [17, 3, 50, 40, 33, 1, 118, 39, 32, 149, 120, 20, 50, 18, 2, 67];
var AI_CUBE_KEY = [5, 18, 2, 69, 2, 1, 41, 86, 18, 120, 18, 118, 129, 1, 8, 3];
var AI_CUBE_IV = [1, 68, 40, 6, 134, 33, 34, 40, 81, 5, 8, 49, 130, 2, 33, 6];
var GAN_LEGACY_KEY = [
  67,
  226,
  91,
  214,
  125,
  220,
  120,
  216,
  7,
  96,
  163,
  218,
  130,
  60,
  1,
  241
];
var GAN_COMMAND_PREFIXES = {
  1: {
    state: [4 /* State */],
    info: [5 /* Info */],
    battery: [9 /* Battery */],
    history: [7 /* History */],
    timing: [6 /* MoveTimes */],
    reset: [10 /* Reset */]
  },
  2: {
    state: [GAN_V2_COMMAND_HEADER, 1 /* State */],
    info: [GAN_V2_COMMAND_HEADER, 4 /* Info */],
    battery: [GAN_V2_COMMAND_HEADER, 7 /* Battery */],
    history: [GAN_V2_COMMAND_HEADER, 3 /* History */],
    reset: [GAN_V2_COMMAND_HEADER, 5 /* Reset */]
  },
  3: {
    state: [221 /* Read */, 4, 0, 237 /* State */, 0, 0],
    info: [223 /* Info */, 3, 0, 0, 0],
    battery: [221 /* Read */, 4, 0, 239 /* Battery */, 0, 0],
    history: [209 /* History */, 4],
    reset: [210 /* Reset */, 13]
  }
};

// src/gan/move-ordering.ts
function createGanMoveOrdering(version, callbacks) {
  if (version === 1) {
    return redundantMoves(callbacks);
  }
  return individualMoves(GAN_PROTOCOLS[version].counterModulus, callbacks);
}
function redundantMoves(callbacks) {
  const tracker = new MoveTracker(256, callbacks.emit, callbacks.recover);
  return {
    reset: () => {
      tracker.step = undefined;
    },
    state: (step) => {
      if (tracker.step === undefined) {
        tracker.reset(step);
      }
    },
    live: (step, moves, durations) => tracker.accept(step, moves, durations),
    history: (step, moves) => {
      tracker.accept(step, moves, [], undefined, true);
      if (tracker.step === step) {
        callbacks.cancelRecovery();
      }
    }
  };
}
function individualMoves(modulus, callbacks) {
  let cursor;
  let lastClock;
  let clockEpoch = 0;
  const pending = new Map;
  const distance = (step, from3) => (step - from3 + modulus) % modulus;
  const reset = () => {
    pending.clear();
    cursor = undefined;
  };
  const emit = (event) => {
    const time = event.cubeTimestamp;
    if (time !== undefined) {
      if (lastClock !== undefined && lastClock - time > GAN_CLOCK_MODULUS / 2) {
        clockEpoch += GAN_CLOCK_MODULUS;
      }
      lastClock = time;
      event = { ...event, cubeTimestamp: clockEpoch + time };
    }
    callbacks.emit(event);
  };
  const drain = () => {
    while (cursor !== undefined) {
      const next = (cursor + 1) % modulus;
      const event = pending.get(next);
      if (!event) {
        break;
      }
      cursor = next;
      pending.delete(next);
      emit(event);
    }
    if (!pending.size) {
      callbacks.cancelRecovery();
    }
  };
  return {
    reset,
    state: (step) => {
      if (cursor === undefined) {
        cursor = step;
        return;
      }
      const gap = distance(step, cursor);
      if (gap > 0 && gap < GAN_HISTORY_WINDOW) {
        callbacks.recover((step + 1) % modulus, gap);
      } else if (gap >= GAN_HISTORY_WINDOW && gap < modulus / 2) {
        callbacks.cancelRecovery();
        pending.clear();
        cursor = step;
        callbacks.discardGap(gap);
      }
    },
    live: (step, moves, _durations, time) => {
      if (cursor === undefined || time === undefined) {
        return;
      }
      const delta = distance(step, cursor);
      const move = moves[0];
      if (delta === 0 || delta >= modulus / 2 || !move) {
        return;
      }
      pending.set(step, { move, step, cubeTimestamp: time, localTimestamp: performance.now() });
      if (pending.size > GAN_HISTORY_WINDOW) {
        callbacks.cancelRecovery();
        reset();
        callbacks.refreshState();
        return;
      }
      drain();
      if (pending.size && delta > 1) {
        callbacks.recover(step, delta - 1);
      }
    },
    history: (step, moves) => {
      if (cursor === undefined) {
        return;
      }
      const from3 = cursor;
      moves.forEach((move, index) => {
        const serial = (step - index + modulus) % modulus;
        const delta = distance(serial, from3);
        if (delta > 0 && delta < GAN_HISTORY_WINDOW && !pending.has(serial)) {
          pending.set(serial, { move, step: serial, recovered: true });
        }
      });
      drain();
    }
  };
}

// src/gan/processor.ts
function createGanProcessor(session, version, commands) {
  const transport = GAN_PROTOCOLS[version];
  const modulus = transport.counterModulus;
  let appliedStep;
  let initialStateReceived = false;
  let recoveryTimer;
  const emit = (event) => {
    const delta = appliedStep === undefined ? 1 : (event.step - appliedStep + modulus) % modulus;
    const apply = delta > 0 && delta < modulus / 2;
    session.move(event, apply);
    if (apply) {
      appliedStep = event.step;
    }
  };
  const reportError = (error) => session.diagnostic(String(error));
  const refreshState = () => {
    commands.requestState().catch(reportError);
  };
  const cancelRecovery = () => {
    clearTimeout(recoveryTimer);
    recoveryTimer = undefined;
  };
  const recover = (step, count2) => {
    if (recoveryTimer) {
      return;
    }
    session.diagnostic(`Missing ${count2} ${count2 === 1 ? "move" : "moves"}; requesting history`, "gap", count2);
    recoveryTimer = setTimeout(() => {
      recoveryTimer = undefined;
      if (session.closed) {
        return;
      }
      ordering.reset();
      session.diagnostic("History recovery timed out; refreshing authoritative cube state", "warning");
      refreshState();
    }, 1000);
    commands.requestHistory(step, Math.min(GAN_HISTORY_MAX_COUNT, count2 + 1)).catch(reportError);
  };
  const ordering = createGanMoveOrdering(version, {
    emit,
    recover,
    cancelRecovery,
    refreshState,
    discardGap: (count2) => session.diagnostic("Move gap exceeds the recoverable history; using authoritative state", "gap", count2)
  });
  const reset = () => {
    cancelRecovery();
    ordering.reset();
    appliedStep = undefined;
  };
  session.cleanup(reset);
  const processState = (step, facelets) => {
    step %= modulus;
    const delta = appliedStep === undefined ? 0 : (step - appliedStep + modulus) % modulus;
    if (appliedStep !== undefined && delta >= modulus / 2) {
      return;
    }
    session.state(facelets, step);
    initialStateReceived = true;
    appliedStep = step;
    ordering.state(step);
  };
  const processHistory = (packet) => {
    if (packet.step === undefined) {
      return;
    }
    if (packet.moves) {
      ordering.history(packet.step, packet.moves);
      session.events.history.next({ type: "history", step: packet.step, moves: packet.moves });
    } else if (packet.durations) {
      session.events.history.next({
        type: "history",
        step: packet.step,
        durations: packet.durations
      });
    }
  };
  const processInfo = (packet) => {
    if (packet.battery !== undefined) {
      session.events.info.next({
        type: "battery",
        battery: packet.battery,
        charging: packet.charging
      });
    }
    if (packet.name !== undefined || packet.hardwareVersion !== undefined || packet.firmwareVersion !== undefined) {
      session.events.info.next({
        type: "device",
        name: packet.name,
        hardwareVersion: packet.hardwareVersion,
        firmwareVersion: packet.firmwareVersion,
        protocol: session.protocol,
        data: packet.data
      });
    }
    if (packet.gyroEnabled !== undefined) {
      session.events.info.next({ type: "gyro", gyroEnabled: packet.gyroEnabled });
    }
  };
  const processPacket = (packet, raw) => {
    if (packet.facelets && packet.step !== undefined) {
      processState(packet.step, packet.facelets);
    }
    if (packet.opcode === transport.move && packet.moves && packet.step !== undefined) {
      ordering.live(packet.step % modulus, packet.moves, packet.durations, packet.time);
    } else {
      processHistory(packet);
    }
    processInfo(packet);
    if (packet.quaternion) {
      session.orientation(packet.quaternion, packet.angularVelocity);
    }
    session.events.protocol.next({
      type: "protocol",
      protocol: session.protocol,
      opcode: packet.opcode,
      data: packet.data,
      raw
    });
    if (packet.opcode === transport.disconnect) {
      session.disconnect();
    }
  };
  return {
    processPacket,
    reset,
    get hasInitialState() {
      return initialStateReceived;
    }
  };
}

// src/gan/decoder.ts
function move(face, direction) {
  if (face < 0 || face > 5 || direction > 1) {
    throw new Error("Invalid GAN move");
  }
  return "URFDLB"[face] + (direction ? "'" : "");
}
function encodedMove(code) {
  return move(code >> 1, code & 1);
}
function readText(r, count2) {
  return String.fromCharCode(...r.array(count2, 8)).replace(/\0+$/, "");
}
function readVersion(r, width) {
  return r.array(2, width).join(".");
}
function completePermutation(values, total) {
  return [...values, total - values.reduce((sum, value) => sum + value, 0)];
}
function completeOrientation(values, modulus) {
  return [
    ...values,
    (modulus - values.reduce((sum, value) => sum + value, 0) % modulus) % modulus
  ];
}
function readState2(r, version, opcode) {
  const step = r.read(version === 1 ? 8 : 16, version !== 1);
  const cp = completePermutation(r.array(7, 3), 28);
  const co = completeOrientation(r.array(7, 2), 3);
  const reservedCornerOrientation = version === 1 ? undefined : r.read(2);
  const ep = completePermutation(r.array(11, 4), 66);
  const eo = completeOrientation(r.array(11, 1), 2);
  const reservedEdgeOrientation = version === 1 ? undefined : r.read(1);
  const data = {
    step,
    cornerBlockOrderList: cp,
    cornerBlockDirectionList: co,
    edgeBlockOrderList: ep,
    edgeBlockDirectionList: eo
  };
  if (version !== 1) {
    Object.assign(data, { reservedCornerOrientation, reservedEdgeOrientation });
  }
  if (version === 3) {
    data.offset = r.read(3);
  }
  return {
    opcode,
    step,
    data,
    facelets: cubiesToFacelets(cp, co, ep, eo)
  };
}
function readOrientation2(r, opcode, version) {
  const readSigned = (width) => {
    const sign = r.read(1);
    const value = r.read(width - 1);
    return { sign, value };
  };
  const q = Array.from({ length: 4 }, () => readSigned(16));
  const velocity = Array.from({ length: 3 }, () => readSigned(4));
  const data = { dataFour1: q, angleSpeed1: velocity };
  if (version === 1) {
    data.dataFour2 = Array.from({ length: 4 }, () => readSigned(16));
    data.angleSpeed2 = Array.from({ length: 3 }, () => readSigned(4));
  } else {
    data.offset = r.read(4);
  }
  const signed = ({ sign, value }) => (sign ? -1 : 1) * value;
  const [w, x, y, z] = q.map((v) => signed(v) / 32767);
  const [vx, vy, vz] = velocity.map(signed);
  return {
    opcode,
    data,
    quaternion: { w, x, y: z, z: -y },
    angularVelocity: { x: vx, y: vz, z: -vy }
  };
}
function battery(opcode, value, data, charging) {
  if (value > 100) {
    throw new Error("Invalid GAN battery level");
  }
  return {
    opcode,
    battery: value,
    charging,
    data: { ...data, batteryPower: value }
  };
}
function readLiveMove(r, opcode) {
  const time = r.read(32, true);
  const step = r.read(16, true);
  const direction = r.read(2);
  const face = [2, 32, 8, 1, 16, 4].indexOf(r.read(6));
  const formula = move(face, direction);
  return {
    opcode,
    step,
    time,
    moves: [formula],
    durations: [],
    data: { time, step, formula }
  };
}
function readHistory2(r, opcode) {
  const step = r.read(8);
  const moves = Array.from({ length: Math.floor(r.remaining / 4) }, () => move([1, 5, 3, 0, 4, 2].indexOf(r.read(3)), r.read(1)));
  return {
    opcode,
    step,
    moves,
    data: { step, formulaHistory: moves }
  };
}
function readV1(r, opcode) {
  switch (opcode) {
    case 1 /* Orientation */:
      return readOrientation2(r, opcode, 1);
    case 2 /* Move */: {
      const step = r.read(8);
      const codes = r.array(7, 5);
      const durations = r.array(7, 16);
      return {
        opcode,
        step,
        moves: codes.map(encodedMove),
        durations,
        data: {
          step,
          formula: codes[0],
          formulaHistory: codes.slice(1),
          duration: durations[0],
          durationHistory: durations.slice(1)
        }
      };
    }
    case 3 /* FaceAngles */: {
      const step = r.read(3);
      const count2 = r.read(3);
      const array = Array.from({ length: count2 }, () => ({
        pos: r.read(1),
        face1: r.read(3),
        angle1: r.read(9),
        face2: r.read(3),
        angle2: r.read(9)
      }));
      return { opcode, data: { step, count: count2, array } };
    }
    case 4 /* State */:
      return readState2(r, 1, opcode);
    case 5 /* Info */: {
      const isRestartNoPower = !!r.read(4);
      const hardwareVersion = readVersion(r, 8);
      const firmwareVersion = readVersion(r, 8);
      const name = readText(r, 8);
      const gyroEnabled = !!r.read(1);
      const gyroscopeReady = !!r.read(1);
      return {
        opcode,
        name,
        hardwareVersion,
        firmwareVersion,
        gyroEnabled,
        data: {
          isRestartNoPower,
          deviceVersion: hardwareVersion,
          version: firmwareVersion,
          model: name,
          gyroscopeState: gyroEnabled,
          gyroscopeReady
        }
      };
    }
    case 6 /* MoveTimes */: {
      const step = r.read(8);
      const count2 = r.read(4);
      const durations = r.array(count2, 16, true);
      return {
        opcode,
        step,
        durations,
        data: { step, count: count2, durationHistory: durations }
      };
    }
    case 7 /* History */: {
      const step = r.read(8);
      const count2 = r.read(5);
      const codes = r.array(count2, 5);
      return {
        opcode,
        step,
        moves: codes.map(encodedMove),
        data: { step, count: count2, formulaHistory: codes }
      };
    }
    case 9 /* Battery */: {
      const chargingState = r.read(4);
      return battery(opcode, r.read(8), { chargingState }, chargingState === 1);
    }
    case 13 /* Disconnect */:
      return { opcode, data: {} };
    case 14 /* AccountResult */:
      return { opcode, data: { result: r.read(32, true) } };
    default:
      return { opcode, data: {} };
  }
}
function readV2(r, opcode) {
  switch (opcode) {
    case 1 /* Move */:
      return readLiveMove(r, opcode);
    case 2 /* State */:
      return readState2(r, 2, opcode);
    case 6 /* History */:
      return readHistory2(r, opcode);
    case 7 /* Info */: {
      if (r.remaining < 64) {
        throw new Error("Truncated GAN hardware information");
      }
      const restartReson = r.read(8);
      const name = readText(r, 5);
      const firmwareVersion = readVersion(r, 4);
      const hardwareVersion = readVersion(r, 4);
      return {
        opcode,
        name,
        hardwareVersion,
        firmwareVersion,
        data: {
          restartReson,
          model: name,
          version: firmwareVersion,
          deviceVersion: hardwareVersion
        }
      };
    }
    case 16 /* Battery */:
      return battery(opcode, r.read(8), {});
    case 17 /* Disconnect */:
      return { opcode, data: { status: r.read(8) } };
    case 8 /* ResetResult */:
    case 18 /* OperationResult */:
      return { opcode, data: { result: !!r.read(8) } };
    case 9 /* AccountResult */:
      return { opcode, data: { result: r.read(32, true) } };
    case 20 /* Clock */:
      return { opcode, data: { time: r.read(32, true) } };
    case 15 /* Flag */:
      return { opcode, data: { flag: r.read(8) } };
    default:
      return { opcode, data: {} };
  }
}
function readV3(r, opcode) {
  switch (opcode) {
    case 1 /* Move */:
      return readLiveMove(r, opcode);
    case 237 /* State */:
      return readState2(r, 3, opcode);
    case 209 /* History */:
      return readHistory2(r, opcode);
    case 236 /* Orientation */:
      return readOrientation2(r, opcode, 3);
    case 239 /* Battery */: {
      const index = r.read(8);
      return battery(opcode, r.read(8), { index });
    }
    case 252 /* ModelName */: {
      const index = r.read(8);
      const name = readText(r, Math.floor(r.remaining / 8));
      return { opcode, name, data: { index, model: name } };
    }
    case 253 /* FirmwareVersion */:
    case 254 /* HardwareVersion */: {
      const index = r.read(8);
      const value = readVersion(r, 4);
      return opcode === 253 /* FirmwareVersion */ ? {
        opcode,
        firmwareVersion: value,
        data: { index, version: value }
      } : {
        opcode,
        hardwareVersion: value,
        data: { index, deviceVersion: value }
      };
    }
    case 255 /* MacAddress */: {
      const index = r.read(8);
      const macAddress = r.array(6, 8).reverse().map((n) => n.toString(16).padStart(2, "0")).join(":");
      return { opcode, data: { index, macAddress } };
    }
    case 250 /* ProductDate */:
    case 245 /* BuildTime */: {
      const index = r.read(8);
      const date = [r.read(16, true), ...r.array(opcode === 250 /* ProductDate */ ? 2 : 4, 8)].join(".");
      return {
        opcode,
        data: {
          index,
          [opcode === 250 /* ProductDate */ ? "productDate" : "buildTime"]: date
        }
      };
    }
    case 246 /* RestartReason */:
      return {
        opcode,
        data: { index: r.read(8), restartReason: r.read(16, true) }
      };
    case 2 /* Clock */:
      return { opcode, data: { time: r.read(32, true) } };
    case 210 /* ResetResult */:
    case 220 /* AccountResult */:
      return { opcode, data: { result: r.read(32, true) } };
    case 211 /* FlagResult */:
    case 212 /* OperationResult */:
      return { opcode, data: { result: r.read(8) } };
    case 234 /* Disconnect */:
      return { opcode, data: { type: r.read(8) } };
    case 238 /* FaceTransition */:
      return {
        opcode,
        data: {
          tag: r.read(8),
          faceOld: r.read(8),
          faceCur: r.read(8),
          angleInit: r.read(16, true),
          angleLast: r.read(16, true),
          angleCur: r.read(16, true),
          parallel: r.read(8)
        }
      };
    case 240 /* Text */:
      return {
        opcode,
        data: { index: r.read(8), content: readText(r, 15) }
      };
    case 17 /* ColorConfiguration */:
    case 18 /* ColorValues */: {
      const data = {
        [opcode === 17 /* ColorConfiguration */ ? "configStatus" : "index"]: r.read(8)
      };
      for (const name of ["whiteRaw", "redRaw", "greenRaw", "yellowRaw", "orangeRaw", "blueRaw"]) {
        data[name] = r.read(8);
      }
      return { opcode, data };
    }
    case 19 /* FaceAngle */:
      return {
        opcode,
        data: { index: r.read(8), FaceID: r.read(8), angleRaw: r.read(8) }
      };
    case 20 /* AdjacentFaceAngles */:
      return {
        opcode,
        data: {
          index: r.read(8),
          FaceID_B: r.read(4),
          FaceID_A: r.read(4),
          angleRaw_A: r.read(8),
          angleRaw_B: r.read(8)
        }
      };
    case 26 /* MoveTiming */:
      return {
        opcode,
        data: {
          index: r.read(8),
          FaceID: r.read(8),
          startMS: r.read(32),
          durationMS: r.read(32)
        }
      };
    case 27 /* PackedMoveTiming */:
      return {
        opcode,
        data: {
          faceID: r.read(3),
          valid: r.read(1),
          durationMS: r.read(12),
          lastStep: r.read(8),
          startMS: r.read(32, true)
        }
      };
    case 4 /* ModelCode */:
      return { opcode, data: { model: r.read(8) } };
    default:
      return { opcode, data: {} };
  }
}

// src/gan/protocol.ts
var readers2 = { 1: readV1, 2: readV2, 3: readV3 };
function parseGan(raw, version) {
  const header = new BitReader(raw);
  if (version === 2 && header.read(8) !== GAN_V2_RECEIVE_HEADER) {
    throw new Error("Invalid GAN packet header");
  }
  const opcode = header.read(version === 1 ? 4 : 8);
  let payloadEnd = raw.length * 8;
  if (version !== 1) {
    const length = header.read(8);
    payloadEnd = header.offset + length * 8;
  }
  if (payloadEnd > raw.length * 8) {
    throw new Error("Truncated GAN packet");
  }
  const reader = new BitReader(raw, payloadEnd);
  reader.offset = header.offset;
  return readers2[version](reader, opcode);
}
function writeSolvedCubies(w) {
  for (let i = 0;i < 8; i++) {
    w.write(3, i);
  }
  for (let i = 0;i < 8; i++) {
    w.write(2, 0);
  }
  for (let i = 0;i < 12; i++) {
    w.write(4, i);
  }
  for (let i = 0;i < 12; i++) {
    w.write(1, 0);
  }
}
function ganCommand(version, command, ...parameters) {
  const [step, count2] = parameters;
  if (parameters.length !== (command === "history" || command === "timing" ? 2 : 0)) {
    throw new Error("Invalid GAN command parameters");
  }
  const prefix = GAN_COMMAND_PREFIXES[version][command];
  if (!prefix) {
    throw new Error(`Unsupported GAN V${version} command: ${command}`);
  }
  const w = new BitWriter;
  for (const byte of prefix) {
    w.write(8, byte);
  }
  if (command === "history" || command === "timing") {
    const width = version === 1 ? 8 : 16;
    const max2 = 2 ** width - 1;
    if (!Number.isInteger(step) || step < 0 || step > max2 || !Number.isInteger(count2) || count2 < 1 || count2 > max2) {
      throw new Error("Invalid GAN history range");
    }
    w.write(width, step, version !== 1).write(width, count2, version !== 1);
  }
  return w.bytes(GAN_PROTOCOLS[version].commandLength);
}
function ganReset(version) {
  const w = new BitWriter;
  for (const byte of GAN_COMMAND_PREFIXES[version].reset) {
    w.write(8, byte);
  }
  writeSolvedCubies(w);
  return w.bytes(GAN_PROTOCOLS[version].commandLength);
}
var ganChecksum = crc16ccitt;
function parseGanNotification(raw, version) {
  if (version === 1) {
    return [{ ...parseGan(raw, version), raw }];
  }
  if (version === 2) {
    if (raw.length < 3 || raw[0] !== GAN_V2_RECEIVE_HEADER) {
      throw new Error("Invalid GAN packet header");
    }
    const length = raw[2];
    if (!length || 3 + length > raw.length) {
      throw new Error(`Truncated GAN V2 event: opcode 0x${raw[1].toString(16)}, declared ${length} payload bytes, received ${raw.length - 3}`);
    }
    const frame = raw.slice(0, 3 + length);
    return [{ ...parseGan(frame, version), raw: frame }];
  }
  if (raw.length < 4 || ganChecksum(raw.slice(0, -2)) !== (raw[raw.length - 2] | raw[raw.length - 1] << 8)) {
    throw new Error("Invalid GAN V3 checksum");
  }
  let offset = 0;
  const end = raw.length - 2;
  const packets = [];
  while (offset + 2 <= end && raw[offset] !== 0) {
    const length = raw[offset + 1];
    if (!length || offset + 2 + length > end) {
      throw new Error("Truncated GAN record");
    }
    const frame = raw.slice(offset, offset + 2 + length);
    packets.push({ ...parseGan(frame, version), raw: frame });
    offset += 2 + length;
  }
  return packets;
}

// src/gan/legacy.ts
function legacyFacelets(raw) {
  if (raw.length < 18) {
    throw new Error("Truncated legacy GAN state");
  }
  const bytes = raw.slice(0, 18);
  for (let i = 0;i < 18; i += 2) {
    [bytes[i], bytes[i + 1]] = [bytes[i + 1], bytes[i]];
  }
  const reader = new BitReader(bytes);
  return Array.from({ length: 6 }, (_, face) => {
    const values = reader.array(8, 3).map((value) => {
      if (value > 5) {
        throw new Error("Invalid legacy GAN color");
      }
      return "URFDLB"[value];
    });
    values.splice(4, 0, "URFDLB"[face]);
    return values.join("");
  }).join("");
}
function legacyMove(code) {
  if (!Number.isInteger(code) || code < 0 || code > 17) {
    throw new Error("Invalid legacy GAN move");
  }
  return "URFDLB"[Math.floor(code / 3)] + ["", "2", "'"][code % 3];
}
async function initLegacyGan(device, mac, options) {
  const cipher = new PacketCipher(GAN_LEGACY_KEY, new Uint8Array(16), mac, true);
  const session = createSession(device, "gan-legacy", {
    battery: true,
    state: true,
    reset: true,
    history: true,
    orientation: true,
    gyroControl: false,
    rename: false
  }, options);
  const characteristics = new Map;
  let timer2;
  let recovering = false;
  const tracker = new MoveTracker(256, (event) => session.move(event), () => {
    if (recovering) {
      return;
    }
    recovering = true;
    commands.requestHistory().then(async () => {
      if (recovering) {
        await commands.freshState();
      }
    }).catch((error) => session.diagnostic(String(error))).finally(() => {
      recovering = false;
    });
  });
  session.cleanup(() => {
    if (timer2) {
      clearTimeout(timer2);
    }
  });
  const characteristic = (id) => {
    const value = characteristics.get(id);
    if (!value) {
      throw new Error(`Missing legacy GAN characteristic: ${id}`);
    }
    return value;
  };
  const read = async (id, encrypted = true) => {
    const value = await session.operation(() => characteristic(id).readValue());
    const bytes = dataViewBytes(value);
    return encrypted ? cipher.decrypt(bytes) : bytes;
  };
  const report = (opcode, raw, data) => session.events.protocol.next({
    type: "protocol",
    protocol: session.protocol,
    opcode,
    raw,
    data
  });
  const commands = {
    disconnect: session.disconnect,
    freshState: async () => {
      const raw = await read(65522 /* State */);
      if (raw.length < 19) {
        throw new Error("Truncated legacy GAN state");
      }
      session.state(legacyFacelets(raw), raw[18]);
      if (raw.length > 18) {
        tracker.reset(raw[18]);
      }
      report(65522 /* State */, raw, { step: raw[18] });
    },
    sync: async () => {
      const writer = new BitWriter;
      for (let face = 0;face < 6; face++) {
        for (let sticker = 0;sticker < 8; sticker++) {
          writer.write(3, face);
        }
      }
      const reset = writer.bytes();
      for (let i = 0;i < reset.length; i += 2) {
        [reset[i], reset[i + 1]] = [reset[i + 1], reset[i]];
      }
      await session.write(characteristic(65522 /* State */), reset);
      await commands.freshState();
    },
    requestBattery: async () => {
      const raw = await read(65527 /* Battery */);
      if (raw.length < 10) {
        throw new Error("Truncated legacy GAN battery");
      }
      if (raw[7] > 100) {
        throw new Error("Invalid legacy GAN battery");
      }
      session.events.info.next({
        type: "battery",
        battery: raw[7],
        charging: raw[6] === 1
      });
      report(65527 /* Battery */, raw, {
        voltage: raw[8] | raw[9] << 8
      });
    },
    requestInfo: async () => {
      const raw = await read(65528 /* Info */, false);
      session.events.info.next({
        type: "device",
        name: device.name,
        protocol: session.protocol,
        data: { bytes: [...raw] }
      });
      report(65528 /* Info */, raw, {});
    },
    requestMoveTimes: async () => {
      const raw = await read(65526 /* MoveTimes */);
      const reader = new BitReader(raw);
      session.events.history.next({
        type: "history",
        step: reader.read(8),
        durations: reader.array(9, 16, true)
      });
      report(65526 /* MoveTimes */, raw, {});
    },
    requestHistory: async () => {
      const raw = await read(65523 /* History */);
      if (raw.length < 19) {
        throw new Error("Truncated legacy GAN history");
      }
      const moves = Array.from(raw.slice(1, 19)).reverse().map(legacyMove);
      session.events.history.next({ type: "history", step: raw[0], moves });
      tracker.accept(raw[0], moves, [], undefined, true);
      if (tracker.step === raw[0]) {
        recovering = false;
      }
      report(65523 /* History */, raw, { step: raw[0], moves });
    }
  };
  const acceptMotionMoves = async (raw) => {
    const step = raw[12];
    if (tracker.step === step) {
      return;
    }
    const times = await read(65526 /* MoveTimes */);
    const reader = new BitReader(times);
    const timingStep = reader.read(8);
    const durations = reader.array(9, 16, true);
    const moves = Array.from(raw.slice(13, 19)).reverse().map(legacyMove);
    tracker.accept(step, moves, timingStep === step ? durations : []);
  };
  const poll = async () => {
    if (session.closed) {
      return;
    }
    try {
      const raw = await read(65525 /* Motion */);
      if (raw.length < 19) {
        throw new Error("Truncated legacy GAN motion packet");
      }
      const step = raw[12];
      await acceptMotionMoves(raw);
      const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
      const [x, y, z] = [0, 2, 4].map((offset) => view.getInt16(offset, true) / 16384);
      session.orientation({
        x,
        y,
        z,
        w: Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z))
      });
      report(65525 /* Motion */, raw, {
        step,
        angles: [...raw.slice(6, 12)]
      });
    } catch (error) {
      if (!session.closed) {
        session.diagnostic(String(error));
      }
    }
    if (session.closed) {
      return;
    }
    timer2 = setTimeout(() => {
      poll();
    }, 30);
  };
  try {
    session.check();
    const server = device.gatt;
    if (!server) {
      throw new Error("Bluetooth GATT unavailable");
    }
    const service = await session.operation(() => server.getPrimaryService(65520));
    for (const id of [
      65522 /* State */,
      65523 /* History */,
      65525 /* Motion */,
      65526 /* MoveTimes */,
      65527 /* Battery */,
      65528 /* Info */
    ]) {
      characteristics.set(id, await session.operation(() => service.getCharacteristic(id)));
    }
    await commands.freshState();
    await commands.requestInfo();
    await commands.requestBattery();
    session.events.connection.next({ type: "connected" });
    poll();
    return {
      device,
      protocol: session.protocol,
      capabilities: session.capabilities,
      events: session.events,
      commands
    };
  } catch (error) {
    await session.disconnect();
    throw error;
  }
}

// src/gan/index.ts
async function initCube3(device, mac, options = {}) {
  await cubeStateReady;
  const services = await discoverServices(device, options);
  const version = options.protocol ? GAN_VERSIONS.find((v) => GAN_PROTOCOLS[v].protocol === options.protocol) : GAN_VERSIONS.find((v) => services.includes(GAN_PROTOCOLS[v].service));
  if (!version || options.protocol === "gan-legacy") {
    return initLegacyGan(device, mac, options);
  }
  const transport = GAN_PROTOCOLS[version];
  const server = device.gatt;
  if (!server) {
    throw new Error("Bluetooth GATT unavailable");
  }
  const isAI = device.name?.startsWith("AiCube");
  const cipher = new PacketCipher(isAI ? AI_CUBE_KEY : GAN_KEY, isAI ? AI_CUBE_IV : GAN_IV, mac, false, false);
  const session = createSession(device, transport.protocol, {
    battery: true,
    state: true,
    reset: true,
    history: true,
    orientation: version !== 2,
    gyroControl: false,
    rename: false
  }, options);
  let notificationCount = 0;
  let lastDecodeError;
  let reportedDecodeErrors = 0;
  options.onProgress?.(`GAN V${version} service selected; enabling notifications…`);
  let write;
  const send = (bytes) => session.write(write, cipher.encrypt(bytes));
  const requestHistory = (step, count2) => {
    if (!Number.isInteger(step) || step < 0 || step > 65535 || !Number.isInteger(count2) || count2 < 1 || count2 > GAN_HISTORY_MAX_COUNT) {
      throw new Error("Invalid history range");
    }
    if (version === 1) {
      return send(ganCommand(version, "history", step & 255, Math.min(count2, 28)));
    }
    let serial = step & 255;
    if (!(serial & 1)) {
      serial = serial - 1 & 255;
    }
    return send(ganCommand(version, "history", serial, Math.min(count2 + (count2 & 1), serial + 1)));
  };
  const processor = createGanProcessor(session, version, {
    requestState: () => send(ganCommand(version, "state")),
    requestHistory
  });
  const startupDiagnostics = session.events.diagnostics.subscribe((event) => {
    if (!processor.hasInitialState && event.type === "error") {
      lastDecodeError = event.message;
      if (reportedDecodeErrors++ < 3) {
        options.onProgress?.(`GAN V${version} notification rejected: ${event.message}`);
      }
    }
  });
  session.cleanup(() => startupDiagnostics.unsubscribe());
  const commands = {
    disconnect: session.disconnect,
    freshState: () => send(ganCommand(version, "state")),
    requestInfo: () => send(ganCommand(version, "info")),
    requestBattery: () => send(ganCommand(version, "battery")),
    sync: async () => {
      processor.reset();
      await send(ganReset(version));
      await send(ganCommand(version, "state"));
    },
    requestHistory
  };
  if (version === 1) {
    commands.requestMoveTimes = (step, count2) => {
      if (!Number.isInteger(step) || step < 0 || step > 255 || !Number.isInteger(count2) || count2 < 1 || count2 > 9) {
        throw new Error("GAN V1 timing history requires step 0–255 and count 1–9");
      }
      return send(ganCommand(version, "timing", step, count2));
    };
  }
  try {
    const service = await session.operation(() => server.getPrimaryService(transport.service));
    write = await session.operation(() => service.getCharacteristic(transport.write));
    const read = await session.operation(() => service.getCharacteristic(transport.notify));
    await session.notify(read, (encrypted) => {
      notificationCount++;
      if (notificationCount === 1) {
        options.onProgress?.(`GAN notification received (${encrypted.length} bytes); decoding…`);
      }
      for (const packet of parseGanNotification(cipher.decrypt(encrypted), version)) {
        processor.processPacket(packet, packet.raw);
      }
    });
    const ready = session.waitFor((event) => event.opcode === transport.state);
    ready.catch(() => {});
    options.onProgress?.("Requesting GAN hardware information, state, and battery…");
    await send(ganCommand(version, "info"));
    await send(ganCommand(version, "state"));
    await send(ganCommand(version, "battery"));
    await ready;
    session.events.connection.next({ type: "connected" });
    return {
      device,
      protocol: session.protocol,
      capabilities: session.capabilities,
      events: session.events,
      commands
    };
  } catch (error) {
    await session.disconnect();
    if (!processor.hasInitialState && !options.signal?.aborted) {
      const detail = startupFailure(notificationCount, lastDecodeError);
      options.onProgress?.(detail);
      throw new Error(`${error instanceof Error ? error.message : String(error)} ${detail}`);
    }
    throw error;
  }
}
function startupFailure(notificationCount, lastDecodeError) {
  if (notificationCount === 0) {
    return "No Bluetooth notifications arrived after the startup requests.";
  }
  const reason = lastDecodeError ? `last decoding error: ${lastDecodeError}` : "none supplied a valid initial state";
  return `${notificationCount} notification(s) arrived; ${reason}.`;
}
var GAN = {
  names: ["GAN", "MG", "AiCube"],
  services: [...GAN_SERVICES, 65520, 6154],
  characteristics: GAN_CHARACTERISTICS,
  initCube: initCube3,
  getMacAddress: async () => null
};

// src/lib/advertisement.ts
function browserHints() {
  return typeof navigator === "undefined" ? {} : navigator.userAgentData ?? {};
}
function manufacturerIds(hints = browserHints()) {
  const oldChromium = hints.brands?.some(({ brand, version }) => /^(Chromium|Google Chrome)$/.test(brand) && Number.parseInt(version, 10) < 130);
  return Array.from({ length: 256 }, (_, i) => [i << 8, i << 8 | 1]).flat().filter((id) => id !== 0 || !oldChromium);
}
function manufacturerEntries(records) {
  if (!(records instanceof DataView)) {
    return records;
  }
  if (records.byteLength < 2) {
    return [];
  }
  return [
    [
      records.getUint16(0, true),
      new DataView(records.buffer, records.byteOffset + 2, records.byteLength - 2)
    ]
  ];
}
var COMPANY_SUFFIX = { gan: 1, moyu: 0 };
function macFromManufacturerData(records, family) {
  if (!records) {
    return null;
  }
  for (const [id, view] of manufacturerEntries(records)) {
    const low = id & 255;
    const requiredSuffix = family ? COMPANY_SUFFIX[family] : low;
    if (low !== requiredSuffix || low !== 0 && low !== 1) {
      continue;
    }
    const isGan = low === COMPANY_SUFFIX.gan;
    if (view.byteLength < (isGan ? 6 : 9)) {
      continue;
    }
    const offset = isGan ? Math.min(view.byteLength, 9) - 6 : 3;
    const bytes = new Uint8Array(view.buffer, view.byteOffset + offset, 6);
    return Array.from(bytes).reverse().map((b) => b.toString(16).padStart(2, "0")).join(":");
  }
  return null;
}
function missingAdvertisement(received, manufacturerRecords) {
  if (received === 0) {
    return "No Bluetooth advertisements arrived. Wake the cube, close other cube apps, and check advertisement support in this browser.";
  }
  if (manufacturerRecords === 0) {
    return "Advertisements arrived without manufacturer data. Select the cube again to grant manufacturer-data access.";
  }
  return "Manufacturer data arrived, but no supported MAC payload was found.";
}
async function advertisedMac(device, signal, options = {}) {
  const report = options.onProgress ?? (() => {});
  const platform = options.platform ?? browserHints().platform;
  if (signal?.aborted) {
    return null;
  }
  if (typeof device.watchAdvertisements !== "function" || platform === "Linux" || platform === "Chrome OS") {
    report(typeof device.watchAdvertisements !== "function" ? "This browser does not expose Bluetooth advertisements. In Chrome/Edge, enable Experimental Web Platform features and relaunch; in Bluefy, enable BLE Advertisements." : "This platform does not deliver Bluetooth advertisements. A saved or manually supplied full MAC is required for modern GAN cubes.");
    return null;
  }
  report("Waiting for the cube’s Bluetooth advertisement…");
  return new Promise((resolve) => {
    const controller = new AbortController;
    let done = false;
    const finish = (mac) => {
      if (done) {
        return;
      }
      done = true;
      clearTimeout(timer2);
      device.removeEventListener("advertisementreceived", receive);
      signal?.removeEventListener("abort", abort);
      controller.abort();
      resolve(mac);
    };
    const abort = () => finish(null);
    let received = 0;
    let manufacturerRecords = 0;
    const receive = (event) => {
      received++;
      const records = event.manufacturerData;
      manufacturerRecords += records instanceof DataView ? 1 : records?.size ?? 0;
      const mac = macFromManufacturerData(records, options.family);
      if (mac) {
        report("Cube address received from its Bluetooth advertisement.");
        finish(mac);
      }
    };
    const timer2 = setTimeout(() => {
      report(missingAdvertisement(received, manufacturerRecords));
      finish(null);
    }, options.timeoutMs ?? 1e4);
    device.addEventListener("advertisementreceived", receive);
    signal?.addEventListener("abort", abort, { once: true });
    try {
      device.watchAdvertisements({ signal: controller.signal }).catch((error) => {
        report(`The browser could not watch advertisements: ${error instanceof Error ? error.message : String(error)}`);
        finish(null);
      });
    } catch {
      report("The browser could not watch advertisements. Trying another address source.");
      finish(null);
    }
  });
}

// src/connection.ts
var definitions = [MOYU, QYSC, GAN];
var protocolDefinitions = {
  "gan-legacy": GAN,
  "gan-v1": GAN,
  "gan-v2": GAN,
  "gan-v3": GAN,
  "moyu-v4": MOYU,
  "moyu-v5": MOYU,
  qiyi: QYSC
};
function checkCancelled(options) {
  if (options.signal?.aborted) {
    throw new Error("Connection cancelled");
  }
}
function advertisementFamily(definition) {
  if (definition === GAN) {
    return "gan";
  }
  if (definition === MOYU) {
    return "moyu";
  }
  return;
}
async function selectDevice(options) {
  if (options.device) {
    return options.device;
  }
  if (typeof navigator === "undefined" || !navigator.bluetooth) {
    throw new Error("Web Bluetooth is unavailable. Use a supported browser in a secure context.");
  }
  return navigator.bluetooth.requestDevice({
    filters: [
      ...definitions.flatMap((cube2) => cube2.names.map((namePrefix) => ({ namePrefix }))),
      ...[MOYU_SERVICE, ...GAN_SERVICES].map((service) => ({ services: [service] }))
    ],
    optionalServices: [...new Set(definitions.flatMap((cube2) => cube2.services))],
    optionalManufacturerData: manufacturerIds()
  });
}
async function savedAddress(device, options) {
  if (options.macAddress) {
    return null;
  }
  const saved = await options.getSavedMacAddress?.(device);
  if (!saved) {
    return null;
  }
  try {
    const mac = normalizeMac(saved);
    options.onProgress?.("Using the cube’s saved Bluetooth address…");
    return mac;
  } catch {
    options.onProgress?.("Ignoring an invalid saved address; trying automatic discovery.");
    return null;
  }
}
async function discoverDefinition(device, options) {
  const services = await discoverServices(device, options);
  if (services.includes(MOYU_SERVICE)) {
    return MOYU;
  }
  if (services.some((uuid) => GAN_SERVICES.includes(uuid))) {
    return GAN;
  }
  throw new Error("No supported 3×3 protocol found; use an explicit protocol for a renamed legacy cube");
}
async function identifyTarget(device, options) {
  const name = device.name ?? "";
  if (/^(GAN00(PYRA|SK)|GAN(IC251|251UI)|GAN(TI|RO))/i.test(name)) {
    throw new Error("This device is not a supported 3×3 cube");
  }
  const named = options.protocol ? protocolDefinitions[options.protocol] : definitions.find((cube2) => cube2.names.some((prefix) => name.toUpperCase().startsWith(prefix.toUpperCase())));
  const savedMac = await savedAddress(device, options);
  const automaticMoyu = named === MOYU && /^WCU_MY3[23]_[0-9a-f]{4}$/i.test(name);
  const needsAdvertisement = !options.macAddress && !savedMac && named !== QYSC && !automaticMoyu;
  const advertised = needsAdvertisement ? await advertisedMac(device, options.signal, {
    family: advertisementFamily(named),
    timeoutMs: options.advertisementTimeoutMs,
    onProgress: options.onProgress
  }) : null;
  checkCancelled(options);
  const definition = named ?? await discoverDefinition(device, options);
  return { device, definition, savedMac, advertised };
}
async function legacyGanAddress(device, options) {
  if (options.protocol === "gan-v2" || /^GANicV2S_/i.test(device.name ?? "")) {
    return null;
  }
  try {
    const value = await discover(device, { ...options, timeoutMs: options.timeoutMs ?? 3000 }, async (server) => {
      const service = await server.getPrimaryService(6154);
      return (await service.getCharacteristic(10787)).readValue();
    });
    if (value?.byteLength !== 6) {
      return null;
    }
    return Array.from(new Uint8Array(value.buffer, value.byteOffset, 6)).map((byte) => byte.toString(16).padStart(2, "0")).join(":");
  } catch {
    checkCancelled(options);
    return null;
  }
}
async function resolveAddress(target, options) {
  const { device, definition, advertised, savedMac } = target;
  let mac = options.macAddress ? normalizeMac(options.macAddress) : advertised ?? savedMac;
  mac ??= await definition.getMacAddress(device);
  if (!mac && definition === GAN) {
    mac = await legacyGanAddress(device, options);
  }
  checkCancelled(options);
  mac ??= await options.requestMacAddress?.(device) ?? null;
  checkCancelled(options);
  if (!mac) {
    throw new Error("Cube MAC address is required. Supply macAddress or requestMacAddress.");
  }
  return mac.length > 5 ? normalizeMac(mac) : mac;
}
async function retryAddress(target, mac, options) {
  const { definition, device, savedMac } = target;
  if (savedMac && definition === GAN) {
    options.onProgress?.("Saved cube address did not respond; rediscovering its advertisement…");
    const fresh = await advertisedMac(device, options.signal, {
      family: "gan",
      timeoutMs: options.advertisementTimeoutMs,
      onProgress: options.onProgress
    });
    if (fresh && normalizeMac(fresh) !== savedMac) {
      return normalizeMac(fresh);
    }
  }
  if (definition === QYSC && /^QY-QYSC-S-/i.test(device.name ?? "") && /^CC:A3:00:00:/i.test(mac)) {
    options.onProgress?.("Checking the cube’s alternate QiYi hardware address…");
    return mac.replace(/CC:A3:00:00:/i, "CC:A3:00:01:");
  }
  if (options.requestMacAddress && (definition === MOYU || savedMac)) {
    const supplied = await options.requestMacAddress(device);
    return supplied ? normalizeMac(supplied) : null;
  }
  return null;
}
async function connectTarget(target, options) {
  const mac = await resolveAddress(target, options);
  const { device, definition } = target;
  try {
    return await initialize(definition, device, mac, options);
  } catch (error) {
    if (options.signal?.aborted || options.macAddress) {
      throw error;
    }
    const replacement = await retryAddress(target, mac, options);
    checkCancelled(options);
    if (!replacement) {
      throw error;
    }
    return initialize(definition, device, replacement, options);
  }
}
async function connectSmartCube(optionsOrProvider = {}) {
  const options = typeof optionsOrProvider === "function" ? { requestMacAddress: optionsOrProvider } : optionsOrProvider;
  checkCancelled(options);
  if (options.protocol && !protocolDefinitions[options.protocol]) {
    throw new Error("Unsupported cube protocol");
  }
  const device = await selectDevice(options);
  const abort = () => device.gatt?.disconnect();
  options.signal?.addEventListener("abort", abort, { once: true });
  try {
    const target = await identifyTarget(device, options);
    await cubeStateReady;
    return await connectTarget(target, options);
  } catch (error) {
    device.gatt?.disconnect();
    throw error;
  } finally {
    options.signal?.removeEventListener("abort", abort);
  }
}
async function initialize(definition, device, mac, options) {
  checkCancelled(options);
  const controller = new AbortController;
  const cancel = () => controller.abort();
  options.signal?.addEventListener("abort", cancel, { once: true });
  if (options.signal?.aborted) {
    controller.abort();
  }
  const cleanup = () => {
    options.signal?.removeEventListener("abort", cancel);
    device.removeEventListener("gattserverdisconnected", cleanup);
  };
  let timer2;
  let rejectAbort;
  const deadline = new Promise((_, reject) => {
    rejectAbort = () => reject(new Error("Connection cancelled"));
    controller.signal.addEventListener("abort", rejectAbort, { once: true });
    timer2 = setTimeout(() => {
      reject(new Error("Cube connection timed out; check its MAC address and protocol."));
      controller.abort();
      device.gatt?.disconnect();
    }, options.timeoutMs ?? 20000);
  });
  try {
    const connecting = definition.initCube(device, mac, {
      ...options,
      signal: controller.signal
    });
    connecting.then((cube3) => {
      if (controller.signal.aborted) {
        cube3.commands.disconnect();
      }
    }, () => {});
    const cube2 = await Promise.race([connecting, deadline]);
    device.addEventListener("gattserverdisconnected", cleanup);
    cube2.macAddress ??= mac.length > 5 ? normalizeMac(mac) : undefined;
    return cube2;
  } catch (error) {
    controller.abort();
    cleanup();
    throw error;
  } finally {
    clearTimeout(timer2);
    if (rejectAbort) {
      controller.signal.removeEventListener("abort", rejectAbort);
    }
  }
}
export {
  now,
  interpolateTimes,
  interpolateMoves,
  connectSmartCube
};
