// Isolated storage and upstream fixtures; no external traffic or credentials.
import test from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../dist/src/config/prisma.js';
import { env } from '../dist/src/config/env.js';
import { updateTenantPolicy, tenantAction } from '../dist/src/services/tenant-console.service.js';
const authority='GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';
const factory='C'+'A'.repeat(55),tenantId='ab'.repeat(32);
function fixture(t,network='TESTNET') {
 const active=network==='TESTNET'?{network,rpId:'localhost',origins:['http://localhost:5173'],authority,localDevelopment:true}:{network,rpId:'old.example.test',origins:['https://old.example.test'],authority};
 const proposed={network,rpId:'example.test',origins:['https://app.example.test'],authority};
 let row={id:'row',projectId:'project',clientId:'client',network,tenantId,config:active,revision:3,state:{id:tenantId,network,factory,status:'active',config:active,revision:10,onChain:{version:1,revision:'1'}},updatedAt:new Date()};
 let response=null,calls=[];
 const intercept=(obj,key,fn)=>{const original=obj[key];obj[key]=fn;t.after(()=>obj[key]=original);};
 intercept(prisma.project,'findFirst',async({where})=>where.id==='project' && where.accountId==='owner'?{credentials:[{clientId:'client'}],tenantNetworks:['TESTNET','PUBLIC']}:null);
 intercept(prisma.projectTenant,'findFirst',async({where})=>where.id==='row' && where.projectId==='project'?structuredClone(row):null);
 intercept(prisma.projectTenant,'findUniqueOrThrow',async()=>structuredClone(row));
 intercept(prisma.projectTenant,'updateMany',async({where,data})=>{if(where.revision!==row.revision)return{count:0};row={...row,...data,revision:row.revision+1};return{count:1};});
 const old=env.SOCKETFI_PROJECT_CONTROL_PLANE_KEY;env.SOCKETFI_PROJECT_CONTROL_PLANE_KEY='synthetic-console-policy-test-key';t.after(()=>env.SOCKETFI_PROJECT_CONTROL_PLANE_KEY=old);
 t.mock.method(globalThis,'fetch',async(url,init)=>{calls.push({url:String(url),body:JSON.parse(init.body)});return new Response(JSON.stringify({success:true,data:response}),{status:200,headers:{'Content-Type':'application/json'}});});
 return{active,proposed,row:()=>row,calls,setResponse:value=>response=value,setRow:value=>row=value};
}
for(const network of ['TESTNET','PUBLIC']) test(`${network}: domain proposal preserves active config until confirmed, refresh resumes safely`,async t=>{
 const f=fixture(t,network),original=f.row().state;
 const pending={...original,revision:11,change:{action:'policy',status:'pending_domain',config:f.proposed,dns:{name:'_socketfi.example.test',value:'fixture-dns',expiresAt:Date.now()+86400000}}};
 f.setResponse(pending);
 await updateTenantPolicy('owner','project','row',{config:f.proposed,expectedRevision:3});
 assert.deepEqual(f.row().config,f.active);assert.deepEqual(f.calls[0].body,{config:f.proposed,expectedRevision:10});
 f.setResponse({...pending,revision:12,change:{...pending.change,status:'verified',dns:undefined}});
 await tenantAction('owner','project','row','verify-policy',{expectedRevision:f.row().revision});assert.equal(f.calls.at(-1).body.expectedRevision,11);
 f.setResponse({...pending,revision:13,change:{action:'policy',status:'requested',config:f.proposed}});
 await tenantAction('owner','project','row','request-reactivation',{expectedRevision:f.row().revision});assert.deepEqual(f.row().config,f.active);
 f.setResponse({...pending,config:f.proposed,revision:15,onChain:{version:2,revision:'2'},change:{action:'policy',status:'confirmed',config:f.proposed,transactionHash:'cd'.repeat(32)}});
 await tenantAction('owner','project','row','refresh');assert.deepEqual(f.row().config,f.proposed);assert.equal(f.row().state.onChain.version,2);
});
test('domain updates reject foreign projects, stale revisions, network and authority changes before upstream calls',async t=>{
 const f=fixture(t);
 for(const [owner,project,id,input] of [
 ['foreign','project','row',{config:f.proposed,expectedRevision:3}],['owner','foreign','row',{config:f.proposed,expectedRevision:3}],
 ['owner','project','foreign',{config:f.proposed,expectedRevision:3}],['owner','project','row',{config:f.proposed,expectedRevision:2}],
 ['owner','project','row',{config:{...f.proposed,network:'PUBLIC'},expectedRevision:3}],
 ['owner','project','row',{config:{...f.proposed,authority:'G'+'B'.repeat(55)},expectedRevision:3}],
 ['owner','project','row',{config:f.active,expectedRevision:3}],
 ]) await assert.rejects(updateTenantPolicy(owner,project,id,input));
 assert.equal(f.calls.length,0);
});
test('unconfirmed, mismatched and non-advancing policy responses never replace active config',async t=>{
 const f=fixture(t),old=f.row().state;
 const valid={...old,config:f.proposed,revision:15,onChain:{version:2,revision:'2'},change:{action:'policy',status:'confirmed',config:f.proposed}};
 for(const patch of [
 {change:{...valid.change,status:'submitted'}},{onChain:{version:1,revision:'2'}},{onChain:{version:2,revision:'1'}},
 {change:{...valid.change,config:f.active}},{network:'PUBLIC'},{id:'ef'.repeat(32)},{factory:'C'+'B'.repeat(55)},{revision:9},
 ]) {f.setResponse({...valid,...patch});await assert.rejects(tenantAction('owner','project','row','refresh'));assert.deepEqual(f.row().config,f.active);}
 f.setRow({...f.row(),state:{...old,change:{action:'policy',status:'requested',config:{...f.proposed,origins:['https://another.example.test']}}}});
 f.setResponse(valid);await assert.rejects(tenantAction('owner','project','row','refresh'),{statusCode:409});
});
test('a timeout does not retry the policy mutation; refresh can retrieve its saved proposal',async t=>{
 const f=fixture(t),pending={...f.row().state,revision:11,change:{action:'policy',status:'pending_domain',config:f.proposed}};
 let calls=0;t.mock.method(globalThis,'fetch',async()=>{calls++;throw Error('fixture timeout');});
 await assert.rejects(updateTenantPolicy('owner','project','row',{config:f.proposed,expectedRevision:3}),{statusCode:504});
 assert.equal(calls,1);assert.deepEqual(f.row().config,f.active);
 t.mock.method(globalThis,'fetch',async()=>new Response(JSON.stringify({success:true,data:pending})));
 await tenantAction('owner','project','row','refresh');assert.equal(f.row().state.change.status,'pending_domain');assert.deepEqual(f.row().config,f.active);
});

