-- Dec 14: Sor's final Sonnet count. Drawer P4,379 (14x100, 2x1000, 1x500, 48x5, 9x10, 5x20, 49x1). GCash P1,970. BPI P560 (P190 sales + P370 from Sonnet). Safe to run twice.
UPDATE docs SET data=json_set(data,'$.recv',json('{"GCash":1970,"BPI":560}'),'$.counted',4379,'$.countNote','100x14, 1000x2, 500x1, 5x48, 10x9, 20x5, 1x49 = 4,379'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE 'sonnet music%' AND (json_extract(data,'$.recv.BPI') IS NOT 560 OR json_extract(data,'$.recv.GCash') IS NOT 1970);
UPDATE docs SET data=json_set(data,'$.notes',replace(json_extract(data,'$.notes'),' Return P2,000 to Maer and P300 to Joyce.','')), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE 'sonnet music%' AND json_extract(data,'$.notes') LIKE '%Return P2,000 to Maer and P300 to Joyce.%';
