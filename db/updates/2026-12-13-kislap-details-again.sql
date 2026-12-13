-- The Kislap pop-up was saved again from an older screen and lost the KISLAP 2026 details.
-- Copy name, place, agreement and notes back from the merged KISLAP 2026 record, keeping the equipment list, details and checklist. Safe to run twice.
UPDATE docs SET data=json_set(data,
    '$.name', (SELECT json_extract(k.data,'$.name') FROM docs k WHERE k.col='events' AND lower(json_extract(k.data,'$.name'))='kislap 2026' AND k.id<>docs.id ORDER BY k.updated DESC LIMIT 1),
    '$.loc', (SELECT json_extract(k.data,'$.loc') FROM docs k WHERE k.col='events' AND lower(json_extract(k.data,'$.name'))='kislap 2026' AND k.id<>docs.id ORDER BY k.updated DESC LIMIT 1),
    '$.terms', (SELECT json(COALESCE(json_extract(k.data,'$.terms'),'[]')) FROM docs k WHERE k.col='events' AND lower(json_extract(k.data,'$.name'))='kislap 2026' AND k.id<>docs.id ORDER BY k.updated DESC LIMIT 1),
    '$.agreement', (SELECT json_extract(k.data,'$.agreement') FROM docs k WHERE k.col='events' AND lower(json_extract(k.data,'$.name'))='kislap 2026' AND k.id<>docs.id ORDER BY k.updated DESC LIMIT 1),
    '$.notes', COALESCE((SELECT json_extract(k.data,'$.notes') FROM docs k WHERE k.col='events' AND lower(json_extract(k.data,'$.name'))='kislap 2026' AND k.id<>docs.id ORDER BY k.updated DESC LIMIT 1), json_extract(data,'$.notes'))),
  updated=CAST(strftime('%s','now') AS INTEGER)*1000
WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name'))='csa kislap'
  AND EXISTS (SELECT 1 FROM docs k WHERE k.col='events' AND lower(json_extract(k.data,'$.name'))='kislap 2026' AND k.id<>docs.id);
