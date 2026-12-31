const db = require("./db");

db.query(`
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY, name TEXT NOT NULL,
    phone TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL);
  ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT;
  ALTER TABLE users ALTER COLUMN phone DROP NOT NULL;
  ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
  CREATE UNIQUE INDEX IF NOT EXISTS users_email_key ON users(email);
  CREATE TABLE IF NOT EXISTS rides (
    id SERIAL PRIMARY KEY, driver_id INTEGER REFERENCES users(id),
    vehicle_type TEXT NOT NULL, from_place TEXT NOT NULL, to_place TEXT NOT NULL,
    ride_time TIMESTAMP NOT NULL, seats INTEGER NOT NULL CHECK (seats >= 0),
    price INTEGER NOT NULL CHECK (price > 0), original_price INTEGER NOT NULL);
  ALTER TABLE rides ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'general';
  CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY, ride_id INTEGER REFERENCES rides(id),
    passenger_id INTEGER REFERENCES users(id), agreed_price INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'waiting');
  CREATE TABLE IF NOT EXISTS booking_messages (
    id SERIAL PRIMARY KEY, booking_id INTEGER NOT NULL REFERENCES bookings(id),
    sender_id INTEGER NOT NULL REFERENCES users(id), message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
  ALTER TABLE booking_messages ENABLE ROW LEVEL SECURITY;
  CREATE TABLE IF NOT EXISTS profiles (user_id INTEGER PRIMARY KEY REFERENCES users(id), about TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS vehicles (
    user_id INTEGER REFERENCES users(id), type TEXT NOT NULL, model TEXT NOT NULL,
    color TEXT NOT NULL, reg_number TEXT NOT NULL, PRIMARY KEY (user_id, type));
  CREATE TABLE IF NOT EXISTS documents (
    user_id INTEGER REFERENCES users(id), kind TEXT NOT NULL, image TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', uploaded_at TIMESTAMP NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, kind));
  CREATE TABLE IF NOT EXISTS user_details (
    user_id INTEGER PRIMARY KEY REFERENCES users(id), age INTEGER NOT NULL, gender TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS ride_rules (
    user_id INTEGER PRIMARY KEY REFERENCES users(id), rules TEXT NOT NULL DEFAULT '[]', note TEXT NOT NULL DEFAULT '');
  CREATE TABLE IF NOT EXISTS verifications (
    user_id INTEGER REFERENCES users(id), role TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
    reason TEXT NOT NULL DEFAULT '', legal_name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
    licence_expiry DATE, updated_at TIMESTAMP NOT NULL DEFAULT NOW(), PRIMARY KEY (user_id, role));
  ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
  ALTER TABLE user_details ENABLE ROW LEVEL SECURITY;
  ALTER TABLE ride_rules ENABLE ROW LEVEL SECURITY;
  ALTER TABLE verifications ENABLE ROW LEVEL SECURITY;
  -- stops Supabase's public API from reading these tables; your server still can
  ALTER TABLE users ENABLE ROW LEVEL SECURITY;
  ALTER TABLE rides ENABLE ROW LEVEL SECURITY;
  ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
  ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
  ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
`).then(() => console.log("Tables created successfully"))
  .catch((e) => { console.error("Database setup failed:", e.code, e.message); process.exitCode = 1; })
  .finally(() => db.end());
