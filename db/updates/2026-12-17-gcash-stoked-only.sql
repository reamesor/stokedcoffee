-- GCash also holds Sor's own money (P317.96 before Kislap, incl. Lian's P500). Track only Stoked's part: start Kislap GCash at P0 and let the POS GCash sales add up. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.amount',0,'$.ts',1797490800000,'$.note','Stoked GCash at Kislap start (Sor''s own P317.96 not counted)'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='money' AND id='count-gcash-1217-1818' AND json_extract(data,'$.amount')<>0;
UPDATE docs SET deleted=1, updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='money' AND id='count-gcash-1217-2035' AND deleted=0;
