-- Dec 14: Sor says the P300 coins to Joyce and P2,000 to Maer no longer need to be returned. Safe to run twice.
UPDATE docs SET deleted=1, updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='notes' AND id='return-joyce-coins' AND deleted=0;
UPDATE docs SET data=json_set(data,'$.body','After the Sonnet pop-up, the only expense we paid from Stoked money was Joyce, P700 (staff). Nothing else has been paid since. Nothing left to return. Joyce''s coins are settled and Maer got P1,970 through GCash for the float cash she put in.'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='notes' AND id='money-after-sonnet' AND json_extract(data,'$.body') LIKE '%Still to return%';
