-- Keep one Sonnet pop-up: the one Sor created ("Sonnet Music Pop up", Dec 9, Quezon City).
-- Moves anything linked to the starter pop-up (music1) onto it, makes it current and on the website, then removes music1.
-- Safe to run twice: does nothing once music1 is gone or if the new pop-up is missing.
UPDATE docs SET data=json_set(data,'$.event',(SELECT id FROM docs WHERE col='events' AND deleted=0 AND id<>'music1' AND lower(json_extract(data,'$.name')) LIKE 'sonnet music%' ORDER BY updated DESC LIMIT 1)), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col IN ('orders','expenses','notes') AND deleted=0 AND json_extract(data,'$.event')='music1' AND (SELECT id FROM docs WHERE col='events' AND deleted=0 AND id<>'music1' AND lower(json_extract(data,'$.name')) LIKE 'sonnet music%' ORDER BY updated DESC LIMIT 1) IS NOT NULL;

UPDATE docs SET data=json_set(data,'$.currentEvent',(SELECT id FROM docs WHERE col='events' AND deleted=0 AND id<>'music1' AND lower(json_extract(data,'$.name')) LIKE 'sonnet music%' ORDER BY updated DESC LIMIT 1),'$.publicEvent',(SELECT id FROM docs WHERE col='events' AND deleted=0 AND id<>'music1' AND lower(json_extract(data,'$.name')) LIKE 'sonnet music%' ORDER BY updated DESC LIMIT 1)), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='settings' AND id='main' AND (SELECT id FROM docs WHERE col='events' AND deleted=0 AND id<>'music1' AND lower(json_extract(data,'$.name')) LIKE 'sonnet music%' ORDER BY updated DESC LIMIT 1) IS NOT NULL
    AND (IFNULL(json_extract(data,'$.currentEvent'),'')<>(SELECT id FROM docs WHERE col='events' AND deleted=0 AND id<>'music1' AND lower(json_extract(data,'$.name')) LIKE 'sonnet music%' ORDER BY updated DESC LIMIT 1) OR IFNULL(json_extract(data,'$.publicEvent'),'')<>(SELECT id FROM docs WHERE col='events' AND deleted=0 AND id<>'music1' AND lower(json_extract(data,'$.name')) LIKE 'sonnet music%' ORDER BY updated DESC LIMIT 1));

UPDATE docs SET deleted=1, updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='events' AND id='music1' AND deleted=0 AND (SELECT id FROM docs WHERE col='events' AND deleted=0 AND id<>'music1' AND lower(json_extract(data,'$.name')) LIKE 'sonnet music%' ORDER BY updated DESC LIMIT 1) IS NOT NULL;
