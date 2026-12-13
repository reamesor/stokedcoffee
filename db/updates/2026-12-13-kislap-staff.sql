-- KISLAP 2026 staff for the Vendor IDs and equipment PDF. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.eqInfo',json_set(COALESCE(json_extract(data,'$.eqInfo'),json('{}')),'$.staff','Maerianne Rose Lolo, Nofah Alwabli, Stacey Lian Lolo')), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE '%kislap%' AND IFNULL(json_extract(data,'$.eqInfo.staff'),'')<>'Maerianne Rose Lolo, Nofah Alwabli, Stacey Lian Lolo';
