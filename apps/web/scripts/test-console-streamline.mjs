// Synthetic API interception only. Never use a real account session or live mutations.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const { chromium }=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const web=process.env.CONSOLE_WEB_URL||'http://127.0.0.1:5178';
const api=process.env.CONSOLE_API_URL || 'http://127.0.0.1:6061/api/v1';
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000}});
await context.addInitScript(api=>localStorage.setItem(`socketfi_dev_portal_access_token:${encodeURIComponent(api)}`,'synthetic-ui-fixture'),api);
const account={id:'fixture-account',email:'developer@example.test',fullName:'Console Reviewer',companyName:'Example Labs',onboardingComplete:true,status:'ACTIVE'};
let project={id:'fixture-project',name:'Example application',identifier:'example-application',status:'live',description:'',domains:'https://app.example.test, https://elsewhere.test',clientId:'fixture-client',secretLast4:'demo',paymaster:'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF',createdAt:'2026-12-29T12:00:00Z',networks:['TESTNET']};
let mainnetDraft=null,approved=false,serverPublic=false,dnsFail=false;
let review=null,analyticsFail=false,saveFail=false,tenantStatus=null,empty=false,authenticated=true;
let calls=[];const errors=[];
const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000);
const json=(route,data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(status===200?{success:true,data}:{success:false,error:{message:data}})});
await context.route('**/*',async route=>{
 const u=new URL(route.request().url());
 if(u.href.startsWith(api)){
  const path=u.pathname.slice('/api/v1'.length);calls.push([route.request().method(),path]);
  if(path==='/environment')return json(route,{sandbox:false,networks:['TESTNET'],emailCapture:false});
  if(path==='/auth/send-otp')return json(route,{});
  if(path==='/auth/verify-otp')return json(route,{accessToken:'synthetic-ui-session',refreshToken:'synthetic-ui-refresh',account:{...account,onboardingComplete:false}});
  if(path==='/auth/me')return json(route,authenticated?{account}:'Session expired',authenticated?200:401);
  if(path==='/projects')return json(route,{projects:empty?[]:[project]});
  if(path==='/projects/fixture-project/tenants')return json(route,tenantData());
  if(path==='/projects/fixture-project/production-draft'){
   const {expectedRevision,...config}=route.request().postDataJSON();assert.equal(config.network,'PUBLIC');assert.equal(expectedRevision,mainnetDraft?.revision||0);
   mainnetDraft={id:'fixture-draft',network:'PUBLIC',config,state:{status:'draft',domainVerification:{status:'pending',dns:{name:'_socketfi.example.test',value:'socketfi-console=synthetic-dns-fixture',expiresAt:Date.now()+86400000}}},revision:mainnetDraft?mainnetDraft.revision+1:0};return json(route,mainnetDraft);
  }
  if(path==='/projects/fixture-project/production-domain/verify'){if(dnsFail)return json(route,'The TXT record does not match this configuration.',400);mainnetDraft={...mainnetDraft,revision:mainnetDraft.revision+1,state:{...mainnetDraft.state,domainVerification:{...mainnetDraft.state.domainVerification,status:'verified',verifiedAt:Date.now()}}};return json(route,mainnetDraft);}
  if(path==='/projects/fixture-project/production-access'){review='pending';return json(route,tenantData());}
  if(path==='/projects/fixture-project/analytics'){
   if(analyticsFail)return json(route,'Activity is temporarily unavailable.',503);
   const days=Number(u.searchParams.get('days'));const network=u.searchParams.get('network');const start=Date.parse('2026-12-30T00:00:00Z')-(days-1)*86400000;
   const series=Array.from({length:days},(_,i)=>({date:new Date(start+i*86400000).toISOString().slice(0,10),setupRequests:network==='TESTNET'?i%5:0,readyWallets:network==='TESTNET'?Math.max(0,i%5-1):0,sponsoredRequests:network==='TESTNET'?i%7:0}));
   const totals=series.reduce((a,r)=>({setupRequests:a.setupRequests+r.setupRequests,readyWallets:a.readyWallets+r.readyWallets,sponsoredRequests:a.sponsoredRequests+r.sponsoredRequests}),{setupRequests:0,readyWallets:0,sponsoredRequests:0});
   return json(route,{projectId:project.id,network,days,series,totals,asOf:'2026-12-30T08:00:00Z',fees:{status:'unavailable',totalStroops:null},httpRequests:{status:'unavailable',total:null}});
  }
  if(path==='/projects/fixture-project' && route.request().method()==='PATCH'){
   if(saveFail)return json(route,'Could not save changes.',503);
   const patch=route.request().postDataJSON();if(Array.isArray(patch.domains))patch.domains=patch.domains.join(', ');project={...project,...patch};return json(route,{project});
  }
  if(path==='/auth/register')return json(route,{account:{...account,...route.request().postDataJSON()}});
  throw Error('Unexpected API call: '+path);
 }
 if(u.origin===web)return route.continue();
 return route.abort();
});
const folder='/tmp/socketfi-console-mainnet-domain';await mkdir(folder,{recursive:true});
async function capture(name){await page.evaluate(()=>window.scrollTo(0,0));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');await page.screenshot({path:`${folder}/${name}.png`,fullPage:true,animations:'disabled'});}
async function select(label,value){await page.getByRole('combobox',{name:label,exact:true}).click();await page.getByRole('option',{name:value,exact:true}).click();}
function tenantData(){return {sandbox:false,networks:approved?['TESTNET','PUBLIC']:['TESTNET'],availableNetworks:serverPublic?['TESTNET','PUBLIC']:['TESTNET'],productionRequest:review?{status:review}:null,tenants:[...(tenantStatus?[{id:'fixture-tenant',network:'TESTNET',config:{rpId:'example.test',origins:['https://app.example.test'],authority:project.paymaster},state:{status:tenantStatus,id:'ab'.repeat(32),factory:'C-EXAMPLE'},updatedAt:'2026-12-30T08:00:00Z'}]:[]),...(mainnetDraft?[mainnetDraft]:[])]};}
const tabs=()=>page.getByRole('navigation',{name:'Project sections'});
async function tab(name){await tabs().getByRole('link',{name,exact:true}).click();}
async function sidebarCheck(width,height){
 await page.setViewportSize({width,height});await page.evaluate(()=>window.scrollTo(0,0));
 if(width<1024)await page.getByRole('button',{name:'Open navigation',exact:true}).click();
 const sidebar=page.getByRole('complementary',{name:'Console navigation'});
 await page.waitForFunction(()=>Math.abs(document.getElementById('console-navigation').getBoundingClientRect().x)<1);
 for(const name of ['Documentation','Support','Sign out']){
  const item=sidebar.getByRole(name==='Sign out'?'button':'link',{name,exact:true});
  const bounds=await item.boundingBox();assert.ok(bounds && bounds.y>=0 && bounds.y+bounds.height<=height+1,`${name} clipped at ${width}x${height}`);
  assert.ok(await item.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),`${name} obscured at ${width}x${height}`);
 }
 await capture(`sidebar-${width}x${height}`);
 const settings=sidebar.getByRole('link',{name:'Account settings',exact:true});await settings.focus();await settings.scrollIntoViewIfNeeded();
 const r=await settings.boundingBox();assert.ok(r.y+r.height<height,'Scrolled navigation item remains clipped');
 if(width<1024){await sidebar.getByRole('button',{name:'Sign out',exact:true}).focus();await page.keyboard.press('Tab');assert.ok(await sidebar.evaluate(el=>el.contains(document.activeElement)),'Mobile focus escaped sidebar');await page.keyboard.press('Escape');await page.getByRole('button',{name:'Open navigation',exact:true}).waitFor();}
}
let stage='overview';
try{
 await page.goto(web+'/projects/fixture-project');await page.getByRole('heading',{name:'Network activity'}).waitFor();
 assert.equal(await tabs().getByRole('link').count(),4);assert.equal(await page.getByRole('group',{name:'Domain network'}).count(),0);assert.equal(await page.getByRole('button',{name:'Mainnet',exact:true}).count(),0);
 assert.equal(await page.locator('[aria-label="Project overview"]').locator('button,a').count(),0);await capture('overview-desktop');
 await tab('Credentials');await page.getByRole('heading',{name:'Client credentials'}).waitFor();assert.equal(await page.getByRole('button',{name:'Mainnet',exact:true}).count(),0);
 stage='domains';await tab('Domains & origins');await page.getByRole('heading',{name:'Configure your passkey domain'}).waitFor();assert.equal(await page.getByRole('combobox',{name:'Sign-in experience'}).count(),0);
 await page.getByLabel('Passkey domain (RP ID)',{exact:true}).fill('example.test');await page.getByRole('button',{name:'Use matching app origins'}).click();assert.equal(await page.getByLabel('Passkey origins',{exact:true}).inputValue(),'https://app.example.test');
 await page.getByRole('button',{name:'Mainnet',exact:true}).click();await page.getByRole('dialog').waitFor();await page.getByRole('dialog').getByRole('button',{name:'Discard changes',exact:true}).click();
 await page.getByRole('heading',{name:'Mainnet passkey domain'}).waitFor();assert.equal(await tabs().getByRole('link').count(),4);assert.equal(await page.getByRole('switch',{name:'Use localhost'}).count(),0);
 await page.getByLabel('Passkey domain (RP ID)',{exact:true}).fill('example.test');await page.getByLabel('Passkey origins',{exact:true}).fill('https://main.example.test');await page.getByRole('button',{name:'Continue to domain verification'}).click();await page.getByRole('heading',{name:'Verify your domain',exact:true}).waitFor();await page.getByRole('button',{name:'Dismiss notification'}).click();assert.equal(await page.getByLabel('Passkey domain (RP ID)',{exact:true}).count(),0);await capture('mainnet-dns-desktop');
 stage='dns-retry';dnsFail=true;await page.getByRole('button',{name:'Verify domain',exact:true}).click();await page.getByRole('alert').waitFor();assert.equal(await page.getByRole('heading',{name:'Domain ownership verified'}).count(),0);await page.getByRole('button',{name:'Dismiss notification'}).click();dnsFail=false;await page.getByRole('button',{name:'Verify domain',exact:true}).click();await page.getByRole('heading',{name:'Domain ownership verified',exact:true}).waitFor();await page.getByRole('button',{name:'Dismiss notification'}).click();await page.getByRole('heading',{name:'Provision Mainnet access',exact:true}).waitFor();await capture('mainnet-verified-desktop');
 stage='provisioning';await page.getByRole('button',{name:'Request Mainnet provisioning',exact:true}).click();await page.getByRole('heading',{name:'Mainnet access provisioning',exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'Request Mainnet provisioning'}).count(),0);await page.getByRole('button',{name:'Dismiss notification'}).click();await page.reload();await page.getByRole('heading',{name:'Domain ownership verified',exact:true}).waitFor();
 await page.getByRole('button',{name:'Edit configuration',exact:true}).click();assert.equal(await page.getByLabel('Passkey origins',{exact:true}).inputValue(),'https://main.example.test');await page.getByLabel('Passkey origins',{exact:true}).fill('https://new.example.test');await page.getByRole('button',{name:'Continue to domain verification'}).click();await page.getByRole('heading',{name:'Verify your domain',exact:true}).waitFor();assert.equal(await page.getByRole('heading',{name:'Domain ownership verified'}).count(),0);await page.getByRole('button',{name:'Dismiss notification'}).click();
 stage='legacy-draft';mainnetDraft.state={status:'draft'};await page.reload();await page.getByRole('heading',{name:'Generate a domain verification record'}).waitFor();await page.getByRole('button',{name:'Generate new record'}).click();await page.getByRole('heading',{name:'Verify your domain',exact:true}).waitFor();await page.getByRole('button',{name:'Dismiss notification'}).click();
 stage='expired-dns';mainnetDraft.state.domainVerification.dns.expiresAt=Date.now()-1000;await page.reload();await page.getByRole('heading',{name:'Generate a domain verification record'}).waitFor();await page.getByRole('button',{name:'Generate new record'}).click();await page.getByRole('heading',{name:'Verify your domain',exact:true}).waitFor();await page.getByRole('button',{name:'Dismiss notification'}).click();
 stage='responsive';for(const width of [1440,390,320]){await page.setViewportSize({width,height:width===1440?1000:844});await capture(`mainnet-dns-${width}`);}
 await page.getByRole('button',{name:'Verify domain',exact:true}).click();await page.getByRole('heading',{name:'Domain ownership verified',exact:true}).waitFor();await page.getByRole('button',{name:'Dismiss notification'}).click();await capture('mainnet-provisioning-320');
 stage='activation-boundary';approved=true;project.networks=['TESTNET','PUBLIC'];await page.reload();await page.getByRole('heading',{name:'Mainnet access provisioned'}).waitFor();assert.ok(await page.getByRole('button',{name:'Continue to registration'}).isDisabled());
 await page.getByRole('button',{name:'Testnet',exact:true}).click();await page.getByRole('heading',{name:'Configure your passkey domain'}).waitFor();assert.equal(await page.getByLabel('Passkey domain (RP ID)',{exact:true}).inputValue(),'');
 stage='standalone-navigation';await page.goto(web+'/domains?project=fixture-project');await page.getByRole('heading',{name:'Configure your passkey domain'}).waitFor();await page.getByLabel('Passkey domain (RP ID)',{exact:true}).fill('unsaved.example.test');await page.getByRole('button',{name:'Testnet',exact:true}).click();assert.equal(await page.getByRole('dialog').count(),0);await page.getByRole('button',{name:'Mainnet',exact:true}).click();await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'Keep editing'}).click();assert.equal(await page.getByLabel('Passkey domain (RP ID)',{exact:true}).inputValue(),'unsaved.example.test');await page.getByRole('button',{name:'Mainnet',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Discard changes',exact:true}).click();await page.getByRole('heading',{name:'Domain ownership verified',exact:true}).waitFor();
 stage='sidebar';await page.goto(web+'/projects/fixture-project');await page.getByRole('heading',{name:'Network activity'}).waitFor();for(const [width,height] of [[1440,600],[1024,400],[390,600],[320,568],[844,390]])await sidebarCheck(width,height);
 assert.deepEqual(errors,[]);assert.ok(!calls.some(([,path])=>/resume|rotate|paymaster/.test(path)));console.log('PASS: domain-only network selector; no hosted dropdown; shared credentials; Mainnet configure/DNS/verification/provisioning; mismatch/retry/expiry/legacy drafts; edits invalidate proof; registration remains gated; mobile/footer layouts. Intercepted fixtures only.');
}catch(e){await page.screenshot({path:`${folder}/failure.png`,fullPage:true});console.error('FAILED',stage,e.message);process.exitCode=1;}finally{await browser.close();}
