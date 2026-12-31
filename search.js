// Ride search: partial place names and an optional date range
module.exports = (app, db) => {
  const like = (s) => "%" + String(s || "").trim().replace(/[\\%_]/g, "\\$&") + "%";
  const day = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || "")) ? s : null;

  app.get("/api/rides", async (req, res) => {
    try {
      const q = req.query;
      const type = q.type === "bike" ? "bike" : "car";
      const category = String(q.category || "");
      if (category && !["general", "women-only", "tourist-trips", "temple-trips", "airport-stations"].includes(category))
        return res.status(400).json({ error: "Unknown ride category" });
      const r = await db.query(
        `SELECT r.id, r.price, r.seats, r.from_place, r.to_place, r.category, u.name,
                to_char(r.ride_time, 'DD Mon, HH12:MI AM') AS time
         FROM rides r JOIN users u ON u.id = r.driver_id
         WHERE r.vehicle_type = $1 AND r.from_place ILIKE $2 AND r.to_place ILIKE $3
           AND r.seats > 0 AND r.ride_time > (NOW() AT TIME ZONE 'Asia/Kolkata') AND r.driver_id <> $4
           AND ($5::date IS NULL OR r.ride_time::date >= $5::date)
           AND ($6::date IS NULL OR r.ride_time::date <= $6::date)
           AND ($7 = '' OR r.category = $7)
           AND (r.category <> 'women-only' OR (
             EXISTS (SELECT 1 FROM user_details WHERE user_id = $4 AND gender = 'Female')
             AND EXISTS (SELECT 1 FROM user_details WHERE user_id = r.driver_id AND gender = 'Female')
           ))
         ORDER BY r.ride_time LIMIT 50`,
        [type, like(q.from), like(q.to), req.session.user?.id || 0, day(q.date), day(q.dateTo), category]);
      res.json(r.rows);
    } catch (e) {
      res.status(500).json({ error: "Search failed. Please try again." });
    }
  });
};