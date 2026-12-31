import test from "node:test";
import assert from "node:assert/strict";
import { compatibleOrigins, splitOrigins } from "../src/lib/origins.mjs";
test("saved app URL suggestions cannot include a foreign or insecure passkey origin",()=>{
 const values=["https://example.com","https://app.example.com","https://notexample.com","https://example.com.attacker.test","http://app.example.com","https://app.example.com/path","https://u:p@app.example.com","https://app.example.com/"];
 assert.deepEqual(compatibleOrigins(values.join("\n"),"example.com"),values.slice(0,2));
 assert.deepEqual(compatibleOrigins(values.join(","),""),[]);
 assert.deepEqual(compatibleOrigins("http://localhost:5180","localhost"),[]);
});
test("origin input handles commas/newlines and exact duplicates without rewriting origin policy",()=>{
 assert.deepEqual(splitOrigins(" https://example.com,\nhttps://example.com\nhttp://localhost:5180 "),["https://example.com","http://localhost:5180"]);
});
