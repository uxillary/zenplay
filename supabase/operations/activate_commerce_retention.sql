-- Explicitly approved activation after retention migration, webhook deployment
-- and current dry-run review. No provider secrets are stored in cron SQL.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('zenplay-commerce-retention','17 3 * * *',
  $job$select public.run_commerce_retention(false);
  delete from cron.job_run_details where jobid=(select jobid from cron.job where jobname='zenplay-commerce-retention')
    and end_time<now()-interval '30 days';$job$);
