-- Kislap starting cash (float) is P1,583, counted by Sor. Money on hand: Cash drawer starts at P1,583 at 3 PM, then cash sales add on top. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.float',1583), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name'))='kislap 2026' AND json_extract(data,'$.float') IS NOT 1583;
INSERT INTO docs (col,id,data,updated,deleted)
SELECT 'money','kislap-float-count',json_object('id','kislap-float-count','ts',1797490800000,'date','2026-12-17','account','Cash','amount',1583,'type','count','note','Kislap starting cash'),CAST(strftime('%s','now') AS INTEGER)*1000,0
WHERE NOT EXISTS (SELECT 1 FROM docs WHERE col='money' AND id='kislap-float-count');
