import test from "node:test";
import assert from "node:assert/strict";
import {createProductionDomainState, checkProductionDomain} from "../dist/src/services/production-domain.service.js";
const policy={network:"PUBLIC",rpId:"example.test",origins:["https://app.example.test"],authority:"GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF"};
test("domain challenges are fresh and exact DNS evidence verifies without any network grant",async()=>{
 const state=createProductionDomainState("project","client",policy,1000);
 assert.equal(state.status,"draft");assert.equal(state.domainVerification.dns.name,"_socketfi.example.test");
 assert.notEqual(state.domainVerification.dns.value,createProductionDomainState("project","client",policy,1000).domainVerification.dns.value);
 const token=state.domainVerification.dns.value;
 const result=await checkProductionDomain(state,policy.rpId,async name=>{assert.equal(name,"_socketfi.example.test");return [[token.slice(0,24),token.slice(24)]];},2000);
 assert.equal(result.status,"verified");assert.equal(result.verifiedAt,2000);
 assert.equal(state.domainVerification.status,"pending");
});
test("expired, foreign, missing and mismatching DNS evidence cannot verify",async()=>{
 const state=createProductionDomainState("project","client",policy,1000);
 await assert.rejects(checkProductionDomain(state,policy.rpId,async()=>[],state.domainVerification.dns.expiresAt),{statusCode:409});
 await assert.rejects(checkProductionDomain(state,"foreign.test",async()=>[],2000),{statusCode:409});
 await assert.rejects(checkProductionDomain(null,policy.rpId,async()=>[],2000),{statusCode:409});
 for(const records of [[],[["wrong"]],[[state.domainVerification.dns.value+"-suffix"]]]) await assert.rejects(checkProductionDomain(state,policy.rpId,async()=>records,2000),{statusCode:400});
});
test("DNS absence and DNS outages have distinct retry messages and preserve configuration",async()=>{
 const state=createProductionDomainState("project","client",policy);
 await assert.rejects(checkProductionDomain(state,policy.rpId,async()=>{throw Object.assign(new Error(),{code:"ENODATA"});}),{statusCode:400});
 await assert.rejects(checkProductionDomain(state,policy.rpId,async()=>{throw Object.assign(new Error(),{code:"ETIMEOUT"});}),{statusCode:503});
 assert.equal(state.domainVerification.status,"pending");
});
