-- Rename Café Latte to Stoked Latte. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.name','Stoked Latte'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='items' AND deleted=0 AND lower(json_extract(data,'$.name')) IN ('café latte','cafe latte','caffe latte','caffè latte');
