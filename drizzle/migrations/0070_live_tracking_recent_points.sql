CREATE OR REPLACE FUNCTION public.live_tracking_recent_points(_event_id uuid, _since timestamp with time zone, _window_seconds integer)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  WITH pts AS (
    SELECT user_id, entrant_id, lat, lng, accuracy_m, battery_pct, recorded_at,
           max(recorded_at) OVER (PARTITION BY user_id) AS newest,
           row_number() OVER (PARTITION BY user_id ORDER BY recorded_at ASC) AS first_rank
    FROM public.tracking_points
    WHERE event_id = _event_id AND recorded_at >= _since
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
           'user_id', user_id, 'entrant_id', entrant_id, 'lat', lat, 'lng', lng,
           'accuracy_m', accuracy_m, 'battery_pct', battery_pct, 'recorded_at', recorded_at
         ) ORDER BY recorded_at DESC), '[]'::jsonb)
  FROM pts
  WHERE first_rank = 1 OR recorded_at >= newest - make_interval(secs => _window_seconds);
$function$;

REVOKE ALL ON FUNCTION public.live_tracking_recent_points(uuid, timestamp with time zone, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.live_tracking_recent_points(uuid, timestamp with time zone, integer) TO service_role;