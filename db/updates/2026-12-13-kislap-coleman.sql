-- CSA Kislap equipment: Storage and cooling is just the Coleman cooler. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.equip',(SELECT json_group_array(json(v)) FROM (SELECT value AS v FROM json_each(docs.data,'$.equip') WHERE json_extract(value,'$.cat')<>'Storage and cooling' UNION ALL SELECT '{"id":"kislap-coleman","cat":"Storage and cooling","name":"Coleman cooler","qty":1,"watts":"","note":""}'))), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='events' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE '%kislap%' AND json_type(data,'$.equip')='array';
