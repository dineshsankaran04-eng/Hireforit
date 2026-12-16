-- Row counts that a restored backup must match (scripts/backup/restore-check.sh).
select 'auth.users', count(*) from auth.users
union all select 'profiles', count(*) from public.profiles
union all select 'creator_profiles', count(*) from public.creator_profiles
union all select 'portfolio_items', count(*) from public.portfolio_items
union all select 'services', count(*) from public.services
union all select 'packages', count(*) from public.packages
union all select 'experiences', count(*) from public.experiences
union all select 'saved_plans', count(*) from public.saved_plans
union all select 'admin_audit_logs', count(*) from public.admin_audit_logs
order by 1;
