# ChessTrainer
An independent endgame trainer. Run npm ci, npm run build and npm start with Node 24, then open http://localhost:3000. The generated output/ChessTrainer.html bundles its worker, engine, font and graphics. Serve it as HTML on a static host or download and open it in a modern browser. The server also offers /download and /source.zip when the archive is present in output.

The browser fetches the named player's public monthly Chess.com archives newest first, then selects up to 30 recent games and filters for standard chess. Network restrictions or rate limits can prevent import. Import PGN takes the first 30 event records and matches the supplied player name. No games are uploaded to the app server. Session progress resets on reload.

For each game, sample the first, middle and final player decisions with at most 12 pieces. Compare unrestricted and played-move searches at depth 12. Rank each game's largest estimated change with an arctangent score transform and select up to six. Additional exercises bring short sessions to three. Lessons use heuristic hints and Stockfish lines, not tablebase proofs. Positions with no meaningful loss can be included for reinforcement.

For browser checks, start the server and run node work/test.cjs and node work/check.cjs with Chromium at /usr/bin/chromium. The latter attempts live access, then uses a deterministic simulated two-month archive and a local file.

App source released under GPL-3.0-or-later. Stockfish.js 19 Lite single-threaded build and corresponding upstream sources at https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.2 . See licenses for dependencies and Wikimedia piece credits. The original hero render is included in public. The Blender script in work/art.py uses /workspace as its working root.
