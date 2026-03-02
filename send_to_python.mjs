#!/usr/bin/env node
/**
 * UniKey Cross-Language Demo — Node.js sender -> Python verifier.
 *
 * Generates a keypair, registers it with the Python demo server,
 * then sends a signed Trust Packet for verification.
 *
 * Usage:
 *     # Terminal 1: start the Python server
 *     cd ../demo-python && python server.py
 *
 *     # Terminal 2: send a packet from Node.js
 *     node send_to_python.mjs
 *     node send_to_python.mjs --url http://localhost:9000
 */

import { TrustPacket, KeyPair } from "unikey-tp";

const url = (() => {
  const idx = process.argv.indexOf("--url");
  return idx !== -1 ? process.argv[idx + 1] : "http://localhost:9000";
})();

async function postJSON(endpoint, data) {
  const body = JSON.stringify(data);
  const resp = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
  return resp.json();
}

// 1. Generate keypair
const kp = KeyPair.generate();
console.log(`Generated keypair (public: ${kp.publicKeyB64.slice(0, 20)}...)`);

// 2. Register our public key with the server (replaces DNS in the demo)
console.log(`\nRegistering key with ${url}...`);
const regResult = await postJSON(`${url}/register_key`, {
  domain: "demo-node.example.com",
  public_key: kp.publicKeyB64,
});
console.log(`  ->`, regResult);

// 3. Build and sign a Trust Packet
const packet = TrustPacket.build({
  subject: "agent@demo-node.example.com",
  audience: "service@demo-python.example.com",
  action: "check_inventory",
  scope: ["read:inventory"],
  params: { sku: "SHOE-42", warehouse: "us-west" },
  message: "Check stock for SKU SHOE-42.",
  signingKey: kp,
  signerDomain: "demo-node.example.com",
});
console.log(`\nBuilt Trust Packet: ${packet.toDict().header.packet_id}`);

// 4. Send it
console.log(`Sending to ${url}/verify...`);
const result = await postJSON(`${url}/verify`, packet.toDict());
console.log(`\n=== Response from Python server ===`);
console.log(JSON.stringify(result, null, 2));
