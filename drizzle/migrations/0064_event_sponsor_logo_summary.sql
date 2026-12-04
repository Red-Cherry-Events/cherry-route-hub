CREATE OR REPLACE FUNCTION public.event_sponsor_logo_summary(_since timestamptz, _event_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path TO 'public' AS $$
BEGIN
  IF NOT private.is_admin() THEN RAISE EXCEPTION 'Not authorised'; END IF;
  RETURN COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'sponsor_name', sponsor_name, 'placement', placement,
      'impressions', impressions, 'unique_viewers', unique_viewers, 'clicks', clicks,
      'click_through_pct', CASE WHEN impressions > 0 THEN ROUND(clicks::numeric*100/impressions,1) ELSE 0 END
    ) ORDER BY clicks DESC, impressions DESC, sponsor_name)
    FROM (
      SELECT props->>'sponsor_name' AS sponsor_name,
             COALESCE(NULLIF(props->>'placement',''),'unknown') AS placement,
             COUNT(*) FILTER (WHERE props->>'action'='sponsor_logo_impression')::int AS impressions,
             COUNT(DISTINCT session_id) FILTER (WHERE props->>'action'='sponsor_logo_impression')::int AS unique_viewers,
             COUNT(*) FILTER (WHERE props->>'action'='sponsor_logo_clicked')::int AS clicks
      FROM public.analytics_events
      WHERE created_at >= _since AND event_name='action'
        AND props->>'event_id' = _event_id::text
        AND props->>'action' IN ('sponsor_logo_impression','sponsor_logo_clicked')
        AND COALESCE(props->>'sponsor_name','') <> ''
      GROUP BY 1,2
    ) t
  ), '[]'::jsonb);
END; $$;
REVOKE EXECUTE ON FUNCTION public.event_sponsor_logo_summary(timestamptz, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.event_sponsor_logo_summary(timestamptz, uuid) TO authenticated, service_role;