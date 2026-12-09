-- Staff pay gets added after it's paid, so remove the planned Sonnet staff entry for now.
-- Rename the old "Ingredients" expense category to "Extra ingredients" (not in Inventory). Safe to run twice.
UPDATE docs SET deleted=1, updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='expenses' AND id IN ('nof-sonnet-staff','staff-current') AND deleted=0;
UPDATE docs SET data=json_set(data,'$.cat','Extra ingredients'), updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='expenses' AND deleted=0 AND json_extract(data,'$.cat')='Ingredients';
