-- Sonnet Music pop-up is on December 12, 2026. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.date','2026-12-12'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='events' AND id=(SELECT id FROM docs WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE 'sonnet music%' ORDER BY updated DESC LIMIT 1) AND IFNULL(json_extract(data,'$.date'),'')<>'2026-12-12';
