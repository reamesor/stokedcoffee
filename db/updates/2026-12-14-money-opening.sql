-- Dec 14 starting balances for the money tracker. Safe to run twice.
-- Cash: drawer 4,379 counted after Sonnet, minus 2,000 Nofah deposited to BPI, minus 700 paid to Joyce = 1,679.
-- GCash: 1,970 from Sonnet. BPI: 560 (190 sales + 370 from Sonnet) + 2,000 deposit - 1,500 Kislap fee = 1,060.
INSERT INTO docs (col,id,data,updated,deleted)
SELECT 'money','open-cash-1214',json_object('id','open-cash-1214','ts',CAST(strftime('%s','now') AS INTEGER)*1000,'date','2026-12-14','account','Cash','amount',1679,'type','count','note','Start: 4,379 counted, minus 2,000 deposited to BPI, minus 700 Joyce'),CAST(strftime('%s','now') AS INTEGER)*1000,0
WHERE NOT EXISTS (SELECT 1 FROM docs WHERE col='money' AND id='open-cash-1214');
INSERT INTO docs (col,id,data,updated,deleted)
SELECT 'money','open-gcash-1214',json_object('id','open-gcash-1214','ts',CAST(strftime('%s','now') AS INTEGER)*1000,'date','2026-12-14','account','GCash','amount',1970,'type','count','note','Start: Sonnet GCash sales'),CAST(strftime('%s','now') AS INTEGER)*1000,0
WHERE NOT EXISTS (SELECT 1 FROM docs WHERE col='money' AND id='open-gcash-1214');
INSERT INTO docs (col,id,data,updated,deleted)
SELECT 'money','open-bpi-1214',json_object('id','open-bpi-1214','ts',CAST(strftime('%s','now') AS INTEGER)*1000,'date','2026-12-14','account','BPI','amount',1060,'type','count','note','Start: 560 + 2,000 cash deposit - 1,500 Kislap fee'),CAST(strftime('%s','now') AS INTEGER)*1000,0
WHERE NOT EXISTS (SELECT 1 FROM docs WHERE col='money' AND id='open-bpi-1214');
