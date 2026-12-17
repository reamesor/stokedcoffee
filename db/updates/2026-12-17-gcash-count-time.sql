-- The GCash screenshot showing P317.96 was taken at 4:44 PM, not 6:18 PM. Move the count to 4:44 PM so GCash sales after it add on top. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.ts',1797497040000,'$.note','GCash app balance at Kislap, 4:44 PM'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='money' AND id='count-gcash-1217-1818' AND json_extract(data,'$.ts')<>1797497040000;
