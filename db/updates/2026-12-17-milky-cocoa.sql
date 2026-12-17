-- Dark Cocoa is now Milky Cocoa, with Nofah's updated recipe (Dec 17). Safe to run twice.
UPDATE docs SET data=json_set(data,'$.name','Milky Cocoa','$.steps','Mix: 40ml Hershey''s syrup, 3ml cocoa, 15ml condensed milk, hot water
150ml milk over ice
Pour the mix on top
Garnish: a little cocoa'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='items' AND deleted=0 AND (id='dark-cocoa' OR lower(json_extract(data,'$.name'))='dark cocoa') AND json_extract(data,'$.name') IS NOT 'Milky Cocoa';
UPDATE docs SET data=json_set(data,'$.body',replace(replace(json_extract(data,'$.body'),'MILK COCOA (Dark Cocoa)
Mix: 20ml Hershey''s syrup, 10g chocolate powder, 15ml condensed milk, hot water.
165ml milk over ice, pour mix.','MILKY COCOA
Mix: 40ml Hershey''s syrup, 3ml cocoa, 15ml condensed milk, hot water.
150ml milk over ice, pour mix.'),'x','x')), updated=CAST(strftime('%s','now') AS INTEGER)*1000
 WHERE col='notes' AND id='bar-recipes' AND json_extract(data,'$.body') LIKE '%MILK COCOA (Dark Cocoa)%';
