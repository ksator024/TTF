// Local comparison harness for #33, independent of the app router.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { scenarios } from "./scenarios.mjs";
import { POST } from "./route.ts";

const origin = "http://127.0.0.1:3233";
const cases = scenarios.map(({title, intent, profiles}) => ({ title, intent, count: profiles.length }));
const configured = !!process.env.DEEPSEEK_API_KEY?.trim();

createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.headers.host !== new URL(origin).host) return res.writeHead(403).end();
    if (req.method === "GET" && req.url === "/tokens.css") {
      const css = await readFile(new URL("../../docs/brand/tokens.css", import.meta.url));
      return res.writeHead(200, { "Content-Type": "text/css" }).end(css);
    }
    if (req.method === "GET" && req.url === "/icon.png") {
      const icon = await readFile(new URL("../../docs/brand/icons/meant-icon-180.png", import.meta.url));
      return res.writeHead(200, { "Content-Type": "image/png" }).end(icon);
    }
    if (req.method === "GET" && req.url === "/") {
      const html = await readFile(new URL("./preview.html", import.meta.url));
      return res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(html);
    }
    res.setHeader("Content-Type", "application/json");
    if (req.method === "GET" && req.url === "/data") {
      return res.end(JSON.stringify({ cases, configured }));
    }
    if (req.method !== "POST" || req.url !== "/compare") return res.writeHead(404).end();
    if (req.headers.origin !== origin || req.headers["content-type"] !== "application/json") {
      return res.writeHead(403).end();
    }
    let body = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 24000) return res.writeHead(413).end();
    }
    if (!configured) return res.writeHead(503).end();
    const { intent, index } = JSON.parse(body);
    if (!Number.isInteger(index) || !scenarios[index]) return res.writeHead(400).end();
    const { profiles } = scenarios[index];
    const results = await Promise.all(profiles.map(async profile => {
      const response = await POST(new Request(origin + "/api/f/render-message", {
        method: "POST", body: JSON.stringify({ intent, profile }),
      }), true);
      if (!response.ok) throw new Error("Invalid intent");
      return response.json();
    }));
    res.end(JSON.stringify({ intent, results }));
  } catch {
    res.writeHead(400).end(JSON.stringify({ error: "Bitte das Intent-JSON prüfen." }));
  }
}).listen(3233, "127.0.0.1", () => console.log(origin));
