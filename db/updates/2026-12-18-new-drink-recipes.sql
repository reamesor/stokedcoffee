-- Costing recipes for the new drinks, from the bar recipes (Dec 17). Only fills drinks that have no costing recipe yet. Safe to run twice.
-- New ingredients with no pack price yet (Nofah fills price and pack size in Inventory).
INSERT INTO docs (col,id,data,updated,deleted) VALUES ('ingredients','charcoal','{"id":"charcoal","name":"Charcoal powder","unit":"g","packSize":0,"packCost":0,"low":10,"stock":0,"stockAt":0}',CAST(strftime('%s','now') AS INTEGER)*1000,0) ON CONFLICT(col,id) DO NOTHING;
INSERT INTO docs (col,id,data,updated,deleted) VALUES ('ingredients','mallows','{"id":"mallows","name":"Marshmallows","unit":"pc","packSize":0,"packCost":0,"low":10,"stock":0,"stockAt":0}',CAST(strftime('%s','now') AS INTEGER)*1000,0) ON CONFLICT(col,id) DO NOTHING;
INSERT INTO docs (col,id,data,updated,deleted) VALUES ('ingredients','sugar','{"id":"sugar","name":"White sugar","unit":"g","packSize":0,"packCost":0,"low":100,"stock":0,"stockAt":0}',CAST(strftime('%s','now') AS INTEGER)*1000,0) ON CONFLICT(col,id) DO NOTHING;
-- Midnight Campfire Latte: espresso, 30 muscovado, 1 tsp charcoal (about 2g), 165ml milk, 1 marshmallow
UPDATE docs SET data=json_set(data,'$.recipe',json('[{"ing":"beans","qty":18},{"ing":"muscovado","qty":30},{"ing":"charcoal","qty":2},{"ing":"milk","qty":165},{"ing":"mallows","qty":1},{"ing":"cups","qty":1},{"ing":"straws","qty":1},{"ing":"sticker","qty":1},{"ing":"ice","qty":0.05}]')), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='items' AND deleted=0 AND id='midnight-campfire' AND json_array_length(COALESCE(json_extract(data,'$.recipe'),'[]'))=0;
-- Milky Cocoa: 30 Hershey's, 3 cocoa, 15 muscovado (no condensed), hot water, 150ml milk
UPDATE docs SET data=json_set(data,'$.recipe',json('[{"ing":"hersheys","qty":30},{"ing":"cocoa","qty":3},{"ing":"muscovado","qty":15},{"ing":"water","qty":30},{"ing":"milk","qty":150},{"ing":"cups","qty":1},{"ing":"straws","qty":1},{"ing":"sticker","qty":1},{"ing":"ice","qty":0.05}]')), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='items' AND deleted=0 AND id='dark-cocoa' AND json_array_length(COALESCE(json_extract(data,'$.recipe'),'[]'))=0;
-- Orange Fizz: 120ml orange juice, 20 white sugar, 70ml tonic
UPDATE docs SET data=json_set(data,'$.recipe',json('[{"ing":"oj","qty":120},{"ing":"sugar","qty":20},{"ing":"tonic","qty":70},{"ing":"cups","qty":1},{"ing":"straws","qty":1},{"ing":"sticker","qty":1},{"ing":"ice","qty":0.05}]')), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='items' AND deleted=0 AND id='orange-fizz' AND json_array_length(COALESCE(json_extract(data,'$.recipe'),'[]'))=0;
