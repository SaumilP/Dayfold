// Local preview for the compiled app. No npm packages or Rust required.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
const server = createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  const file = path === "/" ? "index.html" : path.slice(1);
  if (!/^(index\.html|assets\/[a-zA-Z0-9_-]+\.(css|js|woff2|svg))$/.test(file))
    return res.writeHead(404).end();
  try {
    const bytes = await readFile(new URL("./dist/" + file, import.meta.url));
    res
      .writeHead(200, {
        "Content-Type": types[extname(file)],
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      })
      .end(bytes);
  } catch {
    res.writeHead(404).end("Missing web build. Run npm ci and npm run build.");
  }
});
server.on("error", (e) => {
  console.error(
    e.code === "EADDRINUSE"
      ? "Port 1420 is busy. Stop the other Dayfold process first."
      : e,
  );
  process.exitCode = 1;
});
server.listen(1420, "127.0.0.1", () =>
  console.log(
    "Dayfold is running at http://127.0.0.1:1420 — use Ctrl+C to stop.",
  ),
);
