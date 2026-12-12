// input-gesture · Testseite ohne Build (Node ≥ 23.6). Kein API-Key nötig – alles läuft im Browser.
// Start im Repo-Ordner:  node features/input-gesture/dev/server.mjs
// iPhone braucht HTTPS für die Kamera → mit Zertifikat (liegt AUSSERHALB des Repos):
//   $env:DEV_HTTPS_CERT = "..\dev-cert\cert.pem"; $env:DEV_HTTPS_KEY = "..\dev-cert\key.pem"
import { createServer as createHttp } from "node:http";
import { createServer as createHttps } from "node:https";
import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { networkInterfaces } from "node:os";

const PORT = Number(process.env.PORT ?? 3458);
const file = (rel) => new URL(rel, import.meta.url);
const pkg = JSON.parse(readFileSync(new URL("../../../node_modules/@mediapipe/tasks-vision/package.json", import.meta.url), "utf8"));
const CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${pkg.version}/vision_bundle.mjs`;
const tls =
  process.env.DEV_HTTPS_CERT && process.env.DEV_HTTPS_KEY
    ? { cert: readFileSync(process.env.DEV_HTTPS_CERT), key: readFileSync(process.env.DEV_HTTPS_KEY) }
    : null;

async function handler(req, res) {
  try {
    const { pathname } = new URL(req.url ?? "/", "http://localhost");
    if (pathname === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(await readFile(file("./index.html")));
      return;
    }
    if (pathname === "/gestures.js") {
      const ts = await readFile(file("../client/gestures.ts"), "utf8");
      const js = stripTypeScriptTypes(ts).replace(/import\(\s*["']@mediapipe\/tasks-vision["']\s*\)/, `import("${CDN}")`);
      res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" });
      res.end(js);
      return;
    }
    res.writeHead(404).end("not found");
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500);
    res.end("error");
  }
}

const server = tls ? createHttps(tls, handler) : createHttp(handler);
server.listen(PORT, "0.0.0.0", () => {
  const proto = tls ? "https" : "http";
  const lan = Object.values(networkInterfaces())
    .flat()
    .filter((i) => i && i.family === "IPv4" && !i.internal)
    .map((i) => `${proto}://${i.address}:${PORT}`);
  console.log(`input-gesture Testseite: ${proto}://localhost:${PORT}`);
  if (lan.length) console.log(`iPhone (gleiches WLAN/Hotspot): ${lan.join("  ")}`);
  if (!tls) console.log("Ohne HTTPS: Kamera geht nur auf diesem Laptop (localhost), nicht auf dem iPhone.");
});
