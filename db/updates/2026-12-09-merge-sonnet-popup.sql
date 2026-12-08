-- Keep one Sonnet pop-up: the one Sor created ("Sonnet Music Pop up", Dec 9, Quezon City).
-- Moves anything linked to the starter pop-up (music1) onto it, makes it current and on the website, then removes music1.
-- Safe to run twice: does nothing once music1 is gone or if the new pop-up is missing.
CREATE TEMP TABLE IF NOT EXISTS tgt AS
  SELECT id FROM docs WHERE col='events' AND deleted=0 AND id<>'music1'
    AND lower(json_extract(data,'$.name')) LIKE 'sonnet music%' ORDER BY updated DESC LIMIT 1;

UPDATE docs SET data=json_set(data,'$.event',(SELECT id FROM tgt)), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col IN ('orders','expenses','notes') AND deleted=0 AND json_extract(data,'$.event')='music1' AND EXISTS (SELECT 1 FROM tgt);

UPDATE docs SET data=json_set(data,'$.currentEvent',(SELECT id FROM tgt),'$.publicEvent',(SELECT id FROM tgt)), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='settings' AND id='main' AND EXISTS (SELECT 1 FROM tgt)
    AND (json_extract(data,'$.currentEvent')<>(SELECT id FROM tgt) OR json_extract(data,'$.publicEvent')<>(SELECT id FROM tgt) OR json_extract(data,'$.currentEvent') IS NULL);

UPDATE docs SET deleted=1, updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='events' AND id='music1' AND deleted=0 AND EXISTS (SELECT 1 FROM tgt);
