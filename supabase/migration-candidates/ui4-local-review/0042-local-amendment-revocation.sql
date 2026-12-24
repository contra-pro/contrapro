BEGIN;
SET LOCAL lock_timeout='4s';
SET LOCAL statement_timeout='45s';
SET LOCAL search_path=pg_catalog,pg_temp;
DO $fix$
DECLARE fn oid; old_body text; original text; stamp jsonb; before_sql text; after_sql text; expected text;
BEGIN
 IF current_database()<>'postgres' OR session_user<>'postgres' OR current_user<>session_user OR inet_server_addr() IS NOT NULL OR current_setting('server_version_num')<>'170011'
 OR (SELECT system_identifier::text FROM pg_control_system()) IS DISTINCT FROM current_setting('srsui4.target')
 OR NOT pg_try_advisory_xact_lock(1129337680,202611) THEN RAISE EXCEPTION 'local guard'; END IF;
 LOCK TABLE supabase_migrations.schema_migrations IN EXCLUSIVE MODE NOWAIT;
 IF (SELECT count(*)<>30 OR max(version)<>'20261222004100' FROM supabase_migrations.schema_migrations) THEN RAISE EXCEPTION 'history'; END IF;
 FOR fn,expected,before_sql,after_sql IN VALUES
 ('public.contratpro_document_object_access(text,boolean)'::regprocedure::oid,
 'efe69e5940d4751843a76d26ac0aac78534fbeb1f606bb6a534dc75585e824da',
 'IF j.request_id IS NOT NULL THEN',
 $branch$IF j.request_id IS NOT NULL THEN
  IF j.input ? 'amendmentId' THEN
   IF p_write IS DISTINCT FROM false OR j.artifact->>'key' IS DISTINCT FROM p_key OR j.expires_at IS NULL OR j.expires_at<=clock_timestamp() THEN RETURN false; END IF;
   DECLARE prior text:=current_setting('contratpro.signing_agency',true); permitted boolean;
   BEGIN
    PERFORM set_config('contratpro.signing_agency',j.agency_id::text,true);
    SELECT EXISTS(
     SELECT FROM app_private.rental_amendments a
     JOIN tenancy.rental_contracts r ON r.agency_id=a.agency_id AND r.id=a.rental_id
     JOIN app_private.contract_template_versions v ON v.agency_id=a.agency_id AND v.id::text=a.conditions->>'templateVersionId'
     JOIN app_private.contract_templates t ON t.agency_id=v.agency_id AND t.id=v.template_id AND NOT t.archived
     JOIN app_private.contract_objects o ON o.agency_id=a.agency_id AND o.key=p_key AND o.state='retained' AND o.kind='drafts' AND o.checksum=j.artifact->>'checksum'
     WHERE a.agency_id=j.agency_id AND a.rental_id=j.rental_id AND a.id=j.request_id AND a.id::text=j.input->>'amendmentId'
      AND v.id::text=j.input->>'templateVersionId' AND a.state='proposed'
      AND app_private.a38_hold_active(a.state,a.pinned,a.deadline,clock_timestamp())
      AND r.version=a.base_version AND r.state IN ('confirme','en_cours')
      AND app_private.a38_terms_digest(a.agency_id,r.id)=a.base_digest
      AND j.fingerprint=app_private.a38_document_fingerprint(a)
    ) INTO permitted;
    PERFORM set_config('contratpro.signing_agency',prior,true);
    RETURN permitted;
   END;
  END IF;$branch$),
 ('app_private.signing_transition(uuid,uuid,text,jsonb)'::regprocedure::oid,
 '30e4ba7ebf20f861b373fd4d186eff8fb729d535889b72551f55c8b85ffbb815',
 $old$revoked=(target<>'completed')$old$,
 $new$revoked=(revoked OR target<>'completed' OR consumed IS NOT TRUE OR expires_at<=clock_timestamp())$new$)
 LOOP
 SELECT prosrc,pg_get_functiondef(fn),to_jsonb(p)-'prosrc' INTO STRICT old_body,original,stamp FROM pg_proc p WHERE oid=fn;
 IF encode(sha256(convert_to(old_body,'UTF8')),'hex')<>expected OR cardinality(string_to_array(original,before_sql))<>2 THEN RAISE EXCEPTION 'source';END IF;
 EXECUTE replace(original,before_sql,after_sql);
 IF NOT EXISTS(SELECT FROM pg_proc p WHERE oid=fn AND prosrc=replace(old_body,before_sql,after_sql) AND to_jsonb(p)-'prosrc'=stamp) THEN RAISE EXCEPTION 'identity or authority'; END IF;
 END LOOP;
 INSERT INTO supabase_migrations.schema_migrations(version,name,statements) VALUES('20261222004200','local_amendment_preview_and_revocation',ARRAY[]::text[]);
END $fix$;
NOTIFY pgrst,'reload schema';
COMMIT;
SELECT 'committed';
