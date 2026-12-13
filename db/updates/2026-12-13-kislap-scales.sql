-- KISLAP 2026: bringing 3 coffee scales. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.equip',(SELECT json_group_array(json(CASE WHEN lower(json_extract(value,'$.name')) LIKE '%scale%' THEN json_set(value,'$.qty',3) ELSE value END)) FROM json_each(docs.data,'$.equip'))), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE '%kislap%' AND json_type(data,'$.equip')='array'
    AND EXISTS (SELECT 1 FROM json_each(docs.data,'$.equip') WHERE lower(json_extract(value,'$.name')) LIKE '%scale%' AND IFNULL(json_extract(value,'$.qty'),0)<>3);
