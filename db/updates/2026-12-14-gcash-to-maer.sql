-- Dec 14: the P1,970 GCash from Sonnet went to Maer, paying back the cash she put in for the float. Stoked GCash is now P0. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.amount',0,'$.note','Start: P0. The P1,970 Sonnet GCash went to Maer to pay back the cash she put in for the float'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='money' AND id='open-gcash-1214' AND json_extract(data,'$.amount')<>0;
