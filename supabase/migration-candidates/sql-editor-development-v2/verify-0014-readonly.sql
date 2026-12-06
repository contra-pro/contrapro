-- READ ONLY independent committed-state check after 0014; no migration replay.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='10s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='10s';
DO $sql_editor_postcheck$ BEGIN
 IF current_database()<>'postgres' OR current_user<>'postgres' OR session_user<>'postgres' THEN RAISE EXCEPTION 'Postcheck principal/database mismatch';END IF;
 IF ARRAY(SELECT version::text FROM supabase_migrations.schema_migrations ORDER BY version) IS DISTINCT FROM ARRAY['20261115000000','20261115000100','20261115000200','20261115000300','20261115000400','20261115000500','20261115000600','20261116000700','20261118000800','20261118000900','20261118001000','20261119001100','20261119001200','20261120001300','20261122001400']::text[] THEN RAISE EXCEPTION 'Postcheck exact history mismatch; stop, no retry';END IF;
 IF NOT (SELECT count(*)=1 AND COALESCE(bool_and(id='0000_roles.sql' AND ordinal=0 AND checksum='21151a1df3618242132084c03f86916280e6c1503e3303b60c87a411beb098b7' AND runner_version=1),false) FROM migration_control.journal) THEN RAISE EXCEPTION 'Postcheck original foundation journal mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('tenancy.rental_contracts') AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'Postcheck relation/owner mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('app_private.rental_numbers') AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'Postcheck relation/owner mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('app_private.rental_creation_receipts') AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'Postcheck relation/owner mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('app_private.rental_confirmation_receipts') AND relkind='r' AND relowner='postgres'::regrole) THEN RAISE EXCEPTION 'Postcheck relation/owner mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='rental_member') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='rental_receipt_immutable') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='rental_history_guard') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='rental_price') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='rental_input') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='rental_number') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='rental_lock') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='rental_available') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_rental_create') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_rental_detail') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_rental_list') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='rental_change') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_rental_update_draft') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_rental_confirm') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_rental_start') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_rental_complete') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_rental_cancel') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_rental_extend') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='vehicle_allowed') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='vehicle_payload') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='normalize_vehicle') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='valid_vehicle') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='app_private' AND p.proname='vehicle_guard') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_vehicles_permissions') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_vehicles_search') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_vehicles_list') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_vehicle_detail') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_vehicle_create') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_vehicle_update') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='contratpro_vehicle_archive') THEN RAISE EXCEPTION 'Postcheck routine missing';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('tenancy.rental_contracts') AND relrowsecurity) THEN RAISE EXCEPTION 'Postcheck declared RLS mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('tenancy.rental_contracts') AND relforcerowsecurity) THEN RAISE EXCEPTION 'Postcheck declared RLS mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('app_private.rental_numbers') AND relrowsecurity) THEN RAISE EXCEPTION 'Postcheck declared RLS mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('app_private.rental_numbers') AND relforcerowsecurity) THEN RAISE EXCEPTION 'Postcheck declared RLS mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('app_private.rental_creation_receipts') AND relrowsecurity) THEN RAISE EXCEPTION 'Postcheck declared RLS mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('app_private.rental_creation_receipts') AND relforcerowsecurity) THEN RAISE EXCEPTION 'Postcheck declared RLS mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('app_private.rental_confirmation_receipts') AND relrowsecurity) THEN RAISE EXCEPTION 'Postcheck declared RLS mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('app_private.rental_confirmation_receipts') AND relforcerowsecurity) THEN RAISE EXCEPTION 'Postcheck declared RLS mismatch';END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='contratpro_rental_writer') THEN RAISE EXCEPTION 'Postcheck application role missing';END IF;
 IF EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace,LATERAL aclexplode(COALESCE(p.proacl,acldefault('f',p.proowner))) a WHERE n.nspname||'.'||p.proname=ANY(ARRAY['app_private.rental_member','app_private.rental_receipt_immutable','app_private.rental_history_guard','app_private.rental_price','app_private.rental_input','app_private.rental_number','app_private.rental_lock','app_private.rental_available','public.contratpro_rental_create','public.contratpro_rental_detail','public.contratpro_rental_list','app_private.rental_change','public.contratpro_rental_update_draft','public.contratpro_rental_confirm','public.contratpro_rental_start','public.contratpro_rental_complete','public.contratpro_rental_cancel','public.contratpro_rental_extend','app_private.vehicle_allowed','app_private.vehicle_payload','app_private.normalize_vehicle','app_private.valid_vehicle','app_private.vehicle_guard','public.contratpro_vehicles_permissions','public.contratpro_vehicles_search','public.contratpro_vehicles_list','public.contratpro_vehicle_detail','public.contratpro_vehicle_create','public.contratpro_vehicle_update','public.contratpro_vehicle_archive']::text[]) AND p.prosecdef AND a.grantee=0 AND a.privilege_type='EXECUTE') THEN RAISE EXCEPTION 'Postcheck security-definer PUBLIC execute leak';END IF;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname=ANY(ARRAY['contratpro_rental_writer']::text[]) AND (rolsuper OR rolcanlogin OR rolbypassrls OR rolinherit OR rolcreaterole OR rolcreatedb OR rolreplication)) THEN RAISE EXCEPTION 'Postcheck application role widened';END IF;
END $sql_editor_postcheck$;
SELECT 'POSTCHECK_PASSED' AS status,'0014' AS logical_version,
 (SELECT count(*) FROM supabase_migrations.schema_migrations) AS history_rows,
 (SELECT count(*) FROM auth.users) AS auth_user_count,
 (SELECT count(*) FROM storage.buckets) AS storage_bucket_count,
 (SELECT count(*) FROM storage.objects) AS storage_object_count;
ROLLBACK;
