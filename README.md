# ChessTrainer
An independent endgame trainer. Run npm ci, npm run build and npm start with Node 24, then open http://localhost:3000. The generated output/ChessTrainer.html bundles its worker, engine, font and graphics. Serve it as HTML on a static host or download and open it in a modern browser. The server also offers /download and /source.zip when the archive is present in output.

The browser fetches the named player's public monthly Chess.com archives newest first, then selects up to 30 recent games and filters for standard chess. Network restrictions or rate limits can prevent import. Import PGN takes the first 30 event records and matches the supplied player name. No games are uploaded to the app server. The current drill resets on reload. The browser remembers up to 500 recent position fingerprints per player when local storage is available.

For each game, sample the first, middle and final player decisions with at most 12 pieces. Compare unrestricted and played-move searches at depth 12. Rank each game's largest drop in Tempo winning chances and select up to six. Category practice uses only distinct positions from the selected group. Mixed practice also includes supplemental exercises for small sets. Each session prioritizes unseen positions and offers an explicit replay when the pool is exhausted. Choosing a specific move always opens that position. Hinted and missed drills are available for optional review. Lessons use heuristic hints and Stockfish lines, not tablebase proofs. Positions with no meaningful loss can be included for reinforcement.

For browser checks, start the server and run node work/test.cjs and node work/check.cjs with Chromium at /usr/bin/chromium. The latter attempts live access, then uses a deterministic simulated two-month archive and a local file.

App source released under GPL-3.0-or-later. Stockfish.js 19 Lite single-threaded build and corresponding upstream sources at https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.2 . See licenses for dependencies and Wikimedia piece credits. The original hero render is included in public. The Blender script in work/art.py uses /workspace as its working root.

## Three ways to learn from a position

1. **Endgame DNA** groups every sampled decision by material and evaluation. Pick a category and a game to train it first. Counts reflect this session only. The demo uses three illustrative moves. A decision passes if Tempo grades it Good or better, it keeps a detected forced mate, avoids a new forced loss and takes any available mate in one. These estimates depend on search depth. Small samples cannot reliably measure overall ability.
2. **Butterfly effect** opens after a solution or reveal when a comparison is available. Step both boards up to ten half-moves. When the PGN contains a reply, the left board starts with the recorded continuation. Switch to projections to see the engine's response. Scores refer to the opening decision of each line.
3. **Position mutations** test a previous plan on a synthetic board. After a drill choose Mutate position. The trainer tests up to 14 nearby king or pawn shifts that keep the old move legal. It offers a variant only when the earlier answer misses a mate in one or loses more than 0.18 on the compressed scale and fails the drill. Positions with castling or en passant rights are skipped. Constructed positions are exercises and do not count toward the report.

Try the demo, choose a practice category and its practice button, then Show line and Mutate position. Run node work/lab.cjs with the app running to test the report, twin boards and a mutation on desktop and mobile layouts.

## Tempo move review

The standalone trainer includes selected functions from [Tempo at fa19152](https://github.com/RrobertL/ChessAnalysis/tree/fa19152b19b83a6d394068ba881775567166c5ec). The Stockfish protocol, grades, win function, sacrifice analysis, shared labels and forcing-line text come from engine.js. Tactical explanations come from tactics.js. Classic labels and the short review message branches come from main.jsx. The adapter in tempo/review.mjs supplies the previous ply for swing detection when available and omits opening-book lookup for endgame exercises.

Classic labels appear first, followed by Common names where they differ. During a retry the alternative is withheld until reveal. Drill constraints still apply separately, so a slower forced mate can earn Excellent while missing a one-move goal. The trainer searches to depth 12. Full Tempo reviews may use a different search budget, so evaluations can differ. Run node work/grades.mjs for the move review checks.
