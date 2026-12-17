-- Sor: Stoked BPI was P0 when Kislap started (3:00 PM). After it, the P215 BPI payment came in. Safe to run twice.
INSERT INTO docs (col,id,data,updated,deleted)
SELECT 'money','count-bpi-kislap-start',json_object('id','count-bpi-kislap-start','ts',1797490800000,'date','2026-12-17','account','BPI','amount',0,'type','count','note','BPI at Kislap start'),CAST(strftime('%s','now') AS INTEGER)*1000,0
WHERE NOT EXISTS (SELECT 1 FROM docs WHERE col='money' AND id='count-bpi-kislap-start');
