-- Oat milk swap in the Register: +₱40 per cup, swaps fresh milk for Oatside oat milk. Safe to run twice.
INSERT OR IGNORE INTO docs (col,id,data,updated,deleted) VALUES ('ingredients','oatmilk','{"id":"oatmilk","name":"Oatside oat milk","unit":"ml","packSize":1000,"packCost":220,"low":1000,"stock":0,"stockAt":0}',CAST(strftime('%s','now') AS INTEGER)*1000,0);
INSERT OR IGNORE INTO docs (col,id,data,updated,deleted) VALUES ('mods','oat','{"id":"oat","name":"Oat milk (Oatside)","price":40,"from":"milk","to":"oatmilk","active":true}',CAST(strftime('%s','now') AS INTEGER)*1000,0);
UPDATE docs SET deleted=0, data=json_set(data,'$.name','Oatside oat milk'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='ingredients' AND id='oatmilk' AND (deleted=1 OR json_extract(data,'$.name')<>'Oatside oat milk');
UPDATE docs SET deleted=0, data=json_set(data,'$.name','Oat milk (Oatside)','$.price',40,'$.from','milk','$.to','oatmilk','$.active',json('true')), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='mods' AND id='oat' AND (deleted=1 OR json_extract(data,'$.name')<>'Oat milk (Oatside)' OR json_extract(data,'$.active')<>1 OR json_extract(data,'$.price')<>40);