test('stale browser approval cannot request a newer proposal from another tab',async t=>{
 const f=fixture(t);for(const action of ['verify-policy','request-reactivation']){
  await assert.rejects(tenantAction('owner','project','row',action,{expectedRevision:2}),{statusCode:409});
  await assert.rejects(tenantAction('owner','project','row',action),{statusCode:409});
 }assert.equal(f.calls.length,0);
});

test('localhost self-service survives the console bridge through preparation, submission and confirmation',async t=>{
 const f=fixture(t),old=f.row().state;
 const config={...f.active,origins:['http://localhost:5180']};
 for(const status of ['requested','preparing','submitted']) {
  const state={...old,revision:f.row().state.revision+1,change:{action:'policy',status,selfService:true,config}};
  f.setResponse(state);
  await tenantAction('owner','project','row',status==='requested'?'refresh':'request-reactivation',{expectedRevision:f.row().revision});
  assert.equal(f.row().state.change.selfService,true);
  assert.equal(f.row().state.change.status,status);
  assert.deepEqual(f.row().config,f.active);
 }
 f.setResponse({...old,config,revision:f.row().state.revision+1,onChain:{version:2,revision:'2'},change:{action:'policy',status:'confirmed',selfService:true,config}});
 await tenantAction('owner','project','row','refresh');
 assert.deepEqual(f.row().config,config);
 assert.equal(f.row().state.change.selfService,true);
});
