import { Chess } from "chess.js";
import { grades, describeLine, line, names, colors } from "./engine.mjs";
import { explain } from "./tactics.mjs";
import { labels } from "./labels.mjs";

// Adapt an isolated endgame decision to Tempo's white-relative review rows.
// Include the previous ply when available for Tempo's resultSwing check.
const cache = new WeakMap();
export function review(t, r) {
  const saved = cache.get(r);
  if (saved?.best === t.best && saved?.previous === t.previousRow)
    return saved.grade;
  const move = new Chess(t.fen).move(r.line[0]);
  const moves = [move],
    data = [t.best.row, r.row];
  if (t.previous && t.previousRow) {
    moves.unshift(t.previous);
    data.unshift(t.previousRow);
  }
  const result = grades({ moves }, data, new Map()).result.at(-1);
  const n = result.grade;
  const grade = {
    ...result,
    name: names[n],
    label: labels[n],
    color: colors[n],
    move,
  };
  cache.set(r, { best: t.best, previous: t.previousRow, grade });
  return grade;
}

// Endgame branches of Tempo main.jsx's short review message.
export function message(t, r, showAlternative = true) {
  const { move, grade: n } = review(t, r);
  const forced = describeLine(move);
  if (forced) return forced;
  if (n === 0)
    return (
      "Brilliant idea! You leave a piece hanging for " +
      (r.row.mate ? "mate." : "a stronger attack.")
    );
  if (n >= 6) {
    const response = line(move.after, r.line.slice(1, 2))[0];
    const alternative = showAlternative
      ? line(t.fen, t.best.line.slice(0, 1))[0]
      : null;
    const detail = response?.san.endsWith("#")
      ? "Checkmate follows with " + response.san + "."
      : response?.captured
        ? "This allows " +
          response.san +
          ", picking up the " +
          { p: "pawn", r: "rook", n: "knight", q: "queen", b: "bishop" }[
            response.captured
          ] +
          " on " +
          response.to +
          "."
        : response
          ? "Your opponent can respond with " + response.san + "."
          : "";
    return (
      detail +
      (alternative
        ? " Consider " + alternative.san + " instead. " + explain(alternative)
        : "")
    ).trim();
  }
  return (
    explain(move) ||
    (move.san.includes("+")
      ? "Check! Your opponent must respond to the threat."
      : n === 2
        ? "This is Stockfish’s top choice."
        : "This keeps the position close to the engine’s preferred line.")
  );
}
