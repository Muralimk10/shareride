module.exports = (app, db) => {
  const auth = (req, res, next) => req.session.user ? next() : res.status(401).json({ error: "Please log in" });
  const fmt = "to_char(r.ride_time, 'DD Mon, HH12:MI AM') AS time";

  app.post("/api/rides", auth, async (req, res) => {
    const { type, from, to, time, seats, price, category = "general" } = req.body || {};
    const count = Number(seats), cost = Number(price);
    const localTime = typeof time === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(time) ? new Date(time + "+05:30") : null;
    if (!["car", "bike"].includes(type) || typeof from !== "string" || typeof to !== "string" || !from.trim() || !to.trim() || from.length > 160 || to.length > 160 || from.trim().toLowerCase() === to.trim().toLowerCase() || !(localTime > new Date()) ||
        !Number.isInteger(count) || count < 1 || count > (type === "bike" ? 1 : 3) ||
        !Number.isInteger(cost) || cost < 1 || cost > 5000)
      return res.status(400).json({ error: "Fill all fields with a future date and time" });
    if (!["general", "women-only", "tourist-trips", "temple-trips", "airport-stations"].includes(category))
      return res.status(400).json({ error: "Choose a valid trip category" });
    if (category === "women-only") {
      const details = await db.query("SELECT gender FROM user_details WHERE user_id = $1", [req.session.user.id]);
      if (details.rows[0]?.gender !== "Female") return res.status(403).json({ error: "Women Only rides require a Female profile. Profile gender is self-reported, not verified." });
    }
    await db.query(
      `INSERT INTO rides (driver_id, vehicle_type, from_place, to_place, ride_time, seats, price, original_price, category)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$7,$8)`,
      [req.session.user.id, type, from.trim(), to.trim(), time, count, cost, category]);
    res.json({ ok: true });
  });

  app.get("/api/myrides", auth, async (req, res) => {
    const r = await db.query(
      `SELECT id, from_place AS "from", to_place AS "to", price, original_price AS original
       FROM rides WHERE driver_id = $1 ORDER BY ride_time`, [req.session.user.id]);
    res.json(r.rows);
  });

  app.post("/api/rides/:id/price", auth, async (req, res) => {
    const r = await db.query(
      "UPDATE rides SET price = $1 WHERE id = $2 AND driver_id = $3 AND $1 <= original_price AND $1 > 0",
      [Math.floor(Number(req.body.price)), Number(req.params.id), req.session.user.id]);
    r.rowCount ? res.json({ ok: true }) : res.status(400).json({ error: "Price not allowed" });
  });

  app.post("/api/bookings", auth, async (req, res) => {
    const me = req.session.user.id, ride = Number(req.body.rideId);
    if (!Number.isSafeInteger(ride) || ride < 1) return res.status(400).json({ error: "Invalid ride" });
    const c = await db.connect();
    try {
      await c.query("BEGIN");
      await c.query("SELECT id FROM rides WHERE id = $1 FOR UPDATE", [ride]);
      const r = await c.query(
      `INSERT INTO bookings (ride_id, passenger_id, agreed_price)
       SELECT id, $2, price FROM rides WHERE id = $1 AND seats > 0 AND driver_id <> $2 AND ride_time > (NOW() AT TIME ZONE 'Asia/Kolkata')
       AND (category <> 'women-only' OR (EXISTS (SELECT 1 FROM user_details WHERE user_id = $2 AND gender = 'Female') AND EXISTS (SELECT 1 FROM user_details WHERE user_id = rides.driver_id AND gender = 'Female')))
       AND NOT EXISTS (SELECT 1 FROM bookings WHERE ride_id = $1 AND passenger_id = $2 AND status <> 'cancelled')`,
      [ride, me]);
      await c.query("COMMIT");
      r.rowCount ? res.json({ ok: true }) : res.status(400).json({ error: "Already requested or ride not available" });
    } catch (e) {
      await c.query("ROLLBACK"); throw e;
    } finally { c.release(); }
  });

  app.get("/api/bookings", auth, async (req, res) => {
    const r = await db.query(
      `SELECT b.id, b.status, b.agreed_price AS price, r.from_place, r.to_place, ${fmt},
       p.name AS passenger, d.name AS driver, r.driver_id = $1 AS mine
       FROM bookings b JOIN rides r ON r.id = b.ride_id
       JOIN users p ON p.id = b.passenger_id JOIN users d ON d.id = r.driver_id
       WHERE b.passenger_id = $1 OR r.driver_id = $1 ORDER BY b.id DESC`, [req.session.user.id]);
    res.json(r.rows);
  });

  async function acceptedBooking(req) {
    const id = Number(req.params.id), me = req.session.user.id;
    if (!Number.isSafeInteger(id) || id < 1) return false;
    return (await db.query(
      "SELECT 1 FROM bookings b JOIN rides r ON r.id = b.ride_id WHERE b.id = $1 AND b.status = 'accepted' AND $2 IN (b.passenger_id, r.driver_id)",
      [id, me])).rows.length > 0;
  }
  app.get("/api/bookings/:id/messages", auth, async (req, res) => {
    if (!await acceptedBooking(req)) return res.status(403).json({ error: "Chat is available only to members of an accepted booking" });
    const messages = await db.query(
      `SELECT m.id, m.message, m.created_at, u.name, m.sender_id = $2 AS mine
       FROM booking_messages m JOIN users u ON u.id = m.sender_id
       WHERE m.booking_id = $1 ORDER BY m.id DESC LIMIT 100`,
      [Number(req.params.id), req.session.user.id]);
    res.json(messages.rows.reverse());
  });
  app.post("/api/bookings/:id/messages", auth, async (req, res) => {
    if (!await acceptedBooking(req)) return res.status(403).json({ error: "Chat is available only to members of an accepted booking" });
    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
    if (!message || message.length > 500) return res.status(400).json({ error: "Enter a message of 1 to 500 characters" });
    const result = await db.query(
      `INSERT INTO booking_messages (booking_id, sender_id, message)
       SELECT b.id, $2, $3 FROM bookings b JOIN rides r ON r.id = b.ride_id
       WHERE b.id = $1 AND b.status = 'accepted' AND $2 IN (b.passenger_id, r.driver_id)`,
      [Number(req.params.id), req.session.user.id, message]);
    return result.rowCount ? res.json({ ok: true }) : res.status(403).json({ error: "Booking no longer accepted" });
  });
  app.post("/api/bookings/:id/:action", auth, async (req, res) => {
    const c = await db.connect();
    try {
      await c.query("BEGIN");
      const b = (await c.query(
        `SELECT b.*, r.driver_id FROM bookings b JOIN rides r ON r.id = b.ride_id WHERE b.id = $1 FOR UPDATE`,
        [Number(req.params.id)])).rows[0];
      const me = req.session.user.id, a = req.params.action;
      let ok = false;
      if (b && a === "accept" && b.driver_id === me && b.status === "waiting") {
        ok = (await c.query("UPDATE rides SET seats = seats - 1 WHERE id = $1 AND seats > 0 AND ride_time > (NOW() AT TIME ZONE 'Asia/Kolkata')", [b.ride_id])).rowCount > 0;
        if (ok) await c.query("UPDATE bookings SET status = 'accepted' WHERE id = $1", [b.id]);
      } else if (b && a === "cancel" && [b.driver_id, b.passenger_id].includes(me) && b.status !== "cancelled") {
        if (b.status === "accepted") await c.query("UPDATE rides SET seats = seats + 1 WHERE id = $1", [b.ride_id]);
        await c.query("UPDATE bookings SET status = 'cancelled' WHERE id = $1", [b.id]);
        ok = true;
      }
      await c.query(ok ? "COMMIT" : "ROLLBACK");
      ok ? res.json({ ok }) : res.status(400).json({ error: "Not allowed or ride is full" });
    } catch (e) {
      await c.query("ROLLBACK");
      throw e;
    } finally {
      c.release();
    }
  });
};
