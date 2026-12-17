-- How to make each drink (from Sor, Dec 17). Shows in Recipes and when tapping a drink in the Queue. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.steps','Espresso
200ml water
Hot or iced'), updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='items' AND deleted=0 AND lower(json_extract(data,'$.name'))='americano' AND json_extract(data,'$.steps') IS NULL;
UPDATE docs SET data=json_set(data,'$.steps','Mix: espresso (+ 20ml muscovado, optional)
165ml milk over ice
Pour the mix on top'), updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='items' AND deleted=0 AND lower(json_extract(data,'$.name')) IN ('cafe latte','café latte','latte') AND json_extract(data,'$.steps') IS NULL;
UPDATE docs SET data=json_set(data,'$.steps','Mix: 1 tsp charcoal powder, 30ml muscovado, espresso
165ml milk over ice
Pour the mix on top
Garnish: mallows on a stick, torch them'), updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='items' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE 'midnight campfire%' AND json_extract(data,'$.steps') IS NULL;
UPDATE docs SET data=json_set(data,'$.steps','Mix: 25ml condensed milk, a little cinnamon, espresso
165ml milk over ice
Pour the mix on top
Garnish: a little cinnamon'), updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='items' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE '%spanish latte%' AND json_extract(data,'$.steps') IS NULL;
UPDATE docs SET data=json_set(data,'$.steps','Mix: 30ml muscovado, espresso
150ml milk over ice
Pour the mix on top
Top: 30ml buttercream
Garnish: a little cocoa'), updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='items' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE 'buttercream%' AND json_extract(data,'$.steps') IS NULL;
UPDATE docs SET data=json_set(data,'$.steps','Mix: 15ml honey, espresso
120ml orange juice and 70ml tonic over ice
Pour the mix on top
Garnish: orange peel'), updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='items' AND deleted=0 AND (lower(json_extract(data,'$.name')) LIKE 'sunkissed%' OR lower(json_extract(data,'$.name')) LIKE 'orange espresso%') AND json_extract(data,'$.steps') IS NULL;
UPDATE docs SET data=json_set(data,'$.steps','Mix: 20ml Hershey''s syrup, 10g chocolate powder, 15ml condensed milk, hot water
165ml milk over ice
Pour the mix on top
Garnish: a little cocoa'), updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='items' AND deleted=0 AND (lower(json_extract(data,'$.name')) LIKE '%cocoa%') AND lower(json_extract(data,'$.name')) NOT LIKE '%campfire%' AND json_extract(data,'$.steps') IS NULL;
UPDATE docs SET data=json_set(data,'$.steps','Mix: 120ml orange juice, 20ml white sugar
70ml tonic over ice
Pour the mix on top
Garnish: orange or mint'), updated=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE col='items' AND deleted=0 AND lower(json_extract(data,'$.name')) LIKE 'orange fizz%' AND json_extract(data,'$.steps') IS NULL;
