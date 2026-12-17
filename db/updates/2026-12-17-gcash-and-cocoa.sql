-- Dec 17, 6:18 PM: GCash counted at P317.96. Milky Cocoa now uses 30ml Hershey's and 15ml muscovado (no condensed milk). Safe to run twice.
INSERT INTO docs (col,id,data,updated,deleted)
SELECT 'money','count-gcash-1217-1818',json_object('id','count-gcash-1217-1818','ts',1797502680000,'date','2026-12-17','account','GCash','amount',317.96,'type','count','note','GCash app balance at Kislap, 6:18 PM'),CAST(strftime('%s','now') AS INTEGER)*1000,0
WHERE NOT EXISTS (SELECT 1 FROM docs WHERE col='money' AND id='count-gcash-1217-1818');
UPDATE docs SET data=json_set(data,'$.steps','Mix: 30ml Hershey''s syrup, 3ml cocoa, 15ml muscovado, hot water
150ml milk over ice
Pour the mix on top
Garnish: a little cocoa'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='items' AND deleted=0 AND lower(json_extract(data,'$.name'))='milky cocoa' AND json_extract(data,'$.steps') NOT LIKE '%15ml muscovado%';
UPDATE docs SET data=json_set(data,'$.body',replace(json_extract(data,'$.body'),'Mix: 40ml Hershey''s syrup, 3ml cocoa, 15ml condensed milk, hot water.','Mix: 30ml Hershey''s syrup, 3ml cocoa, 15ml muscovado, hot water.')), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='notes' AND id='bar-recipes' AND json_extract(data,'$.body') LIKE '%40ml Hershey''s syrup, 3ml cocoa, 15ml condensed%';
