import { Chess } from "chess.js";
import {
  createIcons,
  CircleHelp,
  Sun,
  Moon,
  Play,
  Upload,
  ArrowRight,
  ScanSearch,
  Target,
  BrainCircuit,
  Sparkles,
  RotateCcw,
  Lightbulb,
} from "lucide";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  dlg = $("dialog");
const icons = () =>
  createIcons({
    icons: {
      CircleHelp,
      Sun,
      Moon,
      Play,
      Upload,
      ArrowRight,
      ScanSearch,
      Target,
      BrainCircuit,
      Sparkles,
      RotateCcw,
      Lightbulb,
    },
  });
const icon = (n) => '<i data-lucide="' + n + '"></i>';
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
let generation = 0,
  engine,
  lessons,
  index,
  summary,
  reviews = [];
function theme() {
  $("#theme").innerHTML = icon(
    document.body.classList.contains("light") ? "moon" : "sun",
  );
  icons();
}
$("#theme").onclick = () => {
  document.body.classList.toggle("light");
  theme();
};
$("#close").onclick = () => dlg.close();
function modal(html) {
  $("article").innerHTML = html;
  dlg.showModal();
  icons();
}
$("#help").onclick = () =>
  modal(
    `<h2>How it works</h2><p>Enter your Chess.com handle. We read up to 30 recent public games and look for standard chess endings with 12 or fewer pieces. You can also import a PGN.</p><p>Stockfish 19 Lite compares selected moves with alternatives in your browser. Larger estimated swings come first. Short searches can miss deeper ideas.</p><p>Select a piece and its destination. Compare the replies, then try again without hints. Choose Review at the end to revisit missed exercises.</p><button class="primary" id="ok">Got it</button>`,
  );
dlg.onclick = (e) => {
  if (e.target.id === "ok") dlg.close();
};
$("#home").onclick = home;
function home() {
  generation++;
  engine?.terminate();
  engine = null;
  main.innerHTML = `<section class="hero"><div class="intro"><div class="label">${icon("sparkles")}Personalized practice</div><h1>Endgame <br><span>Trainer</span></h1><p>Turn your last 30 Chess.com games into personalized endgame lessons.</p>
 <form><div class="field"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="5"/><path d="M7 10h10v3h-2q0 5 5 7v3H4v-3q5-2 5-7H7z"/></svg><input id="username" required pattern="[a-zA-Z0-9_\\-]{2,50}" title="Enter your Chess.com username" placeholder="Chess.com username" aria-label="Chess.com username" autocapitalize="none" spellcheck="false"></div>
 <button class="primary">Analyze my games ${icon("arrow-right")}</button></form>
 <div class="row"><button class="plain" id="demo">${icon("play")}Try a demo</button><b></b><button class="plain" id="import">${icon("upload")}Import PGN</button></div></div>
 <figure><img src="${ART}" alt="Ivory and black kings facing off with a golden pawn"></figure></section>
 <section class="features">${[
   ["scan-search", "Endgame DNA", "See which decisions cost you ground."],
   ["target", "Position mutations", "Change one square and rethink your plan."],
   ["brain-circuit", "Butterfly effect", "Compare two futures side by side."],
 ]
   .map(
     ([i, h, p]) =>
       `<div class="feature">${icon(i)}<div><h3>${h}</h3><p>${p}</p></div></div>`,
   )
   .join("")}</section>`;
  $("form").onsubmit = (e) => {
    e.preventDefault();
    start($("#username").value.toLowerCase());
  };
  $("#demo").onclick = () => start("");
  $("#import").onclick = () => importer($("#username").value);
  icons();
}
function importer(name) {
  modal(
    `<h2>Import PGN</h2><p>Choose a Chess.com export with up to 30 games to review. Enter your handle to select your side.</p><input id="handle" placeholder="Chess.com username" aria-label="Username"><p><input id="file" type="file" accept=".pgn,.txt" style="padding:12px"></p><p id="warning"></p><button class="primary" id="load">Analyze file</button>`,
  );
  $("#handle").value = name;
  $("#load").onclick = async () => {
    const f = $("#file").files[0],
      u = $("#handle").value.trim().toLowerCase();
    if (!f || !u || f.size > 15000000) {
      $("#warning").textContent =
        "Enter a handle and select a PGN under 15 MB.";
      return;
    }
    const data = await f.text();
    dlg.close();
    start(u, data);
  };
}
async function archive(user, id) {
  const get = async (path) => {
    const res = await fetch(
      "https://api.chess.com/pub/player/" + user + "/games/" + path,
      { signal: AbortSignal.timeout(16000) },
    );
    if (res.status === 404)
      throw Error("Username not found. Check your spelling.");
    if (!res.ok)
      throw Error(
        "Chess.com declined the request. Try again later or import a PGN.",
      );
    return res.json();
  };
  const { archives } = await get("archives"),
    games = [];
  for (let path of archives.reverse()) {
    if (id !== generation) return [];
    const m = path.match(/\d{4}\/\d{2}$/);
    if (!m) continue;
    games.push(...(await get(m[0])).games);
    if (games.length >= 30) break;
  }
  return games
    .sort((a, b) => b.end_time - a.end_time)
    .slice(0, 30)
    .filter((g) => g.rules === "chess")
    .map((g) => g.pgn);
}
const blob = (s, type) =>
  URL.createObjectURL(
    new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))], { type }),
  );
