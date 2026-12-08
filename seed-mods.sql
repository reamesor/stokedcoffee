-- Oat milk swap (+₱40) and the oat milk ingredient. SAMPLE pack price: edit in /admin.
-- Run once: npx wrangler d1 execute stoked-db --remote --file=seed-mods.sql -y
INSERT OR IGNORE INTO docs (col,id,data,updated,deleted) VALUES ('ingredients','oatmilk','{"id":"oatmilk","name":"Oat milk","unit":"ml","packSize":1000,"packCost":220,"low":1000,"stock":0,"stockAt":1796770000000}',1796770000000,0);
INSERT OR IGNORE INTO docs (col,id,data,updated,deleted) VALUES ('mods','oat','{"id":"oat","name":"Oat milk","price":40,"from":"milk","to":"oatmilk","active":true}',1796770000000,0);
