-- The KISLAP 2026 equipment list was saved on a duplicate pop-up. Move it onto CSA Kislap (keeping its staff names) and remove the duplicate. Safe to run twice.
UPDATE docs SET
  data=json_set(data,
    '$.equip',json((SELECT json_extract(k.data,'$.equip') FROM docs k WHERE k.col='events' AND k.id='kislap2026' AND k.deleted=0)),
    '$.eqInfo',json_set(json((SELECT json_extract(k.data,'$.eqInfo') FROM docs k WHERE k.col='events' AND k.id='kislap2026' AND k.deleted=0)),'$.staff',COALESCE(NULLIF(json_extract(data,'$.eqInfo.staff'),''),''))),
  updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='events' AND deleted=0 AND id<>'kislap2026' AND lower(json_extract(data,'$.name')) LIKE '%kislap%'
    AND EXISTS (SELECT 1 FROM docs k WHERE k.col='events' AND k.id='kislap2026' AND k.deleted=0);
UPDATE docs SET deleted=1, updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='events' AND id='kislap2026' AND deleted=0
    AND EXISTS (SELECT 1 FROM docs o WHERE o.col='events' AND o.deleted=0 AND o.id<>'kislap2026' AND lower(json_extract(o.data,'$.name')) LIKE '%kislap%');
UPDATE docs SET data=json_set(data,'$.currentEvent',(SELECT id FROM docs WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE '%kislap%' ORDER BY updated DESC LIMIT 1)), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='settings' AND id='main' AND deleted=0 AND json_extract(data,'$.currentEvent')='kislap2026';
UPDATE docs SET data=json_set(data,'$.publicEvent',(SELECT id FROM docs WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE '%kislap%' ORDER BY updated DESC LIMIT 1)), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='settings' AND id='main' AND deleted=0 AND json_extract(data,'$.publicEvent')='kislap2026';
