-- Fix: the agreement list was saved as text instead of a list. Turn it back into a list. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.terms',json(json_extract(data,'$.terms'))), updated=CAST(strftime('%s','now') AS INTEGER)*1000
WHERE col='events' AND deleted=0 AND json_type(data,'$.terms')='text' AND json_valid(json_extract(data,'$.terms'));
