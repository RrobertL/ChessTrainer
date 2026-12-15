import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { review, message } from "../tempo/review.mjs";
function test(fen, best, played, a, b, name) {
  const t = { fen, best: { line: [best], row: { score: a, pv: [best] } } };
  const r = { row: { score: b, pv: [] }, line: [played] };
  assert.equal(review(t, r).name, name);
  return message(t, r);
}
const start = new Chess();
for (const [score, name] of [
  [-5, "Excellent"],
  [-22, "Good"],
  [-45, "Inaccuracy"],
  [-120, "Mistake"],
  [-300, "Blunder"],
]) {
  test(start.fen(), "e2e4", "d2d4", 0, score, name);
  start.move("e4");
  test(start.fen(), "e7e5", "d7d5", 0, -score, name);
  start.undo();
}
test(start.fen(), "e2e4", "d2d4", 250, 160, "Miss");
assert.match(
  test("7k/5K2/8/8/8/8/8/R7 w - - 0 1", "a1h1", "a1h1", 2000, 2000, "Best"),
  /Checkmate/,
);
start.loadPgn("1. e4 d5 2. exd5 Nc6 *");
assert.match(
  test(start.fen(), "f1b5", "f1b5", 30, 30, "Best"),
  /pins the knight on c6/,
);
console.log("Tempo grades, colors of play, checkmate and pin messages passed");
