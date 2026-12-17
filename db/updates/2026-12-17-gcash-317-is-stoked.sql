-- Sor: the P317.96 in GCash before Kislap is Stoked money. Stoked GCash at Kislap start = P317.96. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.amount',317.96,'$.note','Stoked GCash at Kislap start'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='money' AND id='count-gcash-1217-1818' AND json_extract(data,'$.amount')<>317.96;
