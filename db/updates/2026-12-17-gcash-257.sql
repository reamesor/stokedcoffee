-- From Sor's GCash history: of the P317.96 before Kislap, P60 is her own (left from video pay +35,090, -1,110, +500 back, -12,760, -21,660). Stoked GCash at Kislap start = P257.96. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.amount',257.96,'$.note','Stoked GCash at Kislap start (P60 of the P317.96 is Sor''s own)'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='money' AND id='count-gcash-1217-1818' AND json_extract(data,'$.amount')<>257.96;
