-- Close out Kislap 2026 with Sor's final counts (Dec 18). Safe to run twice.
UPDATE docs SET data=json_set(data,'$.status','done','$.counted',7089.5,'$.countNote','1000x2, 500x2, 100x37, 50x1, 20x3, 10x2, 5x42, 1x49, 0.25x2','$.recv',json('{"GCash":3220,"BPI":215}'),
  '$.notes',COALESCE(NULLIF(json_extract(data,'$.notes'),''),'')||CASE WHEN instr(COALESCE(json_extract(data,'$.notes'),''),'Closing count')>0 THEN '' ELSE char(10)||'Closing count Dec 18: cash P7,089.50 (expected P7,078.00, over P11.50, likely keep-the-change). GCash sales P3,220 confirmed against GCash history. BPI P215 received, then moved to GCash on Dec 18.' END),
  updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE '%kislap%' AND COALESCE(json_extract(data,'$.status'),'')<>'done';
