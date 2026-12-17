-- Kislap is today, opening 3:00 PM. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.start','15:00'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name'))='kislap 2026' AND json_extract(data,'$.start') IS NOT '15:00';
