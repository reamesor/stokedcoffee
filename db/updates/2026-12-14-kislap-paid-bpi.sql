-- Dec 14: Sor paid P1,500 to Kislap from BPI. Record it on the Kislap agreement (counted once, not as a separate expense) and log the money moves. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.terms',json('[{"type":"flat","amount":1500,"note":"Paid Dec 14 from BPI (Sor). Electricity fee to be announced"}]'),'$.feePaid',1,'$.feePaidOn','2026-12-14'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name'))='kislap 2026' AND json_extract(data,'$.feePaidOn') IS NULL;
INSERT INTO docs (col,id,data,updated,deleted)
SELECT 'notes','money-moves-dec14',json_object('id','money-moves-dec14','title','Money moves, Dec 14','cat','To return or pay','pinned',1,'updated',CAST(strftime('%s','now') AS INTEGER)*1000,
 'body','Stoked money is kept in Sor''s BPI.
BPI already had about P500+ (Sonnet BPI sales plus Sonnet''s P370 balance).
Nofah deposited P2,000 from the cash drawer into Sor''s BPI.
Sor paid P1,500 for Kislap from BPI (recorded on the Kislap agreement).'),
 CAST(strftime('%s','now') AS INTEGER)*1000,0
WHERE NOT EXISTS (SELECT 1 FROM docs WHERE col='notes' AND id='money-moves-dec14');
