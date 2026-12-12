// output-voice · Testserver ohne Abhängigkeiten (nur Node ≥ 23.6), solange das Next.js-Gerüst fehlt.
// Start im Repo-Ordner:  node features/output-voice/dev/server.mjs
// Key nur über die Umgebung, nie in eine Datei im Repo:  $env:ELEVENLABS_API_KEY = Read-Host "Key"
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { networkInterfaces } from "node:os";
import { handleVoiceRequest } from "../server/tts.ts";

const PORT = Number(process.env.PORT ?? 3456);
const file = (rel) => new URL(rel, import.meta.url);

async function toWebRequest(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return new Request(`http://localhost${req.url}`, {
    method: req.method,
    headers: req.headers,
    body: req.method === "GET" || req.method === "HEAD" ? undefined : Buffer.concat(chunks),
  });
}

async function sendWebResponse(res, webRes) {
  res.writeHead(webRes.status, Object.fromEntries(webRes.headers));
  res.end(Buffer.from(await webRes.arrayBuffer()));
}

createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url ?? "/", "http://localhost");
    if (req.method === "GET" && pathname === "/") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(await readFile(file("./index.html")));
      return;
    }
    if (req.method === "GET" && pathname === "/player.js") {
      const ts = await readFile(file("../client/player.ts"), "utf8");
      res.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" });
      res.end(stripTypeScriptTypes(ts));
      return;
    }
    if (req.method === "GET" && pathname === "/api/output-voice/status") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ elevenlabs: Boolean(process.env.ELEVENLABS_API_KEY) }));
      return;
    }
    if (pathname === "/api/output-voice") {
      await sendWebResponse(res, await handleVoiceRequest(await toWebRequest(req)));
      return;
    }
    res.writeHead(404).end("not found");
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500);
    res.end("error");
  }
}).listen(PORT, "0.0.0.0", () => {
  const lan = Object.values(networkInterfaces())
    .flat()
    .filter((i) => i && i.family === "IPv4" && !i.internal)
    .map((i) => `http://${i.address}:${PORT}`);
  console.log(`output-voice Testseite: http://localhost:${PORT}`);
  if (lan.length) console.log(`iPhone (gleiches WLAN): ${lan.join("  ")}`);
  console.log(`ElevenLabs-Key: ${process.env.ELEVENLABS_API_KEY ? "gesetzt" : "fehlt → nur Browser-Fallback"}`);
});
