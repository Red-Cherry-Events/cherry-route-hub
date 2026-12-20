CREATE OR REPLACE FUNCTION public.analytics_summary(_since timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE result jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT private.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not authorised';
  END IF;

  WITH staff_sessions AS MATERIALIZED (
    SELECT DISTINCT e.session_id FROM public.analytics_events e
    JOIN public.user_roles ur ON ur.user_id = e.user_id AND ur.role = 'admin'
    WHERE e.created_at >= _since
  ),
  rows AS MATERIALIZED (
    SELECT e.session_id, e.user_id, e.event_name, coalesce(e.route_label, e.path) AS label,
           e.duration_ms, e.device, e.created_at
    FROM public.analytics_events e
    WHERE e.created_at >= _since AND e.event_name IN ('pageview','page_exit')
      AND NOT EXISTS (SELECT 1 FROM staff_sessions s WHERE s.session_id = e.session_id)
  ),
  views AS MATERIALIZED (SELECT * FROM rows WHERE event_name = 'pageview'),
  exits AS MATERIALIZED (SELECT label, duration_ms FROM rows WHERE event_name = 'page_exit' AND coalesce(duration_ms,0) > 0),
  sess AS MATERIALIZED (
    SELECT session_id, count(DISTINCT label) AS screens, max(created_at) AS last,
           bool_or(user_id IS NOT NULL) AS signed_in, max(device) AS device_any
    FROM views GROUP BY session_id
  ),
  per_page AS (
    SELECT p.path, p.views, p.sessions, coalesce(a.avg, 0) AS avg
    FROM (SELECT label AS path, count(*) AS views, count(DISTINCT session_id) AS sessions FROM views GROUP BY 1) p
    LEFT JOIN (SELECT label AS path, avg(duration_ms) AS avg FROM exits GROUP BY 1) a ON a.path = p.path
    ORDER BY p.views DESC LIMIT 50
  ),
  daily AS (
    SELECT (created_at AT TIME ZONE 'UTC')::date AS day, count(*) AS views, count(DISTINCT session_id) AS sessions
    FROM views GROUP BY 1
  ),
  trend AS (
    SELECT to_char(d::date,'YYYY-MM-DD') AS date, coalesce(x.views, 0) AS views, coalesce(x.sessions, 0) AS sessions
    FROM generate_series((_since AT TIME ZONE 'UTC')::date + 1, (now() AT TIME ZONE 'UTC')::date, interval '1 day') d
    LEFT JOIN daily x ON x.day = d::date
  ),
  devices AS (
    SELECT coalesce(device,'unknown') AS device, count(DISTINCT session_id) AS count FROM views GROUP BY 1 ORDER BY 2 DESC
  ),
  recent AS (SELECT session_id, last, signed_in FROM sess ORDER BY last DESC LIMIT 25),
  journeys AS (
    SELECT r.session_id AS id, r.last, r.signed_in AS "user",
      (SELECT coalesce(jsonb_agg(y.label ORDER BY y.ts), '[]'::jsonb) FROM (
        SELECT x.label, x.ts FROM (
          SELECT v.label, v.created_at AS ts, lag(v.label) OVER (ORDER BY v.created_at) AS prev
          FROM views v WHERE v.session_id = r.session_id
        ) x WHERE x.prev IS DISTINCT FROM x.label
      ) y) AS steps
    FROM recent r
  )
  SELECT jsonb_build_object(
    'visitors', (SELECT count(*) FROM sess),
    'signed_in', (SELECT count(DISTINCT user_id) FROM views WHERE user_id IS NOT NULL),
    'page_views', (SELECT count(*) FROM views),
    'unique_screens', (SELECT count(DISTINCT label) FROM views),
    'avg_time_ms', (SELECT coalesce(avg(duration_ms),0) FROM exits),
    'bounce_pct', (SELECT CASE WHEN count(*)=0 THEN 0 ELSE round(100.0*count(*) FILTER (WHERE screens=1)/count(*)) END FROM sess),
    'per_page', (SELECT coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) FROM per_page p),
    'trend', (SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.date), '[]'::jsonb) FROM trend t),
    'devices', (SELECT coalesce(jsonb_agg(to_jsonb(d)), '[]'::jsonb) FROM devices d),
    'journeys', (SELECT coalesce(jsonb_agg(to_jsonb(j) ORDER BY j.last DESC), '[]'::jsonb) FROM journeys j)
  ) INTO result;
  RETURN result;
END;
$function$;

