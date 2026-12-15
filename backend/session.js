const crypto = require("crypto");

const secret = process.env.AUTH_SECRET || crypto.randomBytes(32);
const sign = (payload) =>
  crypto.createHmac("sha256", secret).update(payload).digest();

function createToken(user) {
  const payload = Buffer.from(
    JSON.stringify({ sub: user.id, role: user.role, exp: Date.now() + 8 * 60 * 60 * 1000 }),
  ).toString("base64url");
  return `${payload}.${sign(payload).toString("base64url")}`;
}

function requireSession(req, res, next) {
  const match = /^Bearer ([\w-]+)\.([\w-]+)$/i.exec(req.get("Authorization") || "");
  if (match) {
    const [, payload, signature] = match;
    const actual = Buffer.from(signature, "base64url");
    const expected = sign(payload);
    if (actual.length === expected.length && crypto.timingSafeEqual(actual, expected)) {
      try {
        const session = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        if (/^[1-9]\d*$/.test(String(session.sub)) && Number.isFinite(session.exp) && session.exp > Date.now()) {
          req.session = session;
          return next();
        }
      } catch {
        return res.status(401).json({ message: "Silakan masuk kembali." });
      }
    }
  }
  return res.status(401).json({ message: "Silakan masuk kembali." });
}

module.exports = { createToken, requireSession };
