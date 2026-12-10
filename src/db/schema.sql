-- App-owned schema in public namespace (never modifies managed neon_auth schema)

CREATE TABLE IF NOT EXISTS public.saved_flights (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  flight_number TEXT NOT NULL,
  airline_name TEXT NOT NULL,
  origin_code TEXT NOT NULL,
  origin_name TEXT NOT NULL,
  origin_lat DOUBLE PRECISION NOT NULL,
  origin_lng DOUBLE PRECISION NOT NULL,
  destination_code TEXT NOT NULL,
  destination_name TEXT NOT NULL,
  destination_lat DOUBLE PRECISION NOT NULL,
  destination_lng DOUBLE PRECISION NOT NULL,
  duration_minutes INTEGER NOT NULL,
  distance_km INTEGER NOT NULL,
  seat_side TEXT NOT NULL DEFAULT 'left',
  departure_iso TEXT,
  ai_brief TEXT,
  instance_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.saved_flights ADD COLUMN IF NOT EXISTS instance_id TEXT;

CREATE INDEX IF NOT EXISTS idx_saved_flights_user_updated
  ON public.saved_flights (user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.landmark_notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  flight_id TEXT NOT NULL REFERENCES public.saved_flights(id) ON DELETE CASCADE,
  landmark_id TEXT NOT NULL,
  landmark_name TEXT NOT NULL,
  ai_note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_landmark_notes_unique
  ON public.landmark_notes (user_id, flight_id, landmark_id);
