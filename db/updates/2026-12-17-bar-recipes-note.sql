-- Bar recipes from Sor (Dec 17), pinned for the team. Safe to run twice.
INSERT INTO docs (col,id,data,updated,deleted)
SELECT 'notes','bar-recipes',json_object('id','bar-recipes','title','Bar recipes','cat','Recipes','pinned',1,'updated',CAST(strftime('%s','now') AS INTEGER)*1000,
 'body','AMERICANO
200ml water, espresso.

CAFE LATTE
Mix: espresso (+ 20ml muscovado, optional).
165ml milk over ice, pour mix.

MIDNIGHT CAMPFIRE LATTE
Mix: 1 tsp charcoal powder, 30ml muscovado, espresso.
165ml milk over ice, pour mix.
Mallows on a stick, torch.

SPICED SPANISH LATTE
Mix: 25ml condensed milk, a little cinnamon, espresso.
165ml milk over ice, pour mix.
Cinnamon on top.

BUTTERCREAM LATTE
Mix: 30ml muscovado, espresso.
150ml milk over ice, pour mix.
30ml buttercream, a little cocoa on top.

SUNKISSED ESPRESSO (orange espresso)
Mix: 15ml honey, espresso.
120ml orange juice and 70ml tonic over ice, pour mix.
Orange peel to garnish.

MILK COCOA (Dark Cocoa)
Mix: 20ml Hershey''s syrup, 10g chocolate powder, 15ml condensed milk, hot water.
165ml milk over ice, pour mix.
Cocoa on top.

ORANGE FIZZ
Mix: 120ml orange juice, 20ml white sugar.
70ml tonic over ice, pour mix.
Orange or mint to garnish.'),
 CAST(strftime('%s','now') AS INTEGER)*1000,0
WHERE NOT EXISTS (SELECT 1 FROM docs WHERE col='notes' AND id='bar-recipes');
