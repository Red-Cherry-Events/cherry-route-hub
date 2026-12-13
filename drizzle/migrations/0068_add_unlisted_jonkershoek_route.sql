ALTER TABLE public.events ADD COLUMN is_unlisted boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.events.is_unlisted IS 'Private link-only event: excluded from discovery, feeds, bots, notifications and staff event lists.';

INSERT INTO public.events (
  name, slug, discipline, event_date, location, distance_km, status, lifecycle,
  description, hero_color, schedule, map_query, classes, batches, days,
  social_links, spectator_mode, event_type, is_public, is_review_event,
  dates_tbc, earns_cherry_miles, results_published, tracking_anywhere,
  website_url, is_unlisted
) VALUES (
  'Michelle & Zoe – Jonkershoek Nerinakloof Vert 15K',
  'jonkershoek-vert-mz-p9qt5gdi',
  'Trail Run',
  '2027-06-01T06:00:00+00:00',
  'Jonkershoek Nature Reserve, Stellenbosch',
  16,
  'upcoming',
  'published',
  '15.8 km trail run from the Jonkershoek gate with about 1,100 m of climbing: plantation tracks up to the Upper Contour, a steep out-and-back up Nerinakloof (about 500 m of climbing in 1 km – hike it), then the contour and forestry tracks home. Permits at the gate; summer gate hours 07:00–18:00. Stick together. Full run guide: https://michelle-zoe-jonkershoek.vercel.app',
  'from-[#7a2138] to-[#25151b]',
  '[]'::jsonb,
  'Jonkershoek Nature Reserve, Stellenbosch',
  '[]'::jsonb,
  '[]'::jsonb,
  '[{"id":"route-day","date":"2027-06-01","label":"Nerinakloof Vert 15K","summary":"A private route for Michelle and Zoe. Stay together and turn back at the summit.","routes":[{"id":"nerinakloof-vert-15k","tier":"Custom","name":"Nerinakloof Vert 15K","distanceKm":15.8,"elevationM":1100,"color":"#c23b5e","gpxUrl":"/__l5e/assets-v1/fc10ca36-94dc-4452-ba10-a0af5dd0a959/jonkershoek-nerinakloof-vert-15k.gpx","kmlUrls":["/__l5e/assets-v1/fc10ca36-94dc-4452-ba10-a0af5dd0a959/jonkershoek-nerinakloof-vert-15k.gpx"],"customMarkers":[{"id":"jonkershoek-gate","name":"Start/Finish – Jonkershoek gate","description":"Start and finish here. Permits at the gate; summer gate hours 07:00–18:00.","lat":-33.96547,"lng":18.92496,"color":"#c23b5e","icon":"start"},{"id":"upper-contour-junction","name":"Upper Contour junction","description":"Turn up Nerinakloof. You return here after the summit.","lat":-33.964219,"lng":18.957783,"color":"#c23b5e","icon":"pin"},{"id":"nerinakloof-turnaround","name":"Turnaround – top of Nerinakloof, 1,124 m","description":"Top of Nerinakloof. Turn around and descend the same way.","lat":-33.961664,"lng":18.966005,"color":"#c23b5e","icon":"finish"}]}]}]'::jsonb,
  '{}'::jsonb,
  false,
  'private',
  false,
  false,
  true,
  false,
  false,
  false,
  'https://michelle-zoe-jonkershoek.vercel.app',
  true
);