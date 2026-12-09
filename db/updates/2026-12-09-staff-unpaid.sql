-- Sonnet staff (2 x ₱800) is paid on the day, not yet. Marks it as "To pay". Safe to run twice.
UPDATE docs SET data=json_set(data,'$.paid',json('false')), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='expenses' AND id IN ('staff-current','nof-sonnet-staff') AND deleted=0 AND IFNULL(json_extract(data,'$.paid'),1)<>0;