const url =
  blob(ENGINE, "text/javascript") +
  "#" +
  encodeURIComponent(blob(WASM, "application/wasm"));
function search(fen, move = "", depth = 12) {
  if (!engine) engine = new Worker(url);
  const w = engine;
  return new Promise((resolve, reject) => {
    let best;
    const timer = setTimeout(
      () => reject(Error("Engine timed out. Please reload.")),
      20000,
    );
    w.onerror = () => {
      clearTimeout(timer);
      reject(Error("Engine unavailable. Try Chrome or Firefox."));
    };
    w.onmessage = ({ data }) => {
      const a = data.match(/score (cp|mate) (-?\d+).* pv (.+)/);
      if (a)
        best = {
          score:
            a[1] === "cp"
              ? +a[2]
              : Math.sign(+a[2]) * (10000 - Math.abs(+a[2])),
          line: a[3].trim().split(" "),
        };
      if (data.startsWith("bestmove")) {
        clearTimeout(timer);
        best ? resolve(best) : reject(Error("No line found."));
      }
    };
    w.postMessage("position fen " + fen);
    w.postMessage("go depth " + depth + (move ? " searchmoves " + move : ""));
  });
}
const library = [
  [
    "8/4k3/8/4K3/8/4P3/8/8 w - - 0 1",
    "Opposition",
    "With one square between the kings, the player who moves first must give ground. Can the pawn spend a tempo while your king stays put?",
  ],
  [
    "7k/5K2/8/8/8/8/8/R7 w - - 0 1",
    "Build a mating net",
    "Your king covers g8 and g7. Put the rook on the open file that checks the king and covers h7.",
  ],
  [
    "7k/8/8/8/7p/8/4K3/8 w - - 0 1",
    "Catch the passer",
    "Count the pawn moves to promotion. A diagonal king move can gain ground on two axes at once.",
  ],
  [
    "8/8/8/8/8/2k5/4p3/6K1 b - - 0 1",
    "Promotion",
    "Look for a safe promotion. Check whether the opposing king can capture on the promotion square.",
  ],
].map(([fen, title, hint]) => ({ fen, title, hint }));
function classify(fen) {
  const p = fen.split(" ")[0].toLowerCase();
  if (p.includes("q"))
    return [
      "Queen activity",
      "Check forcing moves first. Look for a check that also attacks a loose piece, and watch for perpetual check.",
    ];
  if (p.includes("r"))
    return [
      "Rook activity",
      "Compare checks along open files with getting behind a passed pawn. Which move limits the opposing king?",
    ];
  if (/[bn]/.test(p))
    return [
      "Minor pieces",
      "Count attackers and defenders of each pawn. Check whether a trade leaves your king close enough to stop promotion.",
    ];
  return [
    "Pawn race",
    "Count moves to promotion for each side. Check king routes diagonally and look for a pawn move that forces the other king to yield.",
  ];
}
function extract(pgn, user) {
  const c = new Chess();
  c.loadPgn(pgn);
  const h = c.getHeaders(),
    side =
      h.White?.toLowerCase() === user
        ? "w"
        : h.Black?.toLowerCase() === user
          ? "b"
          : null;
  if (!side) return null;
  const history = c.history({ verbose: true }),
    eligible = history.filter(
      (m) =>
        m.color === side &&
        m.before.split(" ")[0].replace(/[^a-z]/gi, "").length <= 12,
    );
  return [
    ...new Set([
      eligible[0],
      eligible[Math.floor(eligible.length / 2)],
      eligible.at(-1),
    ]),
  ]
    .filter(Boolean)
    .filter((m) => new Chess(m.before).moves().length > 1)
    .map((m) => {
      const [title, hint] = classify(m.before);
      return {
        fen: m.before,
        played: m.lan,
        recorded: history
          .slice(history.indexOf(m), history.indexOf(m) + 10)
          .map((move) => move.lan),
        title,
        hint,
        source:
          "vs " +
          (side === "w" ? h.Black : h.White) +
          " · Move " +
          m.before.split(" ").at(-1),
      };
    });
}
const quality = (s) => (Math.atan(s / 330) * 2) / Math.PI;
async function analyze(t) {
  t.best = await search(t.fen);
  if (t.best.score === 9999 && t.source) {
    t.title = "Finish in one";
    t.hint =
      "Look for a check with the " +
      pieceNames[new Chess(t.fen).get(t.best.line[0].slice(0, 2)).type] +
      ". Check all the escape squares before you commit.";
  }
  if (t.played) {
    t.actual =
      t.played === t.best.line[0] ? t.best : await search(t.fen, t.played);
    t.loss = quality(t.best.score) - quality(t.actual.score);
  }
  return t;
}
async function start(user, data) {
  const id = ++generation;
  main.innerHTML =
    '<section class="panel center"><div class="label">ChessTrainer</div><h2 id="status">Reading games…</h2><progress></progress><p id="detail"></p><button id="cancel">Cancel</button></section>';
  $("#cancel").onclick = home;
  try {
    let groups = [],
      count = 0;
    if (user) {
      const games = data
        ? data
            .trim()
            .split(/\r?\n(?=\[Event\s)/)
            .slice(0, 30)
        : await archive(user, id);
      if (id !== generation) return;
      for (const g of games) {
        try {
          const items = extract(g, user);
          if (items) {
            count++;
            if (items.length) groups.push(items);
          }
        } catch {}
      }
      if (!count)
        throw Error("No readable standard games found for this username.");
    }
    const list = [];
    evidence = [];
    sample = !user;
    for (const group of groups) {
      let top;
      for (const t of group) {
        if (id !== generation) return;
        $("#status").textContent = "Finding turning points";
        $("#detail").textContent =
          "Endgame " + (list.length + 1) + " of " + groups.length;
        $("progress").value = list.length / groups.length;
        await analyze(t);
        evidence.push(t);
        if (!top || t.loss > top.loss) top = t;
      }
      list.push(top);
    }
    if (id !== generation) return;
    lessons = list.sort((a, b) => b.loss - a.loss).slice(0, 6);
    summary = user
      ? user +
        " · " +
        count +
        (count === 1 ? " game" : " games") +
        " reviewed · " +
        groups.length +
        (groups.length === 1 ? " endgame" : " endgames")
      : "Demo · Guided practice";
    if (!lessons.length && user)
      summary += " · No eligible positions, showing fundamentals";
    for (const t of library) {
      if (lessons.length >= 3 || id !== generation) break;
      $("#status").textContent = "Preparing drills…";
      const n = library.indexOf(t);
      const drill = await analyze(
        sample
          ? {
              ...t,
              played: ["e5d4", "a1a2", "e2f3"][n],
              source: "Sample " + (n + 1),
            }
          : { ...t },
      );
      lessons.push(drill);
      if (sample) evidence.push(drill);
    }
    if (id !== generation) return;
    activeCategory = "";
    historyKey =
      "trainer.positions.v1." + fingerprint(user ? "player:" + user : "demo");
    plan = unique([...lessons, ...list, ...evidence]);
    if (evidence.length) profile();
    else begin(plan);
  } catch (e) {
    if (id !== generation) return;
    home();
    $("#username").value = user;
    modal(
      "<h2>Couldn’t load training</h2><p>" +
        esc(
          e instanceof TypeError
            ? "Could not reach Chess.com. Try again or use a PGN export."
            : e.message,
        ) +
        '</p><button class="primary" id="fallback">Import PGN</button><button class="plain" id="sample">Try a demo</button>',
    );
    $("#fallback").onclick = () => importer(user);
    $("#sample").onclick = () => {
      dlg.close();
      start("");
    };
  }
}
function line(fen, result) {
  const c = new Chess(fen);
  return result.line
    .slice(0, 5)
    .map((m) => c.move(m).san)
    .join("  ");
}
const pieceNames = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};
function describe(fen, result) {
  const c = new Chess(fen),
    m = c.move(result.line[0]);
  if (c.isCheckmate())
    return "Checkmate. The king has no escape and the check cannot be blocked or captured.";
  if (c.isStalemate())
    return "Stalemate. The opponent has no legal move and is not in check.";
  let text = m.promotion
    ? "The pawn promotes to a " + pieceNames[m.promotion] + "."
    : m.captured
      ? "This takes the " + pieceNames[m.captured] + " on " + m.to + "."
      : m.piece === "k"
        ? "The king steps to " + m.to + ", covering the adjacent squares."
        : "The " + pieceNames[m.piece] + " moves to " + m.to + ".";
  if (c.inCheck()) text += " Check forces a response.";
  if (result.line[1]) {
    const r = c.move(result.line[1]);
    text +=
      " Watch " +
      r.san +
      (r.captured
        ? " taking the " + pieceNames[r.captured]
        : r.promotion
          ? " promoting the pawn"
          : "") +
      (c.isCheckmate() ? " for mate." : ".");
  }
  return text;
}
let evidence = [],
  plan = [],
  sample = false;
