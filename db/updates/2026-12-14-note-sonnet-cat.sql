-- Put the "Money after Sonnet" note in an existing category. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.cat','To return or pay'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='notes' AND id='money-after-sonnet' AND json_extract(data,'$.cat')='Money';
