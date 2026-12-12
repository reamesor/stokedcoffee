-- Sonnet pop-up, order 010 (10:53 PM, P230): customer paid to the GCash QR from BPI/VYBE, so it is GCash, not BPI. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.pay','GCash'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='orders' AND deleted=0
    AND CAST(json_extract(data,'$.num') AS INTEGER)=10
    AND json_extract(data,'$.pay')='BPI'
    AND CAST(json_extract(data,'$.total') AS REAL)=230
    AND CAST(json_extract(data,'$.ts') AS INTEGER) BETWEEN 1797086700000 AND 1797087600000;
