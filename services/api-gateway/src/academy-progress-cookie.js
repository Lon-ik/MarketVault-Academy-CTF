"use strict";
const crypto = require("node:crypto");

const PREFIX = "mv_ap_";
const VERSION = "v1";
const DOMAIN = "marketvault.academy.progress\0";
const MAX_AGE = 365 * 24 * 60 * 60 * 1000;
const MAX_VALUE = 64;
const MAX_TASKS = 48;
const MAX_COUNT = 65535;
const UINT32 = 0xffffffff;
const EMPTY = Object.freeze([0, 0, 0, 0]); // solvedAt, hints, revealed, attempts

function validId(id) { return Number.isSafeInteger(id) && id > 0 && id <= UINT32; }

function makeCodec(secret) {
  if (!/^[0-9a-f]{64}$/i.test(secret || "")) return null;
  const key = Buffer.from(secret, "hex");
  function signature(id, data) {
    return crypto.createHmac("sha256", key).update(DOMAIN).update(String(id)).update("\0").update(data).digest();
  }
  function readOne(id, value) {
    if (!validId(id) || typeof value !== "string" || value.length > MAX_VALUE) return null;
    const m = /^(v1)\.([A-Za-z0-9_-]{12})\.([A-Za-z0-9_-]{43})$/.exec(value);
    if (!m) return null;
    const incoming = Buffer.from(m[3], "base64url");
    const expected = signature(id, m[1] + "." + m[2]);
    if (incoming.length !== expected.length ||
        incoming.toString("base64url") !== m[3] ||
        !crypto.timingSafeEqual(incoming, expected)) return null;
    const bytes = Buffer.from(m[2], "base64url");
    if (bytes.length !== 9 || bytes[6] > 1) return null;
    return [bytes.readUInt32BE(0), bytes.readUInt16BE(4), bytes[6], bytes.readUInt16BE(7)];
  }
  function read(cookies) {
    const progress = new Map();
    for (const [name, value] of Object.entries(cookies || {})) {
      if (progress.size >= MAX_TASKS) break;
      const match = /^mv_ap_([1-9][0-9]{0,9})$/.exec(name);
      if (!match) continue;
      const id = Number(match[1]);
      const row = readOne(id, value);
      if (row) progress.set(id, row);
    }
    return progress;
  }
  function write(id, row) {
    if (!validId(id) || !Array.isArray(row) || row.length !== 4 ||
      !row.every(n => Number.isSafeInteger(n) && n >= 0) || row[0] > UINT32 ||
      row[1] > MAX_COUNT || row[2] > 1 || row[3] > MAX_COUNT) throw new TypeError("Invalid academy progress");
    const bytes = Buffer.alloc(9);
    bytes.writeUInt32BE(row[0], 0);
    bytes.writeUInt16BE(row[1], 4);
    bytes[6] = row[2];
    bytes.writeUInt16BE(row[3], 7);
    const data = VERSION + "." + bytes.toString("base64url");
    const value = data + "." + signature(id, data).toString("base64url");
    return [PREFIX + id, value];
  }
  return { read, write };
}

function update(progress, id, action, now = Math.floor(Date.now() / 1000)) {
  const valid = Number(id);
  const old = progress.get(valid) || EMPTY;
  const next = [...old];
  if (action === "hint") next[1] = Math.min(MAX_COUNT, old[1] + 1);
  if (action === "reveal") next[2] = 1;
  if (action === "miss") next[3] = Math.min(MAX_COUNT, old[3] + 1);
  if (action === "solve") { next[0] = old[0] || now; next[3] = Math.max(1, old[3]); }
  progress.set(valid, next);
  return [valid, next];
}

function cookieOptions(req, allowLoopback) {
  const hostname = String(req.hostname || "").toLowerCase();
  const loopback = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(hostname);
  return { path: "/api/academy", httpOnly: true, sameSite: "lax", secure: Boolean(req.secure) || !(allowLoopback && loopback), maxAge: MAX_AGE };
}

module.exports = { makeCodec, update, cookieOptions, EMPTY, MAX_VALUE };
