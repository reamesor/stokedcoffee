-- Remove the voided test orders made before the Sonnet pop-up (Dec 12, 2026). Safe to run twice.
UPDATE docs SET deleted=1, updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='orders' AND deleted=0 AND json_extract(data,'$.status')='void' AND CAST(json_extract(data,'$.ts') AS INTEGER) < 1797004800000;
