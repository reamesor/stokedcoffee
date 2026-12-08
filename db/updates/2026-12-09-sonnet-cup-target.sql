-- Sonnet Music pop-up: expected 50 to 80 guests, so the cup target is 50 to 80. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.goalMin',50,'$.goalMax',80), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='events' AND id=(SELECT id FROM docs WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE 'sonnet music%' ORDER BY updated DESC LIMIT 1) AND (json_extract(data,'$.goalMin') IS NULL OR json_extract(data,'$.goalMin')<>50 OR json_extract(data,'$.goalMax')<>80);
