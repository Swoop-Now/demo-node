#!/usr/bin/env node
/**
 * UniKey Trust Packet Demo — tiny HTTP verifier.
 *
 * Receives Trust Packets via POST and verifies them.
 * Run this, then send packets from the Python or Ruby demos (or curl).
 *
 * Usage:
 *     node server.mjs                   # start on port 9002
 *     node server.mjs --port 9003       # custom port
 */

import http from "node:http";
import { TrustPacket } from "unikey-tp";

// In a real app, keys come from DNS. For the demo, we accept a
// pre-shared public key seeded via POST /register_key.
const KNOWN_KEYS = {};

const port = (() => {
  const idx = process.argv.indexOf("--port");
  return idx !== -1 ? parseInt(process.argv[idx + 1], 10) : 9002;
})();

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString()));
  });
}

function respond(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data, null, 2));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);

  if (req.method === "GET" && url.pathname === "/") {
    respond(res, 200, {
      service: "UniKey Node.js Demo Verifier",
      endpoint: "POST /verify with a Trust Packet JSON body",
      registered_keys: Object.keys(KNOWN_KEYS),
    });
    return;
  }

  if (req.method !== "POST") {
    respond(res, 404, { error: "not found" });
    return;
  }

  const body = await readBody(req);

  if (url.pathname === "/register_key") {
    const data = JSON.parse(body);
    KNOWN_KEYS[data.domain] = data.public_key;
    console.log(`  Registered key for ${data.domain}`);
    respond(res, 200, { registered: data.domain });
    return;
  }

  if (url.pathname === "/verify") {
    let packetData;
    try {
      packetData = JSON.parse(body);
    } catch {
      respond(res, 400, { error: "invalid JSON" });
      return;
    }

    const signer = packetData.signatures?.[0]?.signer || "";
    const publicKey = KNOWN_KEYS[signer];

    if (!publicKey) {
      respond(res, 401, {
        error: `unknown signer: ${signer}`,
        hint: "POST /register_key first",
      });
      return;
    }

    const result = await TrustPacket.verify(packetData, {
      publicKeyB64: publicKey,
      dnsLookup: false,
    });

    if (result.valid) {
      console.log(`  VERIFIED: ${result.subject} -> ${result.action}`);
      respond(res, 200, {
        verified: true,
        subject: result.subject,
        action: result.action,
        params: result.params,
        signer: result.signer,
      });
    } else {
      console.log(`  REJECTED: ${result.error}`);
      respond(res, 401, { verified: false, error: result.error });
    }
    return;
  }

  respond(res, 404, { error: "not found" });
});

server.listen(port, () => {
  console.log(`UniKey Node.js demo verifier running on http://localhost:${port}`);
  console.log(`  POST /verify         — verify a Trust Packet`);
  console.log(`  POST /register_key   — register a signer's public key`);
  console.log(`  GET  /               — status`);
  console.log();
});
