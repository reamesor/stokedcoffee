-- Kislap starting cash (float) P1,583. Also sets the Cash drawer count at 3:00 PM so sales after that add on top. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.float',1583), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name'))='kislap 2026' AND json_extract(data,'$.float') IS NOT 1583;
INSERT INTO docs (col,id,data,updated,deleted)
SELECT 'money','count-cash-kislap-start',json_object('id','count-cash-kislap-start','ts',1797490800000,'date','2026-12-17','account','Cash','amount',1583,'type','count','note','Kislap starting cash'),CAST(strftime('%s','now') AS INTEGER)*1000,0
WHERE NOT EXISTS (SELECT 1 FROM docs WHERE col='money' AND id='count-cash-kislap-start');
