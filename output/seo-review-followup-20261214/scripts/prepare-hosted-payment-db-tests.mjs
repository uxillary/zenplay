// Executes the existing pgTAP assertions in a rollback-only subtransaction.
// This uses hosted PostgreSQL directly when the CLI's Docker pg_prove runner is unavailable.
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { assertPaymentTestTarget } from './payment-test-environment.mjs'

function statements(sql) {
  const result=[];let start=0,quote=null,dollar=null,line=false,block=false
  for(let i=0;i<sql.length;i++) {
    if(line){if(sql[i]==='\n')line=false;continue}
    if(block){if(sql.slice(i,i+2)==='*/'){block=false;i++}continue}
    if(dollar){if(sql.startsWith(dollar,i)){i+=dollar.length-1;dollar=null}continue}
    if(quote){if(sql[i]===quote){if(sql[i+1]===quote)i++;else quote=null}continue}
    if(sql.slice(i,i+2)==='--'){line=true;i++;continue}
    if(sql.slice(i,i+2)==='/*'){block=true;i++;continue}
    if(sql[i]==="'"||sql[i]==='"'){quote=sql[i];continue}
    const tag=sql.slice(i).match(/^\$[a-zA-Z_0-9]*\$/)?.[0]
    if(tag){dollar=tag;i+=tag.length-1;continue}
    if(sql[i]===';'){result.push(sql.slice(start,i));start=i+1}
  }
  if(quote||dollar||block)throw Error('Unterminated SQL in a test fixture')
  if(sql.slice(start).trim())result.push(sql.slice(start))
  return result.map(s=>s.replace(/^(?:\s|--[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)*/,'').trim()).filter(Boolean)
}
assertPaymentTestTarget(JSON.parse(await readFile('planning/zenplay-2/payment-verification-target.json','utf8')))
const output='node_modules/.cache/zp11-payment-db-tests'
await mkdir(output,{recursive:true})
const retentionInstalled=process.argv.includes('--retention-installed')
const retention=process.argv.includes('--retention')||retentionInstalled
for(const name of retention?['payment_retention']:['support_payment_ledger_rls','commercial_foundations']) {
  const sql=await readFile(`supabase/tests/${name}.test.sql`,'utf8')
  const body=statements(sql).filter(s=>!['begin','rollback'].includes(s.toLowerCase())).map(s=>/^select\b/i.test(s)?`insert into pg_temp.zp11_tap_lines select value::text from (${s}) as result(value);`:s+';').join('\n')
  const wrapped=`begin;
set local search_path = public, extensions;
create temp table zp11_report(payload jsonb);
do $zp11_runner$
declare
  lines text[];
  before_profiles text;
  before_auth text;
  before_payments text;
  before_events text;
  profiles_preserved boolean;
  accounts_preserved boolean;
  payments_preserved boolean;
  events_preserved boolean;
begin
  select md5(coalesce(string_agg(p::text,'' order by id),'')) into before_profiles from public.private_profiles p;
  select md5(coalesce(string_agg(u::text,'' order by id),'')) into before_auth from auth.users u;
  select md5(coalesce(string_agg(p::text,'' order by id),'')) into before_payments from public.support_payments p;
  select md5(coalesce(string_agg(e::text,'' order by id),'')) into before_events from public.support_payment_events e;
  begin
    create temp table zp11_tap_lines(line text);
    grant insert, select on pg_temp.zp11_tap_lines to service_role, authenticated, anon;
    ${retention&&!retentionInstalled?await readFile('supabase/migrations/20261212090000_payment_retention.sql','utf8'):''}
    ${retention?await readFile('supabase/migrations/20261212093000_preserve_retention_subject_reviews.sql','utf8'):''}
    ${retentionInstalled?'delete from public.commerce_retention_runs;':''}
    ${body}
    lines := array(select line from pg_temp.zp11_tap_lines);
    raise exception using errcode='ZP011', message='roll back verification fixtures';
  exception
    when sqlstate 'ZP011' then null;
    when others then lines := array['not ok - SQL error ' || sqlstate || ': ' || sqlerrm];
  end;
  select before_profiles = md5(coalesce(string_agg(p::text,'' order by id),'')) into profiles_preserved from public.private_profiles p;
  select before_auth = md5(coalesce(string_agg(u::text,'' order by id),'')) into accounts_preserved from auth.users u;
  select before_payments = md5(coalesce(string_agg(p::text,'' order by id),'')) into payments_preserved from public.support_payments p;
  select before_events = md5(coalesce(string_agg(e::text,'' order by id),'')) into events_preserved from public.support_payment_events e;
  insert into pg_temp.zp11_report values(jsonb_build_object('suite','${name}','tap',lines,'fixturesRolledBack',true,'profilesPreserved',profiles_preserved,'accountsPreserved',accounts_preserved,'paymentsPreserved',payments_preserved,'eventsPreserved',events_preserved));
end
$zp11_runner$;
commit;
select payload as report from pg_temp.zp11_report;
`
  await writeFile(`${output}/${name}.sql`,wrapped)
}
console.log('Prepared hosted pgTAP wrappers; all schema/fixture changes roll back before reporting.')
