import test from "node:test";
import assert from "node:assert/strict";
import { createProjectAnalytics } from "../dist/src/services/project-analytics.service.js";
function fixture() {
  const from = "2026-12-24T00:00:00.000Z";
  return { clientIds: ["client-current", "client-old"], network: "TESTNET", days: 7, from, asOf: "2026-12-30T08:00:00.000Z", coverage: "custom-domain",
    series: Array.from({length:7},(_,i)=>({date:new Date(Date.parse(from)+i*86400000).toISOString().slice(0,10),setupRequests:2,readyWallets:1,sponsoredRequests:3})),
    fees:{status:"unavailable",totalStroops:null}, httpRequests:{status:"unavailable",total:null} };
}
function setup(result=fixture()) {
  let reads=0;
  const fn=createProjectAnalytics({ enabledNetworks:["TESTNET","PUBLIC"],
    lookup:async(account,id)=>account==="owner" && id==="project" ? {id,name:"Test app",tenantNetworks:["TESTNET"],credentials:[{clientId:"client-current"},{clientId:"client-old"}]} : null,
    read:async scope=>{reads++;assert.deepEqual(scope,{clientIds:["client-current","client-old"],network:"TESTNET",days:7});return result;} });
  return {fn,reads:()=>reads};
}
test("metrics are owned-project scoped, include previous client identities and expose aggregates only",async()=>{
  const {fn}=setup();const result=await fn("owner","project","TESTNET","7");
  assert.deepEqual(result.totals,{setupRequests:14,readyWallets:7,sponsoredRequests:21});
  assert.equal(result.clientIds,undefined);assert.equal(result.fees.totalStroops,null);
});
test("foreign project, unavailable network and unbounded ranges are rejected before querying core",async()=>{
  const {fn,reads}=setup();
  for(const args of [["foreign","project","TESTNET","7"],["owner","foreign","TESTNET","7"],["owner","project","PUBLIC","7"],["owner","project","MAINNET","7"],["owner","project","TESTNET","365"]]) await assert.rejects(fn(...args));
  assert.equal(reads(),0);
});
test("mismatched, incomplete and inflated upstream data fails closed",async()=>{
  const changes=[r=>r.network="PUBLIC",r=>r.clientIds=["foreign"],r=>r.series.pop(),r=>r.series[0].date="2026-12-25",r=>r.series[0].readyWallets=99,r=>r.series[0].setupRequests=-1,r=>r.envelope="private-material",r=>r.series[0].setupRequests=Number.MAX_SAFE_INTEGER];
  for(const change of changes){const r=fixture();change(r);await assert.rejects(setup(r).fn("owner","project","TESTNET","7"));}
});
test("no upstream response is reported as an empty successful period",async()=>{
  await assert.rejects(setup(null).fn("owner","project","TESTNET","7"));
});
