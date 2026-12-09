-- Staff for Sonnet: 2 employees at ₱800 each. Adds it if it was never saved. Safe to run twice.
INSERT OR IGNORE INTO docs (col,id,data,updated,deleted) VALUES ('expenses','nof-sonnet-staff',json_set('{"id":"nof-sonnet-staff","date":"2026-12-09","cat":"Staff","desc":"2 employees at ₱800 each","amount":1600,"event":"","ts":0}','$.event',IFNULL((SELECT id FROM docs WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE 'sonnet music%' ORDER BY updated DESC LIMIT 1),''),'$.ts',CAST(strftime('%s','now') AS INTEGER)*1000),CAST(strftime('%s','now') AS INTEGER)*1000,0)
  ;
-- If the older staff entry exists and is live, remove the new duplicate.
UPDATE docs SET deleted=1, updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='expenses' AND id='nof-sonnet-staff' AND deleted=0
  AND EXISTS (SELECT 1 FROM docs WHERE col='expenses' AND id='staff-current' AND deleted=0);