function sound(t, r) {
  return (
    !(r.score <= -9900 && t.best.score > -9900) &&
    (t.best.score !== 9999 || r.score === 9999) &&
    quality(t.best.score) - quality(r.score) < 0.1 &&
    !(t.best.score > 9900 && r.score < 9900)
  );
}

let activeCategory = "",
  historyKey = "",
  pool = [];
const memory = new Map();
function fingerprint(value) {
  let h = 2166136261;
  for (const ch of value) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
}
const position = (t) => t.fen.split(" ").slice(0, 4).join(" ");
const key = (t) => fingerprint(position(t));
function unique(items) {
  const seen = new Set();
  return items.filter((t) => {
    const id = position(t);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}
function historyForPlayer() {
  if (!memory.has(historyKey)) {
    let saved = [];
    try {
      const data = JSON.parse(localStorage.getItem(historyKey));
      if (Array.isArray(data))
        saved = data.filter((x) => typeof x === "string").slice(-500);
    } catch {}
    memory.set(historyKey, saved);
  }
  return memory.get(historyKey);
}
function markShown(t) {
  const recent = [
    ...historyForPlayer().filter((id) => id !== key(t)),
    key(t),
  ].slice(-500);
  memory.set(historyKey, recent);
  try {
    localStorage.setItem(historyKey, JSON.stringify(recent));
  } catch {}
}
function nextSet(items, first) {
  const recent = historyForPlayer();
  const available = unique(first ? [first, ...items] : items);
  const fresh = available.filter((t) => !recent.includes(key(t)));
  if (first) return [first, ...fresh.filter((t) => t !== first)].slice(0, 6);
  if (fresh.length) return fresh.slice(0, 6);
  return available
    .sort((a, b) => recent.indexOf(key(a)) - recent.indexOf(key(b)))
    .slice(0, 6);
}
function begin(items, first) {
  pool = items;
  lessons = nextSet(items, first);
  reviews = [];
  index = 0;
  lesson();
}
function practiceLabel(items) {
  const n = unique(items).filter(
    (t) => !historyForPlayer().includes(key(t)),
  ).length;
  return n
    ? "Practice " +
        Math.min(6, n) +
        " new " +
        (n === 1 ? "position" : "positions")
    : "Replay " +
        Math.min(6, unique(items).length) +
        (unique(items).length === 1 ? " position" : " positions");
}
function profile() {
  const groups = [
    ["Pawn endings", (t) => !/[qrnb]/i.test(t.fen.split(" ")[0])],
    [
      "Rook endings",
      (t) => /r/i.test(t.fen.split(" ")[0]) && !/q/i.test(t.fen.split(" ")[0]),
    ],
    ["Queen endings", (t) => /q/i.test(t.fen.split(" ")[0])],
    [
      "Minor-piece endings",
      (t) =>
        !/[qr]/i.test(t.fen.split(" ")[0]) && /[bn]/i.test(t.fen.split(" ")[0]),
    ],
    ["Playing ahead", (t) => t.best.score >= 180],
    ["Defending", (t) => t.best.score < -50],
    ["Mate in one", (t) => t.best.score === 9999],
  ]
    .map(([name, test]) => {
      const items = evidence
        .filter(test)
        .sort(
          (a, b) =>
            Number(sound(a, a.actual)) - Number(sound(b, b.actual)) ||
            b.loss - a.loss,
        );
      const good = items.filter((t) => sound(t, t.actual)).length;
      return { name, items, good, miss: items.length - good };
    })
    .filter((g) => g.items.length)
    .sort((a, b) => b.miss - a.miss || b.items.length - a.items.length);
  main.innerHTML = `<section class="dna"><div class="label">${icon("sparkles")}${sample ? "Illustrative sample" : "Session report"}</div><h1>Endgame <span>DNA</span></h1><p>${esc(summary)} · ${evidence.length} sampled decisions</p>
 <div class="dnaGrid"><div class="card"><h3>Where did you hold your ground?</h3><p>Choose a category to inspect its moves.</p>
 ${groups.map(({ name, items, good }, i) => `<button class="metric" data-group="${i}"><strong>${name}</strong><b>${good} / ${items.length}</b><span>${Math.round((100 * good) / items.length)}%</span><progress max="${items.length}" value="${good}"></progress></button>`).join("")}
 <details><summary>How scores work</summary><p>${sample ? "Demo moves are handpicked examples. " : ""}Each fraction counts moves that met the drill standard. Stockfish searches to depth 12. Moves must stay within 0.10 on a compressed evaluation scale, preserve a detected forced mate and avoid new forced losses. A mate in one must be taken. Playing ahead starts at +1.80 and defending below −0.50. Categories overlap. Small samples can change quickly.</p></details></div>
 <div class="card"><div id="examples"></div><button id="train" class="primary">Start practice ${icon("arrow-right")}</button><button class="plain" id="mixed">Mixed practice</button><button class="plain" id="exitReport">Back home</button></div></div></section>`;
  function select(i) {
    const { items, name, miss } = groups[i];
    activeCategory = name;
    $("#train").textContent = practiceLabel(items);
    $("#train").onclick = () => begin(items);
    const choices = unique(items);
    const seen = historyForPlayer();

    document
      .querySelectorAll(".metric")
      .forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    $("#examples").innerHTML =
      `<div class="label">${miss ? "Practice focus" : "Keep sharp"}</div><h2>${name}</h2><p>${miss} of ${items.length} moves worth revisiting. ${choices.length} distinct ${choices.length === 1 ? "position" : "positions"}. Pick a move to start there.</p><div class="cases">${choices.map((t, j) => `<button class="case" data-item="${j}"><div><strong>${t.title}</strong><small>${esc(t.source)}</small></div><span>${seen.includes(key(t)) ? "Replay" : sound(t, t.actual) ? "Held" : "Review"} →</span></button>`).join("")}</div>`;
    document
      .querySelectorAll(".case")
      .forEach((b, j) => (b.onclick = () => begin(items, choices[j])));
  }
  document
    .querySelectorAll(".metric")
    .forEach((b, i) => (b.onclick = () => select(i)));
  $("#mixed").textContent = "Mixed · " + practiceLabel(plan);
  $("#mixed").onclick = () => begin(plan);
  $("#exitReport").onclick = home;
  select(
    Math.max(
      0,
      groups.findIndex((g) => g.name === activeCategory),
    ),
  );
  icons();
}
function compare(t, a, b, left, right) {
  let step = 1;
  const recorded = t.recorded?.length > 1;
  let useGame = recorded;
  const projection = a;
  let max;
  dlg.classList.add("wide");
  dlg.addEventListener("close", () => dlg.classList.remove("wide"), {
    once: true,
  });
  modal(
    `<div class="label">Butterfly effect</div><h2>One decision, two lines</h2><div class="twins"></div><div class="row"><button id="earlier">← Back</button><b id="counter"></b><button id="later">Next →</button></div><p><span id="caption"></span> Scores estimate the first move from your side. The shorter line stops at its last move.</p>${recorded ? '<button id="swap">Switch line</button>' : ""}<p></p>`,
  );
  if (recorded)
    $("#swap").onclick = () => {
      useGame = !useGame;
      frame();
    };
  function frame() {
    a = useGame ? { line: t.recorded, score: t.actual.score } : projection;
    max = Math.min(10, Math.max(a.line.length, b.line.length));
    step = Math.min(step, max);
    if (recorded)
      $("#swap").textContent = useGame
        ? "Show projected replies"
        : "Show recorded game";
    $("#caption").textContent = useGame
      ? "The left board follows your PGN. The right shows a Stockfish line."
      : "Stockfish projects both continuations.";

    $(".twins").innerHTML = [a, b]
      .map((r, i) => {
        const c = new Chess(t.fen),
          flip = c.turn() === "b",
          moves = [];
        for (const m of r.line.slice(0, step)) moves.push(c.move(m));
        const last = moves.at(-1),
          cells = c
            .board()
            .flat()
            .map((p, k) => {
              const sq = "abcdefgh"[k % 8] + (8 - Math.floor(k / 8));
              return `<div class="square ${((k % 8) + Math.floor(k / 8)) % 2 ? "dark" : ""} ${last && [last.to, last.from].includes(sq) ? "chosen" : ""}">${p ? `<svg viewBox="0 0 40 40"><use href="#${p.color + p.type}"/></svg>` : ""}</div>`;
            });
        if (flip) cells.reverse();
        const score =
          Math.abs(r.score) > 9900
            ? (r.score > 0 ? "Mate in " : "Mated in ") +
              (10000 - Math.abs(r.score))
            : (r.score > 0 ? "+" : "") + (r.score / 100).toFixed(2);
        return `<div><h3>${i ? right : useGame ? "Your game" : left} <span>${score}</span></h3><div class="board">${cells.join("")}</div><p>${moves.map((m) => m.san).join(" ") || "Start"} ${c.isCheckmate() ? " · Mate" : step >= r.line.length ? " · End" : ""}</p></div>`;
      })
      .join("");
    $("#counter").textContent = step + " / " + max;
    $("#earlier").disabled = !step;
    $("#later").disabled = step === max;
  }
  $("#earlier").onclick = () => {
    step--;
    frame();
  };
  $("#later").onclick = () => {
    step++;
    frame();
  };
  frame();
}
function* shifts(t) {
  const original = new Chess(t.fen);
  if (t.fen.split(" ")[2] !== "-" || t.fen.split(" ")[3] !== "-") return;
  const pieces = original
    .board()
    .flat()
    .filter((p) => p && ["k", "p"].includes(p.type))
    .sort((a, b) => Number(b.type === "k") - Number(a.type === "k"));
  for (const p of pieces) {
    for (const to of ["d", "e", "c", "f", "b", "g", "a", "h"].flatMap((f) =>
      Array.from("12345678", (n) => f + n),
    )) {
      const from = p.square,
        dx = Math.abs(from.charCodeAt(0) - to.charCodeAt(0)),
        dy = +to[1] - from[1];
      if (
        original.get(to) ||
        Math.max(dx, Math.abs(dy)) !== 1 ||
        (p.type === "p" &&
          (dx || dy !== (p.color === "w" ? 1 : -1) || /[18]/.test(to)))
      )
        continue;
      const c = new Chess(t.fen);
      c.remove(from);
      if (!c.put(p, to)) continue;
      const fen = c.fen(),
        enemy = original.turn() === "w" ? "b" : "w";
      if (
        c.isAttacked(
          c.findPiece({ type: "k", color: enemy })[0],
          original.turn(),
        ) ||
        c.inCheck() ||
        c.isGameOver() ||
        c.moves().length < 2
      )
        continue;
      yield {
        fen,
        from,
        to,
        change:
          (p.color === "w" ? "White" : "Black") +
          " " +
          pieceNames[p.type] +
          " · " +
          from +
          " → " +
          to,
      };
    }
  }
}
async function mutate(t, prior, id) {
  let attempts = 0;
  for (const candidate of shifts(t)) {
    if (id !== generation || attempts >= 14) return;
    const c = new Chess(candidate.fen);
    if (!c.moves({ verbose: true }).some((m) => m.lan === prior)) continue;
    attempts++;
    const best = await search(candidate.fen);
    if (id !== generation) return;
    if (best.line[0] === prior) continue;
    const actual = await search(candidate.fen, prior);
    if (id !== generation) return;
    if (
      !sound({ best }, actual) &&
      (quality(best.score) - quality(actual.score) > 0.18 ||
        (best.score === 9999 && actual.score !== 9999))
    ) {
      const oldMove = new Chess(candidate.fen).move(prior);
      const reply = new Chess(oldMove.after);
      const answer = actual.line[1] ? reply.move(actual.line[1]) : null;
      const explanation = answer
        ? "After " +
          oldMove.san +
          ", " +
          answer.san +
          (answer.captured
            ? " takes the " + pieceNames[answer.captured]
            : answer.san.endsWith("#")
              ? " delivers mate"
              : answer.san.endsWith("+")
                ? " forces a response"
                : " is the engine’s reply") +
          ". "
        : "";
      return {
        ...candidate,
        explanation,
        best,
        actual,
        played: prior,
        title: "Position mutation",
        source: candidate.change,
        hint: classify(candidate.fen)[1],
        mutation: true,
      };
    }
  }
}

function lesson() {
  const t = lessons[index],
    id = generation,
    base = new Chess(t.fen),
    side = base.turn();
  markShown(t);
  let mistake;
  let selected = "",
    busy = false,
    retry = false,
    hinted = false;
  main.innerHTML = `<section class="practice"><div class="board"></div><div class="panel"><div class="label">${t.repeat ? "Review" : "Drill"} ${index + 1} / ${lessons.length}</div><p>${esc(summary)}</p><progress value="${index + 1}" max="${lessons.length}"></progress><h2>${t.title}</h2><p>${esc(t.source || "Fundamentals")} · ${side === "w" ? "White" : "Black"} to move</p><div id="coach" aria-live="polite"></div><div id="controls"></div><div class="row">${evidence.length ? '<button class="plain" id="report">Endgame DNA</button>' : ""}<button class="plain" id="end">End session</button></div></div></section>`;
  $("#end").onclick = home;
  if ($("#report"))
    $("#report").onclick = () => {
      generation++;
      engine?.terminate();
      engine = null;
      profile();
    };
  const coach = $("#coach"),
    controls = $("#controls");
  function draw(c = base, marks = []) {
    const squares = c
      .board()
      .flat()
      .map((p, i) => {
        const sq = "abcdefgh"[i % 8] + (8 - Math.floor(i / 8));
        return { p, sq, i };
      });
    if (side === "b") squares.reverse();
    const moves = selected
      ? base.moves({ square: selected, verbose: true })
      : [];
    $(".board").innerHTML = squares
      .map(
        ({ p, sq, i }, j) =>
          `<button aria-label="${sq}${p ? " " + pieceNames[p.type] : ""}" data-sq="${sq}" class="square ${((i % 8) + Math.floor(i / 8)) % 2 ? "dark" : ""} ${sq === selected || marks.includes(sq) ? "chosen" : ""} ${moves.some((m) => m.to === sq) ? "target" : ""}">${p ? `<svg viewBox="0 0 40 40"><use href="#${p.color + p.type}"/></svg>` : ""}<small>${j % 8 === 0 ? sq[1] : ""}${j >= 56 ? sq[0] : ""}</small></button>`,
      )
      .join("");
  }
  function reset() {
    selected = "";
    busy = false;
    draw(base, t.mutation ? [t.from, t.to] : []);
    coach.innerHTML =
      '<div class="note">' +
      (t.mutation
        ? "One piece shifted. Does " +
          new Chess(t.fen).move(t.played).san +
          " still work? Test it or find a better plan."
        : t.best.score === 9999
          ? "Find checkmate in one."
          : t.best.score > 180
            ? "Keep your winning advantage."
            : t.best.score < -180
              ? "Find the toughest defense."
              : "Find the strongest move.") +
      " Select a piece, then its destination.</div>";
    controls.innerHTML =
      '<div class="row"><button id="hint">' +
      icon("lightbulb") +
      'Hint</button><button id="reveal">Show line</button></div>';
    $("#hint").onclick = () => {
      hinted = true;
      coach.innerHTML = '<div class="note">' + t.hint + "</div>";
      selected = t.best.line[0].slice(0, 2);
      draw();
    };
    $("#reveal").onclick = () => {
      hinted = true;
      finish(t.best, true);
    };
    icons();
  }
  function finish(result, revealed = false) {
    busy = true;
    selected = "";
    if ((retry || hinted) && !t.repeat) {
      reviews.push(t);
    }
    let variation = new Chess(t.fen),
      active = result;
    let step = 0;
    coach.innerHTML = `<h3><span>${revealed ? "Model line" : "Well played"}</span></h3><div class="note">${describe(t.fen, result)}<br><b>${line(t.fen, result)}</b></div><p>${t.explanation || ""}${t.hint}</p>${t.played ? `<div class="note">${t.mutation ? "Previous plan" : sample ? "Sample move" : "Your move + engine replies"} · ${line(t.fen, t.actual)}<br>${describe(t.fen, t.actual)}</div>` : ""}`;
    controls.innerHTML =
      '<div class="row"><button id="prev">← Back</button><button id="forward">Play reply →</button></div><button class="primary" id="next">' +
      (index + 1 === lessons.length ? "Finish session" : "Next drill →") +
      "</button>";
    function render() {
      const m = variation.history({ verbose: true }).at(-1);
      draw(variation, m ? [m.from, m.to] : []);
      $("#prev").disabled = !step;
      $("#forward").disabled = step >= Math.min(5, active.line.length);
      $("#forward").textContent = step % 2 ? "Play reply →" : "Play move →";
    }
    $("#prev").onclick = () => {
      variation.undo();
      step--;
      render();
    };
    $("#forward").onclick = () => {
      variation.move(active.line[step++]);
      render();
    };
    if (t.actual && result.line[0] !== t.actual.line[0]) {
      const toggle = document.createElement("button");
      toggle.className = "plain";
      toggle.textContent = "Replay first move";
      controls.prepend(toggle);
      toggle.onclick = () => {
        active = active === result ? t.actual : result;
        toggle.textContent =
          active === result ? "Replay first move" : "Return to solution";
        variation = new Chess(t.fen);
        step = 0;
        render();
        $("#forward").click();
      };
    }
    $("#forward").click();
    const extras = document.createElement("div");
    extras.className = "extras";
    $("#next").before(extras);
    const alternative = t.mutation ? t.actual : mistake || t.actual;
    const pair =
      t.recorded?.length > 1 ||
      (alternative && alternative.line[0] !== t.best.line[0]);
    if (pair) {
      const btn = document.createElement("button");
      btn.id = "compare";
      btn.textContent = "Butterfly effect ↗";
      extras.append(btn);
      btn.onclick = () =>
        compare(
          t,
          alternative,
          t.best,
          t.mutation
            ? "Old plan"
            : mistake
              ? "Your attempt"
              : sample
                ? "Sample"
                : "Your move",
          "Engine",
        );
    }
    if (!t.mutation && !t.repeat) {
      const btn = document.createElement("button");
      btn.id = "mutate";
      btn.textContent = "Mutate position";
      extras.append(btn);
      btn.onclick = async () => {
        btn.disabled = true;
        btn.textContent = "Testing shifts…";
        $("#next").disabled = true;
        try {
          const variant = await mutate(t, result.line[0], id);
          if (id !== generation) return;
          if (
            variant &&
            !lessons.some((l) => position(l) === position(variant))
          ) {
            lessons.splice(++index, 0, variant);
            lesson();
            return;
          }
          btn.textContent = "No decisive shift found";
        } catch (e) {
          btn.textContent = "Retry mutation";
          btn.disabled = false;
        } finally {
          if (id === generation && btn.isConnected) $("#next").disabled = false;
        }
      };
    }
    $("#next").onclick = () => {
      if (++index < lessons.length) return lesson();
      main.innerHTML = `<section class="panel center"><div class="label">Session complete</div><h2>${lessons.length} ${lessons.length === 1 ? "position" : "positions"} trained</h2>${reviews.length ? '<button id="review">Review ' + reviews.length + " with hints or retries</button>" : ""}<button class="primary" id="again">${practiceLabel(pool)}</button><button class="plain" id="back">Back home</button></section>`;
      if (evidence.length) {
        $("#back").insertAdjacentHTML(
          "beforebegin",
          '<button class="plain" id="stats">Review Endgame DNA</button>',
        );
        $("#stats").onclick = profile;
      }
      $("#again").onclick = () => begin(pool);
      if (reviews.length)
        $("#review").onclick = () => {
          lessons = reviews.map((t) => ({ ...t, repeat: true }));
          reviews = [];
          index = 0;
          lesson();
        };
      $("#back").onclick = home;
    };
  }
  $(".board").onclick = async (e) => {
    if (busy) return;
    const sq = e.target.closest("button")?.dataset.sq;
    if (!sq) return;
    if (base.get(sq)?.color === side) {
      selected = selected === sq ? "" : sq;
      draw();
      return;
    }
    if (!selected) return;
    let options = base
      .moves({ square: selected, verbose: true })
      .filter((m) => m.to === sq);
    if (!options.length) return;
    if (options.length > 1) {
      modal(
        "<h2>Promote to</h2>" +
          options
            .map(
              (m) =>
                '<button data-promo="' +
                m.promotion +
                '">' +
                pieceNames[m.promotion] +
                "</button>",
            )
            .join(""),
      );
      $("article").onclick = (e) => {
        if (e.target.dataset.promo) {
          dlg.close();
          evaluate(options.find((m) => m.promotion === e.target.dataset.promo));
        }
      };
      return;
    }
    evaluate(options[0]);
  };
  async function evaluate(move) {
    busy = true;
    selected = "";
    draw(new Chess(move.after), [move.from, move.to]);
    coach.textContent = "Checking your move…";
    controls.innerHTML = "";
    let r;
    try {
      r = move.lan === t.best.line[0] ? t.best : await search(t.fen, move.lan);
    } catch {
      reset();
      coach.textContent = "Search interrupted. Please try again.";
      return;
    }
    if (id !== generation) return;
    if (sound(t, r)) return finish(r);
    mistake = r;
    retry = true;
    coach.innerHTML =
      '<h3>Try another move</h3><div class="note">' +
      move.san +
      " · " +
      describe(t.fen, r) +
      "<br>" +
      line(t.fen, r) +
      "</div><p>" +
      t.hint +
      "</p>";
    controls.innerHTML =
      '<button class="primary" id="retry">Try again</button><button class="plain" id="show">See stronger line</button>';
    $("#retry").onclick = reset;
    $("#show").onclick = () => finish(t.best, true);
  }
  reset();
}
theme();
home();
