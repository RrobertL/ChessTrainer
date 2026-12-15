import fs from "node:fs";
import { build } from "esbuild";
const read = (p) => fs.readFileSync(p, "utf8"),
  data = (p) => fs.readFileSync(p).toString("base64");
const sf = "node_modules/stockfish/bin/stockfish-19-lite-single";
const code = (
  await build({
    entryPoints: ["app.js"],
    bundle: true,
    write: false,
    minify: true,
    define: {
      ART: JSON.stringify("data:image/webp;base64," + data("public/art.webp")),
      ENGINE: JSON.stringify(data(sf + ".js")),
      WASM: JSON.stringify(data(sf + ".wasm")),
    },
  })
).outputFiles[0].text;
fs.mkdirSync("output", { recursive: true });
fs.writeFileSync(
  "output/ChessTrainer.html",
  read("index.html")
    .replace("STYLE", () =>
      read("style.css").replace(
        "FONT",
        data(
          "node_modules/@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2",
        ),
      ),
    )
    .replace("SPRITE", () =>
      read("node_modules/cm-chessboard/assets/pieces/standard.svg")
        .split('<?xml version="1.0" encoding="UTF-8"?>')
        .pop(),
    )
    .replace("CODE", () => code.replace(/<\/script/gi, "<\\/script")),
);
