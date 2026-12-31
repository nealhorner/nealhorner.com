// Serves the JSON fixtures in e2e/fixtures/ocean for the e2e build (see playwright.config.ts).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { basename, join } from "node:path";

const dir = join(import.meta.dirname, "fixtures", "ocean");
const port = Number(process.argv[2] ?? 4174);

createServer(async (req, res) => {
  // basename() keeps requests inside the fixtures folder.
  const name = basename(new URL(req.url ?? "/", "http://localhost").pathname);
  try {
    const body = await readFile(join(dir, name || "stats.json"));
    res.writeHead(200, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, "127.0.0.1");
