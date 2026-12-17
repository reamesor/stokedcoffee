-- Dec 17: one P215 Kislap order was paid by BPI but rung as GCash. Fix it only if exactly one such order exists. Then set GCash to the real P2,652.96 at 8:35 PM. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.pay','BPI','$.split',NULL), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='orders' AND deleted=0 AND json_extract(data,'$.pay')='GCash' AND CAST(json_extract(data,'$.total') AS REAL)=215
   AND json_extract(data,'$.event')=(SELECT id FROM docs WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name'))='kislap 2026' LIMIT 1)
   AND (SELECT COUNT(*) FROM docs o WHERE o.col='orders' AND o.deleted=0 AND json_extract(o.data,'$.pay')='GCash' AND CAST(json_extract(o.data,'$.total') AS REAL)=215
        AND json_extract(o.data,'$.event')=(SELECT id FROM docs WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name'))='kislap 2026' LIMIT 1))=1;
INSERT INTO docs (col,id,data,updated,deleted)
SELECT 'money','count-gcash-1217-2035',json_object('id','count-gcash-1217-2035','ts',1797510900000,'date','2026-12-17','account','GCash','amount',2652.96,'type','count','note','GCash app balance, 8:35 PM'),CAST(strftime('%s','now') AS INTEGER)*1000,0
WHERE NOT EXISTS (SELECT 1 FROM docs WHERE col='money' AND id='count-gcash-1217-2035');
