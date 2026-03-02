# UniKey Node.js Demo

Minimal demo showing Trust Packet creation, signing, and verification using the [unikey-tp](../unikey-node) Node.js library.

## Setup

```bash
cd demo-node
npm install
```

## 1. Standalone Demo

Build a Trust Packet, sign it, verify it, and demonstrate tamper detection — all locally, no network needed:

```bash
node demo.mjs
```

Output:

```
=== KeyPair Generated ===
  Public key:  nu0Y5WJFUk4Sr0Vu7n45WxetF+yIrzRDNT31PUZ01Cc=
  DNS record:  v=DKIM1; k=ed25519; p=nu0Y5WJFUk4Sr0Vu7n45WxetF+yIrzRDNT31PUZ01Cc=

=== Trust Packet Built ===
  { full signed JSON packet... }

=== Verification Result ===
  Valid:        true
  Subject:      claude@user.example.com
  Action:       purchase_item
  Signer:       user.example.com

=== Tamper Detection ===
  Tampered packet valid: false
  Error: Signature verification failed for signer: user.example.com
```

## 2. HTTP Verifier Server

Start a tiny server that accepts Trust Packets via POST:

```bash
node server.mjs              # port 9002
node server.mjs --port 9003  # custom port
```

Endpoints:

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/verify` | Verify a Trust Packet |
| `POST` | `/register_key` | Register a signer's public key (replaces DNS for demo) |
| `GET`  | `/` | Status |

## 3. Cross-Language: Node.js -> Python

```bash
# Terminal 1: start the Python verifier
cd ../demo-python && python server.py

# Terminal 2: send from Node.js
node send_to_python.mjs
```

## 4. Cross-Language: Node.js -> Ruby

```bash
# Terminal 1: start the Ruby verifier
cd ../demo-ruby && bundle exec ruby server.rb

# Terminal 2: send from Node.js
node send_to_ruby.mjs
```

Both demonstrate that a packet signed in Node.js is fully verifiable by Python or Ruby — the canonical JSON serialization and Ed25519 signatures are identical across implementations.

## Files

| File | What It Does |
|------|--------------|
| `demo.mjs` | Standalone build/sign/verify round-trip |
| `server.mjs` | HTTP server that verifies incoming Trust Packets |
| `send_to_python.mjs` | Sends a signed packet to the Python demo server |
| `send_to_ruby.mjs` | Sends a signed packet to the Ruby demo server |