CREATE OR REPLACE FUNCTION public.inside_events_summary(_since timestamp with time zone, _event_id text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE result jsonb;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role'
     AND (auth.uid() IS NULL OR NOT private.has_role(auth.uid(), 'admin'::app_role)) THEN
    RAISE EXCEPTION 'Not authorised';
  END IF;

  WITH ev AS MATERIALIZED (
    SELECT id, session_id, user_id, event_name, duration_ms, created_at, path, props,
           props->>'event_id' AS eid, props->>'tab' AS tab, props->>'section' AS section,
           COALESCE(user_id::text, session_id) AS actor
    FROM analytics_events
    WHERE created_at >= _since
      AND event_name IN ('tab_view','tab_exit','section_view','section_exit','action','pageview')
      AND (_event_id IS NULL OR props->>'event_id' = _event_id OR (event_name = 'pageview' AND path = '/profile'))
      AND (event_name <> 'pageview' OR path = '/profile')
  ),
  events_list AS (
    SELECT props->>'event_id' AS event_id, max(props->>'event_name') AS event_name, count(*) AS views
    FROM analytics_events
    WHERE created_at >= _since AND event_name = 'tab_view' AND props->>'event_id' IS NOT NULL
    GROUP BY props->>'event_id' ORDER BY views DESC LIMIT 50
  ),
  tab_exits AS (
    SELECT tab, avg(duration_ms) AS avg_ms FROM ev
    WHERE event_name='tab_exit' AND duration_ms < 3600000 GROUP BY tab
  ),
  tabs AS (
    SELECT v.tab, count(*) AS views, count(DISTINCT v.actor) AS riders, COALESCE(max(te.avg_ms), 0)::bigint AS avg_ms
    FROM ev v LEFT JOIN tab_exits te ON te.tab = v.tab
    WHERE v.event_name='tab_view' AND v.tab IS NOT NULL GROUP BY v.tab ORDER BY views DESC
  ),
  section_exits AS (
    SELECT section, avg(duration_ms) AS avg_ms FROM ev
    WHERE event_name='section_exit' AND duration_ms < 3600000 GROUP BY section
  ),
  sections AS (
    SELECT s.section, COALESCE(s.tab,'info') AS tab, count(*) AS views, count(DISTINCT s.actor) AS riders,
           COALESCE(max(se.avg_ms), 0)::bigint AS avg_ms
    FROM ev s LEFT JOIN section_exits se ON se.section = s.section
    WHERE s.event_name='section_view' GROUP BY s.section, COALESCE(s.tab,'info') ORDER BY views DESC LIMIT 40
  ),
  actions AS (
    SELECT props->>'action' AS action, COALESCE(tab,'—') AS tab, count(*) AS count, count(DISTINCT actor) AS riders
    FROM ev WHERE event_name='action' AND props->>'action' NOT IN ('locked_section_seen')
    GROUP BY props->>'action', COALESCE(tab,'—') ORDER BY count DESC LIMIT 40
  ),
  walls AS (
    SELECT props->>'wall' AS wall, COALESCE(tab,'—') AS tab,
           count(*) FILTER (WHERE props->>'action'='locked_section_seen') AS seen,
           count(*) FILTER (WHERE props->>'action'='sign_in_prompt_clicked') AS clicked,
           count(DISTINCT actor) AS visitors
    FROM ev WHERE event_name='action' AND props->>'action' IN ('locked_section_seen','sign_in_prompt_clicked')
    GROUP BY props->>'wall', COALESCE(tab,'—') ORDER BY seen DESC LIMIT 30
  ),
  stream AS (
    SELECT actor, user_id, created_at, false AS is_action,
           CASE WHEN event_name='pageview' THEN 'profile' ELSE eid || '|' || tab END AS k,
           CASE WHEN event_name='pageview' THEN 'Profile' ELSE COALESCE(props->>'event_name','Event') END AS label,
           CASE WHEN event_name='pageview' THEN 'profile' ELSE tab END AS tab
    FROM ev WHERE (event_name='tab_view' AND eid IS NOT NULL) OR (event_name='pageview' AND path='/profile')
    UNION ALL
    SELECT actor, user_id, created_at, true, NULL, NULL, NULL
    FROM ev WHERE event_name='action' AND props->>'action' NOT IN ('locked_section_seen')
  ),
  marked AS (
    SELECT s.*,
           min(created_at) FILTER (WHERE is_action) OVER (
             PARTITION BY actor ORDER BY created_at RANGE BETWEEN CURRENT ROW AND UNBOUNDED FOLLOWING
           ) AS next_action
    FROM stream s
  ),
  opens_windowed AS (
    SELECT m.*,
           count(*) OVER (
             PARTITION BY actor, k ORDER BY created_at RANGE BETWEEN CURRENT ROW AND interval '10 minutes' FOLLOWING
           ) AS n
    FROM marked m
    WHERE NOT is_action
  ),
  flagged AS (
    SELECT actor, k, bool_or(user_id IS NOT NULL) AS signed_in, max(label) AS label, max(tab) AS tab,
           max(n) AS opens, max(created_at) AS last_at
    FROM opens_windowed
    WHERE n >= 3 AND (next_action IS NULL OR next_action > created_at + interval '10 minutes')
    GROUP BY actor, k ORDER BY last_at DESC LIMIT 40
  )
  SELECT jsonb_build_object(
    'events', COALESCE((SELECT jsonb_agg(to_jsonb(e)) FROM events_list e), '[]'::jsonb),
    'tabs', COALESCE((SELECT jsonb_agg(to_jsonb(t)) FROM tabs t), '[]'::jsonb),
    'sections', COALESCE((SELECT jsonb_agg(to_jsonb(s)) FROM sections s), '[]'::jsonb),
    'actions', COALESCE((SELECT jsonb_agg(to_jsonb(a)) FROM actions a), '[]'::jsonb),
    'walls', COALESCE((SELECT jsonb_agg(to_jsonb(w)) FROM walls w), '[]'::jsonb),
    'confusion', COALESCE((SELECT jsonb_agg(jsonb_build_object('label', f.label, 'tab', f.tab, 'opens', f.opens, 'signed_in', f.signed_in, 'last_at', f.last_at)) FROM flagged f), '[]'::jsonb)
  ) INTO result;
  RETURN result;
END;
$function$;
