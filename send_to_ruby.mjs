#!/usr/bin/env node
/**
 * UniKey Cross-Language Demo — Node.js sender -> Ruby verifier.
 *
 * Usage:
 *     # Terminal 1: start the Ruby server
 *     cd ../demo-ruby && bundle exec ruby server.rb
 *
 *     # Terminal 2: send a packet from Node.js
 *     node send_to_ruby.mjs
 *     node send_to_ruby.mjs --url http://localhost:9001
 */

import { TrustPacket, KeyPair } from "unikey-tp";

const url = (() => {
  const idx = process.argv.indexOf("--url");
  return idx !== -1 ? process.argv[idx + 1] : "http://localhost:9001";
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

// 2. Register key
console.log(`\nRegistering key with ${url}...`);
const regResult = await postJSON(`${url}/register_key`, {
  domain: "demo-node.example.com",
  public_key: kp.publicKeyB64,
});
console.log(`  ->`, regResult);

// 3. Build and sign
const packet = TrustPacket.build({
  subject: "agent@demo-node.example.com",
  audience: "service@demo-ruby.example.com",
  action: "get_balance",
  scope: ["read:balance"],
  params: { account_id: "acct_99" },
  message: "What is my balance?",
  signingKey: kp,
  signerDomain: "demo-node.example.com",
});
console.log(`\nBuilt Trust Packet: ${packet.toDict().header.packet_id}`);

// 4. Send
console.log(`Sending to ${url}/verify...`);
const result = await postJSON(`${url}/verify`, packet.toDict());
console.log(`\n=== Response from Ruby server ===`);
console.log(JSON.stringify(result, null, 2));
