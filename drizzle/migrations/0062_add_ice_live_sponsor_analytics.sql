CREATE OR REPLACE FUNCTION public.ice_live_sponsor_summary(_since TIMESTAMPTZ)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF NOT private.is_admin() THEN
    RAISE EXCEPTION 'Not authorised';
  END IF;

  RETURN (
    WITH scoped AS (
      SELECT
        session_id,
        props->>'action' AS action,
        props->>'sponsor_name' AS sponsor_name,
        COALESCE(NULLIF(props->>'engaged_seconds', '')::NUMERIC, 0) AS engaged_seconds
      FROM public.analytics_events
      WHERE created_at >= _since
        AND event_name = 'action'
        AND props->>'event_id' = 'f046ce38-e687-4038-959d-271ba20825f0'
        AND props->>'action' IN (
          'live_stream_viewed',
          'live_stream_started',
          'live_stream_engagement',
          'sponsor_logo_impression',
          'sponsor_logo_clicked'
        )
    ),
    stream AS (
      SELECT
        COUNT(*) FILTER (WHERE action = 'live_stream_viewed')::INTEGER AS views,
        COUNT(DISTINCT session_id) FILTER (WHERE action = 'live_stream_viewed')::INTEGER AS viewers,
        COUNT(*) FILTER (WHERE action = 'live_stream_started')::INTEGER AS starts,
        COUNT(DISTINCT session_id) FILTER (WHERE action = 'live_stream_started')::INTEGER AS starters,
        COALESCE(SUM(engaged_seconds) FILTER (WHERE action = 'live_stream_engagement'), 0)::INTEGER AS watch_seconds
      FROM scoped
    ),
    sponsor_totals AS (
      SELECT
        sponsor_name,
        COUNT(*) FILTER (WHERE action = 'sponsor_logo_impression')::INTEGER AS impressions,
        COUNT(DISTINCT session_id) FILTER (WHERE action = 'sponsor_logo_impression')::INTEGER AS unique_viewers,
        COUNT(*) FILTER (WHERE action = 'sponsor_logo_clicked')::INTEGER AS clicks
      FROM scoped
      WHERE sponsor_name IS NOT NULL AND sponsor_name <> ''
      GROUP BY sponsor_name
    )
    SELECT jsonb_build_object(
      'stream', (SELECT row_to_json(stream) FROM stream),
      'sponsors', COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'sponsor_name', sponsor_name,
            'impressions', impressions,
            'unique_viewers', unique_viewers,
            'clicks', clicks,
            'click_through_pct', CASE WHEN impressions > 0 THEN ROUND((clicks::NUMERIC * 100 / impressions), 1) ELSE 0 END
          ) ORDER BY clicks DESC, impressions DESC, sponsor_name
        )
        FROM sponsor_totals
      ), '[]'::JSONB)
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ice_live_sponsor_summary(TIMESTAMPTZ) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ice_live_sponsor_summary(TIMESTAMPTZ) TO authenticated, service_role;