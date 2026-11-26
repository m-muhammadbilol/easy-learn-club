-- Persistent application state for serverless deployments.
-- The app uses the Supabase service-role key only from server-side API routes.
CREATE TABLE IF NOT EXISTS public.app_state (
  id TEXT PRIMARY KEY CHECK (id = 'main'),
  state JSONB NOT NULL,
  revision BIGINT NOT NULL DEFAULT 0 CHECK (revision >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.app_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.app_state FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.app_state TO service_role;
