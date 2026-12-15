const http = require("node:http"),
  fs = require("node:fs");
http
  .createServer((req, res) => {
    const zip = req.url === "/source.zip";
    if (zip || req.url === "/download")
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="' +
          (zip ? "ChessTrainer-source.zip" : "ChessTrainer.html") +
          '"',
      );
    res.setHeader(
      "Content-Type",
      zip ? "application/zip" : "text/html; charset=utf-8",
    );
    fs.createReadStream(
      zip ? "output/ChessTrainer-source.zip" : "output/ChessTrainer.html",
    )
      .on("error", () => res.end())
      .pipe(res);
  })
  .listen(3000, "0.0.0.0");
