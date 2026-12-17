-- Sor confirms: GCash at 3:40 PM was P317.96 after both personal shares were sent out, and that P317.96 is Stoked money. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.amount',317.96,'$.note','Stoked GCash at Kislap start (after personal shares were sent out)'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='money' AND id='count-gcash-1217-1818' AND json_extract(data,'$.amount')<>317.96;
