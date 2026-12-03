require("dotenv").config();

const crypto = require("node:crypto");
const fs = require("node:fs");

const secret = process.env.WEBHOOK_SECRET;

if (!secret) {
  throw new Error("WEBHOOK_SECRET is missing from .env");
}

// Read the exact bytes that will be sent.
const rawBody = fs.readFileSync("webhook-payload.json");

const signature = crypto
  .createHmac("sha256", secret)
  .update(rawBody)
  .digest("hex");

console.log(signature);
