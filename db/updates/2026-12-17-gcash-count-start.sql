-- GCash P317.96 was what was there before any Kislap GCash sale. Put the count at 3:00 PM (start) so all P2,335 Kislap GCash sales add on top = P2,652.96. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.ts',1797490800000,'$.note','GCash before Kislap sales'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='money' AND id='count-gcash-1217-1818' AND json_extract(data,'$.ts')<>1797490800000;
