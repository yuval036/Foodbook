const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  const auth = req.header("Authorization") || req.header("authorization") || "";
  const token = /^Bearer\s+/i.test(auth) ? auth.replace(/^Bearer\s+/i, "") : null;
  if (!token) return res.status(401).json({ error: "No token" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = String(payload.id || payload.uid || "");
    if (!req.userId) return res.status(401).json({ error: "Invalid token" });
    next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
};