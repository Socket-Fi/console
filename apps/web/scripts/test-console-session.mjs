// Synthetic browser responses only; never sends OTPs or creates live accounts.
import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const web=process.env.CONSOLE_TEST_URL || 'http://127.0.0.1:5188';
const api=process.env.CONSOLE_TEST_API || 'https://console-api.socket.fi/api/v1';
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext();
let expired=false, refreshes=0;
const account={id:'fixture-account', email:'developer@example.test',fullName:'Example Developer',onboardingComplete:true};
await context.route('**/*', async route => {
 const request=route.request(),url=new URL(request.url());
 if(url.origin===new URL(api).origin){
  const path=url.pathname.replace('/api/v1',''); let data;
  const respond=(status,data)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify({data})});
  if(path==='/environment')data={sandbox:false,networks:['TESTNET'],emailCapture:true};
  else if(path==='/auth/send-otp')data={};
  else if(path==='/auth/verify-otp')data={account,accessToken:'fixture-access',refreshToken:'fixture-refresh'};
  else if(path==='/auth/refresh'){refreshes++;data={accessToken:'fixture-renewed',refreshToken:'fixture-rotated'};}
  else if(path==='/auth/me'){
   if(expired && request.headers().authorization==='Bearer fixture-access')return respond(401,{});
   data={account};
  } else if(path==='/projects')data={projects:[]};
  else return respond(404,{});
  return respond(200,data);
 }
 if(url.origin===new URL(web).origin)return route.continue();
 return route.abort();
});
try{
 const page=await context.newPage();await page.goto(web);
 await page.getByLabel('Email address').fill('developer@example.test');
 await page.getByRole('button',{name:'Send code',exact:true}).click();
 await page.getByLabel('Verification code').fill('123456');
 await page.getByRole('button',{name:'Verify code',exact:true}).click();
 await page.getByRole('heading',{name:'Projects',exact:true}).waitFor();
 assert.equal(await page.getByRole('link',{name:'Open email inbox'}).count(),0);
 await page.reload();await page.getByRole('heading',{name:'Projects',exact:true}).waitFor();assert.equal(refreshes,0);
 expired=true;await page.reload();await page.getByRole('heading',{name:'Projects',exact:true}).waitFor();assert.equal(refreshes,1);
 await page.reload();await page.getByRole('heading',{name:'Projects',exact:true}).waitFor();assert.equal(refreshes,1);
 console.log('PASS: OTP login, reload persistence, expired-access renewal, rotated-session persistence, and production inbox isolation.');
} finally {await browser.close();}
