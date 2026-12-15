# ChessTrainer
An independent endgame trainer. Run npm ci, npm run build and npm start with Node 24, then open http://localhost:3000. The generated output/ChessTrainer.html bundles its worker, engine, font and graphics. Serve it as HTML on a static host or download and open it in a modern browser. The server also offers /download and /source.zip when the archive is present in output.

The browser fetches the named player's public monthly Chess.com archives newest first, then selects up to 30 recent games and filters for standard chess. Network restrictions or rate limits can prevent import. Import PGN takes the first 30 event records and matches the supplied player name. No games are uploaded to the app server. Session progress resets on reload.

For each game, sample the first, middle and final player decisions with at most 12 pieces. Compare unrestricted and played-move searches at depth 12. Rank each game's largest estimated change with an arctangent score transform and select up to six. Additional exercises bring short sessions to three. Lessons use heuristic hints and Stockfish lines, not tablebase proofs. Positions with no meaningful loss can be included for reinforcement.

For browser checks, start the server and run node work/test.cjs and node work/check.cjs with Chromium at /usr/bin/chromium. The latter attempts live access, then uses a deterministic simulated two-month archive and a local file.

App source released under GPL-3.0-or-later. Stockfish.js 19 Lite single-threaded build and corresponding upstream sources at https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.2 . See licenses for dependencies and Wikimedia piece credits. The original hero render is included in public. The Blender script in work/art.py uses /workspace as its working root.

## Three ways to learn from a position

1. **Endgame DNA** groups every sampled decision by material and evaluation. Pick a category and a game to train it first. Counts reflect this session only. The demo uses three illustrative moves. A decision passes if the drop in 2 × atan(centipawns / 330) / π is below 0.10, it keeps a detected forced mate, avoids a new forced loss and takes any available mate in one. These estimates depend on search depth. Small samples cannot reliably measure overall ability.
2. **Butterfly effect** opens after a solution or reveal when a comparison is available. Step both boards up to ten half-moves. When the PGN contains a reply, the left board starts with the recorded continuation. Switch to projections to see the engine's response. Scores refer to the opening decision of each line.
3. **Position mutations** test a previous plan on a synthetic board. After a drill choose Mutate position. The trainer tests up to 14 nearby king or pawn shifts that keep the old move legal. It offers a variant only when the earlier answer misses a mate in one or loses more than 0.18 on the compressed scale and fails the drill. Positions with castling or en passant rights are skipped. Constructed positions are exercises and do not count toward the report.

Try the demo, choose Start practice, then Show line and Mutate position. Run node work/lab.cjs with the app running to test the report, twin boards and a mutation on desktop and mobile layouts.
