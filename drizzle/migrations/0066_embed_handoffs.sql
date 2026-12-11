CREATE TABLE public.embed_handoffs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash text NOT NULL UNIQUE,
  user_id uuid NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '10 minutes'),
  completed_at timestamptz NULL,
  claimed_at timestamptz NULL
);
ALTER TABLE public.embed_handoffs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.embed_handoffs FROM anon, authenticated;
CREATE INDEX embed_handoffs_created_at_idx ON public.embed_handoffs (created_at);