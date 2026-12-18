-- Lian's Kislap salary, ₱700 paid from the cash drawer by Sor (Dec 18, 7:02 PM). Safe to run twice.
INSERT OR IGNORE INTO docs (col,id,data,updated,deleted)
 SELECT 'expenses','kislap-lian-salary',json_set('{"id":"kislap-lian-salary","date":"2026-12-18","cat":"Staff","desc":"Lian salary, Kislap 2026","amount":700,"paid":true,"paidFrom":"Cash","ts":1797591720000,"event":""}','$.event',id),CAST(strftime('%s','now') AS INTEGER)*1000,0
 FROM docs WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE '%kislap%' ORDER BY updated DESC LIMIT 1;
