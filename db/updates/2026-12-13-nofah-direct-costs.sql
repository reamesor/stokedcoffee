-- Nofah's direct costs per drink (Dec 13). New drinks have no recipe yet, so their cost uses this estimate until the recipe is added. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.costEst',68.31), updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='items' AND id='midnight-campfire' AND deleted=0 AND json_extract(data,'$.costEst') IS NOT 68.31;
UPDATE docs SET data=json_set(data,'$.costEst',52.26), updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='items' AND id='dark-cocoa' AND deleted=0 AND json_extract(data,'$.costEst') IS NOT 52.26;
UPDATE docs SET data=json_set(data,'$.costEst',87.97), updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='items' AND id='orange-fizz' AND deleted=0 AND json_extract(data,'$.costEst') IS NOT 87.97;
INSERT INTO docs (col,id,data,updated,deleted)
SELECT 'notes','nofah-direct-costs-dec13',json_object('id','nofah-direct-costs-dec13','title','Nofah''s direct costs per drink (Dec 13)','cat','Costing','pinned',1,'updated',CAST(strftime('%s','now') AS INTEGER)*1000,
 'body','Direct cost only, per cup:
Americano: price 145, cost 37.31
Cafe Latte (20ml syrup): price 165, cost 51.62
Midnight Campfire Latte: price 195, cost 68.31
Spiced Spanish Latte: price 195, cost 55.69
Buttercream Latte: price 215, cost 67.41
Sunkissed Espresso: price 215, cost 120.25
Dark Cocoa: price 165, cost 52.26
Orange Fizz: price 195, cost 87.97
Midnight Campfire, Dark Cocoa and Orange Fizz use these as cost until their recipes are added in Menu and costs.'),
 CAST(strftime('%s','now') AS INTEGER)*1000,0
WHERE NOT EXISTS (SELECT 1 FROM docs WHERE col='notes' AND id='nofah-direct-costs-dec13');
