-- Two Kislap pop-ups were made. Keep one: the "CSA KISLAP" record (it is current, on the website, and has the equipment list),
-- and copy in the details from "KISLAP 2026" (name, place, P1,000 agreement, notes). Then remove the duplicate. Safe to run twice.
UPDATE docs SET data=(
  SELECT json_set(k.data,
    '$.id', docs.id,
    '$.equip', CASE WHEN json_type(docs.data,'$.equip') IS NOT NULL THEN json(json_extract(docs.data,'$.equip')) ELSE json(COALESCE(json_extract(k.data,'$.equip'),'[]')) END,
    '$.eqInfo', CASE WHEN json_type(docs.data,'$.eqInfo') IS NOT NULL THEN json(json_extract(docs.data,'$.eqInfo')) ELSE json(COALESCE(json_extract(k.data,'$.eqInfo'),'{}')) END,
    '$.check', CASE WHEN json_type(docs.data,'$.check') IS NOT NULL THEN json(json_extract(docs.data,'$.check')) ELSE json(COALESCE(json_extract(k.data,'$.check'),'{}')) END)
  FROM docs k WHERE k.col='events' AND k.deleted=0 AND lower(json_extract(k.data,'$.name'))='kislap 2026' LIMIT 1),
  updated=CAST(strftime('%s','now') AS INTEGER)*1000
WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name'))='csa kislap'
  AND EXISTS (SELECT 1 FROM docs k WHERE k.col='events' AND k.deleted=0 AND lower(json_extract(k.data,'$.name'))='kislap 2026');
-- Move anything tied to the duplicate (orders, expenses) onto the kept one.
UPDATE docs SET data=json_set(data,'$.event',(SELECT id FROM docs WHERE col='events' AND deleted=0 AND id IN (SELECT json_extract(data,'$.currentEvent') FROM docs WHERE col='settings' AND id='main'))), updated=CAST(strftime('%s','now') AS INTEGER)*1000
WHERE col IN ('orders','expenses') AND deleted=0 AND json_extract(data,'$.event') IN (SELECT id FROM docs e WHERE e.col='events' AND e.deleted=0 AND lower(json_extract(e.data,'$.name'))='kislap 2026')
  AND (SELECT json_extract(data,'$.currentEvent') FROM docs WHERE col='settings' AND id='main') IS NOT NULL;
-- Remove the duplicate, only if the kept one now has the copied name.
UPDATE docs SET deleted=1, updated=CAST(strftime('%s','now') AS INTEGER)*1000
WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name'))='kislap 2026'
  AND id NOT IN (SELECT json_extract(data,'$.currentEvent') FROM docs WHERE col='settings' AND id='main')
  AND (SELECT COUNT(*) FROM docs WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name'))='kislap 2026')>=2;
