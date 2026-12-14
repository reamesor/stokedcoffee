-- Sor's note (Dec 14): after the Sonnet pop-up, the only expense paid from Stoked's money was Joyce's P700. Safe to run twice.
INSERT INTO docs (col,id,data,updated,deleted)
SELECT 'notes','money-after-sonnet',json_object('id','money-after-sonnet','title','Money after Sonnet','cat','Money','pinned',1,'updated',CAST(strftime('%s','now') AS INTEGER)*1000,
 'body','After the Sonnet pop-up, the only expense we paid from Stoked money was Joyce, P700 (staff). Nothing else has been paid since. Still to return: P300 coins to Joyce, P2,000 to Maer.'),
 CAST(strftime('%s','now') AS INTEGER)*1000,0
WHERE NOT EXISTS (SELECT 1 FROM docs WHERE col='notes' AND id='money-after-sonnet');
