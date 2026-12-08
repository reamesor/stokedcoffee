-- Belgian Mocha is not being sold for now: remove it from the menu (soft delete, safe to run twice).
UPDATE docs SET deleted=1, updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='items' AND id='mocha' AND deleted=0;
