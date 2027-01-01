// Synthetic responses only. Never signs, verifies real DNS, or submits to a chain.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const web=process.env.CONSOLE_WEB_URL||'http://127.0.0.1:5178';
const api=process.env.CONSOLE_API_URL||'http://127.0.0.1:6061/api/v1';
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000}});
await context.addInitScript(api=>localStorage.setItem(`socketfi_dev_portal_access_token:${encodeURIComponent(api)}`,'synthetic-domain-fixture'),api);
const account={id:'fixture-account',email:'dev@example.test',fullName:'Developer',companyName:'Example',onboardingComplete:true,status:'ACTIVE'};
const project={id:'fixture-project',name:'Example application',identifier:'example-application',status:'live',domains:'https://app.example.test',clientId:'fixture-client',paymaster:'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF',createdAt:'2026-12-29T12:00:00Z',networks:['TESTNET','PUBLIC']};
function tenant(network){const config=network==='TESTNET'?{network,rpId:'localhost',origins:['http://localhost:5173'],authority:project.paymaster,localDevelopment:true}:{network,rpId:'old.example.test',origins:['https://old.example.test'],authority:project.paymaster};return{id:network,network,config,revision:3,state:{id:(network==='TESTNET'?'ab':'cd').repeat(32),factory:'C'+'A'.repeat(55),status:'active',revision:10,onChain:{version:1,revision:'1'},config},updatedAt:new Date().toISOString()};}
const tenants={TESTNET:tenant('TESTNET'),PUBLIC:tenant('PUBLIC')};let confirm=false,dnsFail=false;const calls=[],errors=[];
const page=await context.newPage();page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
const json=(route,data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(status===200?{success:true,data}:{success:false,error:{message:data}})});
await context.route('**/*',async route=>{
 const u=new URL(route.request().url());
 if(u.href.startsWith(api)){
  const path=u.pathname.slice('/api/v1'.length);calls.push(path);
  if(path==='/environment')return json(route,{sandbox:false,networks:['TESTNET','PUBLIC'],emailCapture:false});
  if(path==='/auth/me')return json(route,{account});
  if(path==='/projects')return json(route,{projects:[project]});
  if(path==='/projects/fixture-project/tenants')return json(route,{sandbox:false,networks:['TESTNET','PUBLIC'],availableNetworks:['TESTNET','PUBLIC'],tenants:Object.values(tenants)});
  const match=path.match(/^\/projects\/fixture-project\/tenants\/(TESTNET|PUBLIC)\/(.*)$/);
  if(match){const row=tenants[match[1]],action=match[2];
   if(action==='policy'){const body=route.request().postDataJSON();assert.equal(body.expectedRevision,row.revision);assert.equal(body.config.network,row.network);assert.equal(body.config.authority,project.paymaster);row.state.change={action:'policy',status:'pending_domain',config:body.config,dns:{name:'_socketfi.'+body.config.rpId,value:'socketfi-fixture-verification',expiresAt:Date.now()+86400000}};}
   else if(action==='verify-policy'){assert.equal(route.request().postDataJSON().expectedRevision,row.revision);if(dnsFail)return json(route,'The required DNS TXT record was not found.',409);row.state.change={...row.state.change,status:'verified',dns:undefined};}
   else if(action==='request-reactivation'){assert.equal(route.request().postDataJSON().expectedRevision,row.revision);row.state.change.status=row.state.change.selfService?'submitted':'requested';}
   else if(action==='refresh' && confirm){row.config=row.state.change.config;row.state={...row.state,config:row.config,onChain:{version:2,revision:'2'},change:{...row.state.change,status:'confirmed',transactionHash:'ef'.repeat(32)}};}
   else if(action!=='refresh')throw Error('Unexpected action '+action);
   row.revision++;row.state.revision++;return json(route,row);
  }
  throw Error('Unexpected API call: '+path);
 }
 if(u.origin===web)return route.continue();return route.abort();
});
const folder='/tmp/socketfi-console-domain-update';await mkdir(folder,{recursive:true});
async function capture(name){await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(200);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow: '+name);await page.screenshot({path:`${folder}/${name}.png`,fullPage:true,animations:'disabled'});}
async function dismiss(){const b=page.getByRole('button',{name:'Dismiss notification',exact:true});if(await b.count())await b.click();}
try{
 await page.goto(web+'/projects/fixture-project?view=domains&network=TESTNET');
 await page.getByRole('button',{name:'Update domain',exact:true}).click();
 await page.getByRole('switch',{name:'Use localhost'}).press("Space");
 await page.getByLabel('Passkey domain (RP ID)',{exact:true}).fill('example.test');
 await page.getByLabel('Passkey origins',{exact:true}).fill('https://app.example.test');
 assert.equal(await page.getByRole('combobox',{name:'Account deployment',exact:true}).count(),0);
 await capture('01-desktop-edit');
 await page.getByRole('button',{name:'Save domain update',exact:true}).click();await dismiss();
 await page.getByRole('heading',{name:'Verify the new domain',exact:true}).waitFor();assert.equal(tenants.TESTNET.config.rpId,'localhost');
 await capture('02-desktop-verify');
 dnsFail=true;await page.getByRole('button',{name:'Verify new domain',exact:true}).click();await page.getByRole('alert',{name:'Notification'}).waitFor();
 await page.getByRole('button',{name:'Edit update',exact:true}).click();assert.equal(await page.getByRole('alert',{name:'Notification'}).count(),0);
 await page.getByRole('button',{name:'Cancel update',exact:true}).click();dnsFail=false;
 await page.getByRole('button',{name:'Verify new domain',exact:true}).click();await dismiss();
 await page.getByRole('button',{name:'Request reactivation',exact:true}).click();await dismiss();
 await page.getByRole('heading',{name:'Reactivation requested',exact:true}).waitFor();assert.equal(tenants.TESTNET.config.rpId,'localhost');
 assert.equal(await page.getByRole('button',{name:'Edit update',exact:true}).count(),0);
 await capture('03-desktop-requested');
 await page.reload();await page.getByRole('heading',{name:'Reactivation requested',exact:true}).waitFor();
 confirm=true;await page.getByRole('button',{name:'Refresh status',exact:true}).click();await dismiss();
 await page.getByRole('heading',{name:'Domain update confirmed',exact:true}).waitFor();assert.equal(tenants.TESTNET.config.rpId,'example.test');await capture('04-desktop-confirmed');
 confirm=false;await page.getByRole('button',{name:'Mainnet',exact:true}).click();await page.getByRole('button',{name:'Update domain',exact:true}).click();
 await page.getByLabel('Passkey domain (RP ID)',{exact:true}).fill('main.example.test');await page.getByLabel('Passkey origins',{exact:true}).fill('https://main.example.test');
 assert.equal(await page.getByRole('switch',{name:'Use localhost'}).count(),0);
 await page.setViewportSize({width:390,height:844});await capture('05-mobile-edit');
 await page.getByRole('button',{name:'Save domain update',exact:true}).click();await dismiss();await page.getByRole('heading',{name:'Verify the new domain',exact:true}).waitFor();await capture('06-mobile-verify');
 await page.getByRole('button',{name:'Verify new domain',exact:true}).click();await dismiss();await page.getByRole('button',{name:'Request reactivation',exact:true}).click();await dismiss();
 await page.setViewportSize({width:320,height:640});await capture('07-compact-requested');assert.equal(tenants.PUBLIC.config.rpId,'old.example.test');
 assert.equal(calls.filter(p=>p.endsWith('/request-reactivation')).length,2);assert.equal(errors.length,0,errors.join('\n'));
 tenants.TESTNET=tenant('TESTNET');
 tenants.TESTNET.state.change={action:'policy',status:'requested',selfService:true,config:{...tenants.TESTNET.config,origins:['http://localhost:5180']}};
 confirm=false;
 await page.goto(web+'/projects/fixture-project?view=domains&network=TESTNET');
 await page.getByRole('heading',{name:'Ready to activate update',exact:true}).waitFor();
 assert.equal(await page.getByText('Awaiting SocketFi authorization.',{exact:false}).count(),0);
 for(const [width,height] of [[1440,1000],[390,844],[320,640]]){await page.setViewportSize({width,height});await capture('08-localhost-ready-'+width);}
 await page.getByRole('button',{name:'Activate update',exact:true}).click();await dismiss();
 await page.getByRole('heading',{name:'Confirming domain update',exact:true}).waitFor();
 assert.deepEqual(tenants.TESTNET.config.origins,['http://localhost:5173']);
 assert.equal(await page.getByRole('button',{name:'Activate update',exact:true}).count(),0);
 await page.reload();await page.getByRole('heading',{name:'Confirming domain update',exact:true}).waitFor();
 confirm=true;await page.getByRole('button',{name:'Refresh status',exact:true}).click();await dismiss();
 await page.getByRole('heading',{name:'Domain update confirmed',exact:true}).waitFor();
 assert.deepEqual(tenants.TESTNET.config.origins,['http://localhost:5180']);await capture('09-localhost-confirmed');
 tenants.TESTNET=tenant('TESTNET');
 tenants.TESTNET.state.change={action:'policy',status:'verified',selfService:true,config:{network:'TESTNET',rpId:'merchant.com',origins:['https://merchant.com'],authority:project.paymaster}};
 confirm=false;await page.reload();await page.getByRole('heading',{name:'Ready to activate update',exact:true}).waitFor();
 await page.getByRole('button',{name:'Activate update',exact:true}).click();await dismiss();
 await page.getByRole('heading',{name:'Confirming domain update',exact:true}).waitFor();
 assert.equal(tenants.TESTNET.config.rpId,'localhost');
 confirm=true;await page.getByRole('button',{name:'Refresh status',exact:true}).click();await dismiss();
 await page.getByRole('heading',{name:'Domain update confirmed',exact:true}).waitFor();assert.equal(tenants.TESTNET.config.rpId,'merchant.com');
 await capture('10-business-domain-confirmed');
 assert.equal(calls.filter(p=>p.endsWith('/request-reactivation')).length,4);assert.equal(errors.length,0,errors.join('\n'));
 console.log('PASS: TESTNET and MAINNET domain updates, DNS feedback, active config preservation, pending reload, localhost self-service submission/confirmation, desktop/mobile/compact layouts.');
}finally{await browser.close();}
