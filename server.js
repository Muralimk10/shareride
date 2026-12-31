const express = require("express");
const session = require("cookie-session");
const bcrypt = require("bcryptjs");
const db = require("./db");
const app = express();

app.set("trust proxy", 1);
if (globalThis.CF_DB) app.use((req, res, next) => { req.headers["x-forwarded-proto"] = "https"; next(); });
app.use(express.json({ limit: "4mb" }));
const configured = Boolean(process.env.SESSION_SECRET && (!process.env.VERCEL || process.env.DATABASE_URL || globalThis.CF_DB));
app.use(express.static(require("path").join(__dirname, "public")));
app.get("/", (req, res) => res.redirect("/index.html"));
if (!configured) app.use("/api", (req, res, next) => {
  if (req.method === "GET" && req.path === "/me") return res.json(null);
  if (req.method === "GET" && req.path === "/config") return res.json({ googleClientId: "" });
  return res.status(503).json({ error: "Share Ride backend is not configured yet. Please try again later." });
});
if (configured) app.use(session({
  name: "shareride",
  keys: [process.env.SESSION_SECRET],
  httpOnly: true,
  sameSite: "lax",
  secure: !!(process.env.VERCEL || globalThis.CF_DB),
  maxAge: 7 * 24 * 60 * 60 * 1000,
}));


app.post("/api/signup", async (req, res) => {
  const { name, phone, password, ageConfirmed } = req.body || {};
  if (ageConfirmed !== true) return res.status(400).json({ error: "Confirm that you are 18 or older" });
  if (typeof name !== "string" || !name.trim() || name.length > 80 || !/^\d{10}$/.test(phone) || typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72)
    return res.status(400).json({ error: "Enter name, 10-digit phone and 8+ character password" });
  const hash = await bcrypt.hash(password, 10);
  const r = await db.query(
    "INSERT INTO users (name, phone, password_hash) VALUES ($1,$2,$3) ON CONFLICT (phone) DO NOTHING RETURNING id, name",
    [name.trim(), phone, hash]);
  if (!r.rows[0]) return res.status(400).json({ error: "Phone already registered" });
  req.session.user = r.rows[0];
  res.json(req.session.user);
});

app.post("/api/login", async (req, res) => {
  const { phone, password } = req.body || {};
  if (!/^\d{10}$/.test(phone) || typeof password !== "string" || Buffer.byteLength(password) > 72) return res.status(400).json({ error: "Enter a valid phone and password" });
  const user = (await db.query("SELECT * FROM users WHERE phone = $1", [phone])).rows[0];
  if (!user?.password_hash || !(await bcrypt.compare(String(password), user.password_hash)))
    return res.status(401).json({ error: "Wrong phone or password" });
  req.session.user = { id: user.id, name: user.name };
  res.json(req.session.user);
});

app.get("/api/me", (req, res) => res.json(req.session.user || null));
app.post("/api/logout", (req, res) => { req.session = null; res.json({}); });

if (configured) {
require("./privacy")(app);
require("./google")(app, db);
require("./profile")(app, db);
require("./search")(app, db);
require("./rides")(app, db);
require("./verify")(app, db);
require("./rules")(app, db);
require("./account")(app, db);
require("./documents")(app, db);
}

app.use("/api", (req, res) => res.status(404).json({ error: "API endpoint not found" }));
app.use((err, req, res, next) => {
  console.error("Request error:", err.code || err.name);
  if (res.headersSent) return next(err);
  const status = err.status === 400 || err.status === 413 ? err.status : 500;
  res.status(status).json({ error: status === 400 ? "Invalid request" : status === 413 ? "Request too large" : "Service unavailable. Please try again." });
});

// Vercel imports the app; your PC or an Oracle server starts it here
if (!process.env.VERCEL && !globalThis.CF_DB) {
  app.listen(process.env.PORT || 3000, process.env.HOST || "127.0.0.1", () =>
    console.log("Share Ride running at http://localhost:3000"));
}
module.exports = app;
