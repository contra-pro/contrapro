-- Run inside the transaction controlled by SmartRentSign-E7-003-V2.cjs.
-- No change to the function signature, rights, search path or other actions.
DO $srs_fix$
DECLARE
  target oid := 'app_private.delivery_command_before_a1(uuid,uuid,text,jsonb)'::regprocedure;
  old_sql constant text := $old$RETURN jsonb_build_object('items',(SELECT COALESCE(jsonb_agg(v),'[]'::jsonb) FROM (SELECT app_private.delivery_view(q)||jsonb_build_object('rentalId',s.rental_id) AS v FROM app_private.delivery_jobs q JOIN app_private.signing_sessions s ON s.agency_id=q.agency_id AND s.id=q.session_id WHERE q.agency_id=aid AND (p->>'filter'='all' OR q.state=p->>'filter') ORDER BY q.not_before DESC,q.id LIMIT 20 OFFSET ((p->>'page')::integer-1)*20) page),$old$;
  new_sql constant text := $new$RETURN jsonb_build_object('items',(SELECT COALESCE(jsonb_agg(srs_dash_page.srs_dash_item),'[]'::jsonb) FROM (SELECT app_private.delivery_view(srs_dash_job)||jsonb_build_object('rentalId',srs_dash_session.rental_id) AS srs_dash_item FROM app_private.delivery_jobs AS srs_dash_job JOIN app_private.signing_sessions AS srs_dash_session ON srs_dash_session.agency_id=srs_dash_job.agency_id AND srs_dash_session.id=srs_dash_job.session_id WHERE srs_dash_job.agency_id=aid AND (p->>'filter'='all' OR srs_dash_job.state=p->>'filter') ORDER BY srs_dash_job.not_before DESC,srs_dash_job.id LIMIT 20 OFFSET ((p->>'page')::integer-1)*20) AS srs_dash_page),$new$;
  old_total constant text := $countold$'total',(SELECT count(*) FROM app_private.delivery_jobs WHERE agency_id=aid AND (p->>'filter'='all' OR state=p->>'filter')));$countold$;
  new_total constant text := $countnew$'total',(SELECT count(*) FROM app_private.delivery_jobs AS srs_dash_total WHERE srs_dash_total.agency_id=aid AND (p->>'filter'='all' OR srs_dash_total.state=p->>'filter')));$countnew$;
  original text := pg_get_functiondef(target);
  corrected text;
  meta jsonb;
BEGIN
  SELECT to_jsonb(f) - 'prosrc' INTO STRICT meta FROM pg_proc f WHERE f.oid=target;
  IF original IS NULL OR strpos(original,'srs_dash_')<>0
     OR array_length(string_to_array(original,old_sql),1) IS DISTINCT FROM 2
     OR array_length(string_to_array(original,old_total),1) IS DISTINCT FROM 2
     OR strpos(original,old_sql)>=strpos(original,old_total)
     OR strpos(original, 'IF action=''dashboard'' THEN')=0
     OR strpos(original, 'IF action=''dashboard'' THEN')>=strpos(original,old_sql)
     OR strpos(original,old_total)>=strpos(original,'IF p ? ''jobId'' THEN')
  THEN RAISE EXCEPTION 'SRS_FRAGMENT_MISMATCH'; END IF;
  corrected := replace(replace(original,old_sql,new_sql),old_total,new_total);
  EXECUTE corrected;
  IF pg_get_functiondef(target) IS DISTINCT FROM corrected
     OR (SELECT to_jsonb(f) - 'prosrc' FROM pg_proc f WHERE f.oid=target) IS DISTINCT FROM meta
  THEN RAISE EXCEPTION 'SRS_METADATA_OR_BODY_CHANGED'; END IF;
END
$srs_fix$;
