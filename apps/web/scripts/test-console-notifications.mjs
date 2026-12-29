// Browser regression with synthetic intercepted API responses only. No live account or contract actions.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const web=process.env.CONSOLE_TEST_URL || 'http://127.0.0.1:5177', api=process.env.CONSOLE_TEST_API || 'http://127.0.0.1:6061/api/v1';
const project={id:'fixture-project',name:'Example project',identifier:'example-project',status:'live',domains:'http://localhost:5173',paymaster:'G'+'A'.repeat(55),createdAt:'2026-12-29T00:00:00Z',clientId:'fixture-client',managedProvisioningAvailable:true};
let active=true, fail=false, fields=false, refreshes=0, phase="active", activationMode="unknown", activationCalls=0;
const tenant=()=>({id:'fixture-tenant',network:'TESTNET',config:{rpId:'localhost',localDevelopment:true,origins:['http://localhost:5173'],authority:project.paymaster},state:{status:phase,id:'a'.repeat(64),factory:'C'+'B'.repeat(55)},stale:false});
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000},permissions:['clipboard-read','clipboard-write']});
await context.addInitScript(api=>localStorage.setItem(`socketfi_dev_portal_access_token:${encodeURIComponent(api)}`,'synthetic-browser-fixture'),api);
await context.route('**/*',async route=>{
 const req=route.request(),u=new URL(req.url());
 if(u.origin===new URL(api).origin){
  const path=u.pathname.replace('/api/v1','');let data;
  const response=(status,body)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
  if(path==='/environment')data={sandbox:false,networks:['TESTNET']};
  else if(path==='/auth/me')data={account:{id:'fixture-owner',email:'developer@example.test',fullName:'Example Developer',companyName:'Example Studio',onboardingComplete:true}};
  else if(path==='/projects')data={projects:[project]};
  else if(path==='/projects/fixture-project/tenants' && req.method()==='GET')data={sandbox:false,networks:['TESTNET'],availableNetworks:['TESTNET'],tenants:active?[tenant()]:[]};
  else if(path.endsWith('/activate')){activationCalls++;phase='submitted';if(activationMode==='unknown')return response(503,{error:{code:'outcome_unknown',message:'The result could not be confirmed.'}});data=tenant();}
  else if(path.endsWith('/refresh')){refreshes++;if(phase==='submitted')phase='active';if(fail)return response(503,{error:{message:'The network is temporarily unavailable. Refresh the status shortly.'}});data=tenant();}
  else if(path==='/projects/fixture-project/tenants' && req.method()==='POST')return response(400,{error:{message:'Check the domain configuration.',...(fields?{details:{fieldErrors:{origins:['Use HTTPS for this origin.']}}}:{})}});
  else if(path==='/projects/fixture-project' && req.method()==='PATCH'){Object.assign(project,req.postDataJSON());data={project};}
  else if(path==='/auth/register')data={account:{id:'fixture-owner',email:'developer@example.test',...req.postDataJSON(),onboardingComplete:true}};
  else return response(404,{error:{message:'Unconfigured fixture route'}});
  return response(200,{success:true,data});
 }
 if(u.origin===web)return route.continue();return route.abort();
});
const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.name));
const notification=()=>page.getByLabel('Notification',{exact:true});
const artifacts='/tmp/socketfi-console-notifications';await mkdir(artifacts,{recursive:true});
try{
 await page.goto(web+'/domains?project=fixture-project');await page.getByText('Integration details',{exact:true}).waitFor();
 assert.equal(await page.getByText('Localhost policy registered',{exact:true}).count(),0);
 await page.getByRole('button',{name:'Refresh status',exact:true}).click();await notification().getByText('Status refreshed',{exact:true}).waitFor();
 assert.equal(await notification().getAttribute('role'),'status');
 await page.screenshot({path:artifacts+'/domain-success-desktop.png',fullPage:true});
 await notification().getByRole('button',{name:'Dismiss notification'}).click();assert.equal(await notification().count(),0);
 fail=true;await page.getByRole('button',{name:'Refresh status',exact:true}).click();await notification().getByText('Couldn’t complete the request',{exact:true}).waitFor();
 assert.equal(await notification().getAttribute('role'),'alert');
 await page.waitForTimeout(6800);assert.equal(await notification().count(),1,'Errors stay until dismissed');
 await notification().getByRole('button',{name:'Dismiss notification'}).focus();await page.keyboard.press('Escape');assert.equal(await notification().count(),0);
 fail=false;await page.getByRole('button',{name:'Refresh status',exact:true}).click();await notification().waitFor();await page.mouse.move(0,900);await notification().waitFor({state:'detached',timeout:9000});
 await page.getByRole('button',{name:'Close project',exact:true}).click();await page.waitForURL(web+'/');
 // Existing active status does not produce a success popup on reopening.
 await page.goto(web+'/domains?project=fixture-project');await page.getByText('Integration details',{exact:true}).waitFor();assert.equal(await notification().count(),0);
 for(const width of [390,320]){
  await page.setViewportSize({width,height:844});await page.waitForTimeout(500);
  await page.getByRole('button',{name:'Refresh status',exact:true}).click();await notification().waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const box=await notification().boundingBox();assert.ok(box.x>=0 && box.x+box.width<=width+1);
  await page.screenshot({path:artifacts+`/domain-success-${width}.png`,fullPage:true});await notification().getByRole('button',{name:'Dismiss notification'}).click();
 }
 await page.setViewportSize({width:1440,height:1000});
 const details=page.getByRole('region',{name:'Integration details'});
 await details.getByRole('button',{name:'Copy tenant id',exact:true}).click();assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'a'.repeat(64));
 await details.getByRole('button',{name:'Show full identifiers'}).click();assert.equal(await details.getByLabel('Full factory contract',{exact:true}).inputValue(),'C'+'B'.repeat(55));
 await details.getByRole('button',{name:'Hide full identifiers'}).click();
 phase='verified';await page.reload();await page.getByRole('button',{name:'Activate on Testnet',exact:true}).click();
 await notification().getByText('Checking activation',{exact:true}).waitFor();assert.equal(await notification().getAttribute('role'),'status');assert.equal(await page.getByRole('button',{name:'Activate on Testnet',exact:true}).count(),0);
 await page.getByText('Integration details',{exact:true}).waitFor({timeout:12000});assert.equal(activationCalls,1,'Unknown response only refreshes the existing request');
 phase='verified';activationMode='pending';await page.reload();await page.getByRole('button',{name:'Activate on Testnet',exact:true}).click();
 await page.getByText('Activation submitted',{exact:true}).waitFor();assert.equal(await page.getByText('Integration details',{exact:true}).count(),0,'Pending registration is not active');
 await page.getByText('Integration details',{exact:true}).waitFor({timeout:12000});assert.equal(activationCalls,2);
 await page.setViewportSize({width:1440,height:1000});await page.goto(web+'/projects/fixture-project');await page.getByRole('button',{name:'Settings',exact:true}).click();
 await page.getByLabel('Project name',{exact:true}).fill('Updated project');await page.getByRole('button',{name:'Close project',exact:true}).click();
 await page.getByRole('dialog',{name:'Discard unsaved changes?'}).waitFor();await page.getByRole('button',{name:'Keep editing'}).click();assert.equal(await page.getByLabel('Project name',{exact:true}).inputValue(),'Updated project');
 await page.getByRole('button',{name:'Save changes',exact:true}).click();await notification().getByText('Project updated',{exact:true}).waitFor();
 await page.getByLabel('Project name',{exact:true}).fill('Unsaved project');assert.equal(await notification().count(),0);
 await page.getByRole('button',{name:'Close project',exact:true}).click();await page.getByRole('button',{name:'Discard and close'}).click();await page.waitForURL(web+'/');assert.equal(project.name,'Updated project');
 active=false;await page.goto(web+'/domains?project=fixture-project');await page.getByLabel('Passkey domain (RP ID)').fill('example.test');await page.getByLabel('Allowed website origins').fill('http://example.test');
 await page.getByRole('combobox',{name:'Account deployment',exact:true}).click();await page.getByRole('option',{name:'My own authority',exact:true}).click();await page.getByLabel('Deployment authority',{exact:true}).fill(project.paymaster);
 fields=true;await page.getByRole('button',{name:'Continue to verification'}).click();await page.getByText('Use HTTPS for this origin.',{exact:true}).waitFor();assert.equal(await notification().count(),0);
 await page.getByLabel('Allowed website origins').fill('https://example.test');assert.equal(await page.getByText('Use HTTPS for this origin.',{exact:true}).count(),0);
 fields=false;await page.getByRole('button',{name:'Continue to verification'}).click();await notification().waitFor();await page.getByLabel('Passkey domain (RP ID)').fill('changed.test');assert.equal(await notification().count(),0);
 await page.getByRole('button',{name:'Close project',exact:true}).click();await page.getByRole('dialog',{name:'Discard domain setup?'}).waitFor();
 await page.getByRole('button',{name:'Keep editing'}).click();assert.equal(await page.getByLabel('Passkey domain (RP ID)').inputValue(),'changed.test');
 await page.getByRole('button',{name:'Close project',exact:true}).click();await page.getByRole('button',{name:'Discard and close'}).click();await page.waitForURL(web+'/');
 await page.goto(web+'/settings');await page.getByLabel('Full name',{exact:true}).fill('Updated Developer');
 await page.getByRole('button',{name:'Save changes',exact:true}).click();await notification().getByText('Profile updated',{exact:true}).waitFor();
 await page.getByLabel('Full name',{exact:true}).fill('New edit');assert.equal(await notification().count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: popup success/error, auto-dismiss, persistent errors, keyboard dismissal, no stale messages, desktop/390/320 layout, field validation, direct close and unsaved-edit protection. All API traffic mocked; no live actions.');
}finally{await browser.close();}
