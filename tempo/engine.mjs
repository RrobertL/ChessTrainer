import { Chess } from "chess.js";
export function engine(send, listen) {
  let current;
  listen((line) => {
    if (!current) return;
    const m = line.match(
      /^info depth (\d+).*multipv (\d+) score (cp|mate) (-?\d+).* pv (.*)/,
    );
    if (m) {
      const [, d, n, type, v, pv] = m,
        mate = type === "mate" ? current.sign * v : 0;
      current.rows[n - 1] = {
        d: +d,
        mate,
        score: mate ? Math.sign(mate) * 2000 : v * current.sign,
        pv: pv.trim().split(" ").slice(0, 12),
      };
      current.update?.([...current.rows]);
    }
    if (line.startsWith("bestmove")) current.resolve(current.rows);
  });
  send("uci");
  return (fen, n, limit, update) =>
    new Promise((resolve) => {
      const c = new Chess(fen),
        sign = c.turn() === "w" ? 1 : -1;
      if (c.isGameOver())
        return resolve([
          { score: c.isCheckmate() ? -sign * 2000 : 0, pv: [], d: 0 },
        ]);
      current = { resolve, sign, rows: [], update };
      send("setoption name MultiPV value " + n);
      send("position fen " + fen);
      send("go " + limit);
    });
}
export function line(fen, pv = []) {
  const c = new Chess(fen),
    out = [];
  for (const u of pv) {
    try {
      out.push(c.move(u));
    } catch {
      break;
    }
  }
  return out;
}
export const names = [
  "Brilliant",
  "Great",
  "Best",
  "Excellent",
  "Good",
  "Theoretical",
  "Inaccuracy",
  "Mistake",
  "Miss",
  "Blunder",
];
export const colors = [
  "#36b7b0",
  "#479de4",
  "#83b544",
  "#9abe63",
  "#90ad75",
  "#c99553",
  "#e6ac30",
  "#eb862f",
  "#ed6951",
  "#da4038",
];
export const value = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const win = (s) => 100 / (1 + Math.exp(-s / 275));
function resultSwing(data, i, side) {
  return (
    data[i - 1] && side * (win(data[i].score) - win(data[i - 1].score)) > 15
  );
}
// Legal static exchange evaluation. Each side can decline a recapture.
// The initial capture counts, so a defended queen trade is not a queen sacrifice.
function exchangeGain(board, square, memo) {
  const key = board.fen();
  if (memo.has(key)) return memo.get(key);
  let gain = 0;
  for (const capture of board.moves({ verbose: true })) {
    if (capture.to !== square || !capture.captured) continue;
    const proceeds =
      value[capture.captured] +
      (capture.promotion ? value[capture.promotion] - 1 : 0);
    if (proceeds <= gain) continue;
    const reply = exchangeGain(new Chess(capture.after), square, memo);
    gain = Math.max(gain, proceeds - reply);
  }
  memo.set(key, gain);
  return gain;
}
export function sacrificeCost(move) {
  const taken = value[move.captured] || 0;
  if (value[move.piece] - taken < 2 || move.promotion) return 0;
  const board = new Chess(move.after);
  if (!board.isAttacked(move.to, board.turn())) return 0;
  return Math.max(0, exchangeGain(board, move.to, new Map()) - taken);
}
const evaluations = new WeakMap();
export function grades(g, data, book) {
  let opening = "",
    seq = "";
  const result = g.moves.map((m, i) => {
    seq += (i ? " " : "") + m.san;
    const theory = book.get(seq);
    if (theory) opening = theory;
    const a = data[i],
      b = data[i + 1],
      side = m.color === "w" ? 1 : -1;
    if (!a || !b) return {};
    let loss = Math.max(0, side * (win(a.score) - win(b.score))),
      best = m.lan === a.pv[0];
    if (best) loss = 0;
    let cached = evaluations.get(b);
    if (cached?.move === m && cached.before === a && cached.theory === theory)
      return cached.result;
    const forced = new Chess(m.before).moves().length === 1;
    if (forced || m.san.endsWith("#")) loss = 0;
    const sac =
      best &&
      !forced &&
      !theory &&
      side * b.score > 0 &&
      !m.san.endsWith("#") &&
      sacrificeCost(m) > 0;
    let grade = m.san.endsWith("#")
      ? 2
      : loss > 19
        ? 9
        : loss > 9 || (loss > 2.5 && m.captured && side * b.score < -100)
          ? 7
          : loss > 5 && a.score * side > 180
            ? 8
            : loss > 2.9
              ? 6
              : sac
                ? 0
                : theory
                  ? 5
                  : best &&
                      !forced &&
                      (m.san.includes("+") ||
                        (i > 0 && resultSwing(data, i, side)))
                    ? 1
                    : best
                      ? 2
                      : loss < 1
                        ? 3
                        : 4;
    const item = {
      grade,
      forced,
      acc: Math.max(
        0,
        Math.min(100, 103.1668 * Math.exp(-loss * 0.04354) - 3.1668),
      ),
      loss,
    };
    evaluations.set(b, { move: m, before: a, theory, result: item });
    return item;
  });
  return { result, opening };
}
export function describeLine(m) {
  if (!m) return "";
  if (m.san.endsWith("#")) return "Checkmate. There’s no legal reply.";
  if (new Chess(m.before).moves().length === 1)
    return "This is the only legal move.";
  const next = new Chess(m.after);
  if (next.isStalemate())
    return "Stalemate. The side to move has no legal move and is not in check.";
  if (next.isDraw()) return "This position is drawn.";
  if (next.inCheck() && next.moves().length === 1)
    return "Check. There is only one legal reply.";
  return "";
}
