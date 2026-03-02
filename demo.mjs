#!/usr/bin/env node
/**
 * UniKey Trust Packet Demo — standalone round-trip.
 *
 * Generates a keypair, builds a signed Trust Packet, then verifies it.
 * No network or DNS required.
 */

import { TrustPacket, KeyPair } from "unikey-tp";

// 1. Generate an Ed25519 keypair
const kp = KeyPair.generate();
console.log("=== KeyPair Generated ===");
console.log(`  Public key:  ${kp.publicKeyB64}`);
console.log(`  DNS record:  ${kp.dnsRecord()}`);
console.log();

// 2. Build and sign a Trust Packet
const packet = TrustPacket.build({
  subject: "claude@user.example.com",
  audience: "orders@acme-store.com",
  action: "purchase_item",
  scope: ["purchase:items", "spend:150"],
  params: {
    item: "blue purse",
    max_price: 150,
    callback_url: "https://device.example.com/cb/123",
  },
  message: "Please purchase a blue purse for my girlfriend.",
  signingKey: kp,
  signerDomain: "user.example.com",
  ttl: 300,
});

console.log("=== Trust Packet Built ===");
console.log(packet.toJSON(2));
console.log();

// 3. Verify it (using the known public key, no DNS needed)
const result = await TrustPacket.verify(packet.toDict(), {
  publicKeyB64: kp.publicKeyB64,
  dnsLookup: false,
});

console.log("=== Verification Result ===");
console.log(`  Valid:        ${result.valid}`);
console.log(`  Subject:      ${result.subject}`);
console.log(`  Action:       ${result.action}`);
console.log(`  Scope:        ${JSON.stringify(result.scope)}`);
console.log(`  Params:       ${JSON.stringify(result.params)}`);
console.log(`  Callback URL: ${result.callback_url}`);
console.log(`  Signer:       ${result.signer}`);
console.log(`  Message:      ${result.message}`);
console.log();

// 4. Demonstrate tamper detection
console.log("=== Tamper Detection ===");
const tampered = packet.toDict();
tampered.payload.params.max_price = 99999;

const badResult = await TrustPacket.verify(tampered, {
  publicKeyB64: kp.publicKeyB64,
  dnsLookup: false,
});
console.log(`  Tampered packet valid: ${badResult.valid}`);
console.log(`  Error: ${badResult.error}`);
