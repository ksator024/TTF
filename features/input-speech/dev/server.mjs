// input-speech · Testserver ohne Abhängigkeiten (Node ≥ 23.6), solange die Route nicht in der App hängt.
// Start im Repo-Ordner:  node features/input-speech/dev/server.mjs
// Key nur über die Umgebung:  $env:ELEVENLABS_API_KEY = Read-Host "Key"
// iPhone braucht HTTPS fürs Mikrofon → mit Zertifikat starten (Dateien liegen AUSSERHALB des Repos):
//   $env:DEV_HTTPS_CERT = "..\dev-cert\cert.pem"; $env:DEV_HTTPS_KEY = "..\dev-cert\key.pem"
import { createServer as createHttp } from "node:http";
import { createServer as createHttps } from "node:https";
import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { networkInterfaces } from "node:os";
import { handleTranscribeRequest } from "../server/stt.ts";

const PORT = Number(process.env.PORT ?? 3457);
const file = (rel) => new URL(rel, import.meta.url);
const tls =
  process.env.DEV_HTTPS_CERT && process.env.DEV_HTTPS_KEY
    ? { cert: readFileSync(process.env.DEV_HTTPS_CERT), key: readFileSync(process.env.DEV_HTTPS_KEY) }
    : null;

async function toWebRequest(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return new Request(`http://localhost${req.url}`, {
    method: req.method,
    headers: req.headers,
    body: req.method === "GET" || req.method === "HEAD" ? undefined : Buffer.concat(chunks),
  });
}

async function handler(req, res) {
  try {
    const { pathname } = new URL(req.url ?? "/", "http://localhost");
    if (req.method === "GET" && pathname === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(await readFile(file("./index.html")));
      return;
    }
    if (req.method === "GET" && pathname === "/recorder.js") {
      const ts = await readFile(file("../client/recorder.ts"), "utf8");
      res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" });
      res.end(stripTypeScriptTypes(ts));
      return;
    }
    if (req.method === "GET" && pathname === "/api/input-speech/status") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ elevenlabs: Boolean(process.env.ELEVENLABS_API_KEY) }));
      return;
    }
    if (pathname === "/api/input-speech") {
      const webRes = await handleTranscribeRequest(await toWebRequest(req));
      res.writeHead(webRes.status, Object.fromEntries(webRes.headers));
      res.end(Buffer.from(await webRes.arrayBuffer()));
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
  console.log(`input-speech Testseite: ${proto}://localhost:${PORT}`);
  if (lan.length) console.log(`iPhone (gleiches WLAN/Hotspot): ${lan.join("  ")}`);
  if (!tls) console.log("Ohne HTTPS: Mikro geht nur auf diesem Laptop (localhost), nicht auf dem iPhone.");
  console.log(`ElevenLabs-Key: ${process.env.ELEVENLABS_API_KEY ? "gesetzt" : "fehlt → keine Erkennung, nur Textfeld"}`);
});
