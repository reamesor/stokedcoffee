-- Reminders for Nofah from Sor (Dec 13). Shows on Nofah's Stoked AI screen. Safe to run twice.
INSERT INTO docs (col,id,data,updated,deleted)
SELECT 'notes','for-nofah-dec13',json_object('id','for-nofah-dec13','title','For Nofah: please answer','cat','Roles and tasks','pinned',1,'forWho','Nofah','updated',CAST(strftime('%s','now') AS INTEGER)*1000,
 'body','1. Incoming cups: how much did we pay in total? (last price in the app is P480 for 50)
2. Are these iced cups with lid?
3. Cocoa powder: what brand, and how many grams per pack and per cup?
Tell Stoked AI the answers and it will log the restock and the expense.'),
 CAST(strftime('%s','now') AS INTEGER)*1000,0
WHERE NOT EXISTS (SELECT 1 FROM docs WHERE col='notes' AND id='for-nofah-dec13');
