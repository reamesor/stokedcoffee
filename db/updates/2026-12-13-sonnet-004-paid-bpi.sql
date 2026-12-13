-- Sonnet order 004 (organizer's tab, P810): the organizer kept their P20 x 22 cups = P440 fee and paid the remaining P370 by BPI. Safe to run twice.
UPDATE docs SET data=json_set(data,'$.pay','BPI','$.split',json('{"BPI":370,"Organizer fee":440}'),'$.tend',810,'$.paidAt',date('now','+8 hours'),'$.payer','Sonnet (organizer)'), updated=CAST(strftime('%s','now') AS INTEGER)*1000
  WHERE col='orders' AND deleted=0
    AND CAST(json_extract(data,'$.num') AS INTEGER)=4
    AND json_extract(data,'$.pay')='Pay later'
    AND CAST(json_extract(data,'$.total') AS REAL)=810;
