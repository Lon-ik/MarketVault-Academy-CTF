"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const core = require("../../services/api-gateway/src/academy-progress-cookie");
const secret = "ab".repeat(32);
const codec = core.makeCodec(secret);

test("per-task browser state survives same-jar relogin but does not follow account", () => {
  const jar = {};
  const row = core.update(codec.read(jar), 7, "solve", 100);
  const [name, value] = codec.write(...row);
  jar[name] = value;
  assert.deepEqual(codec.read(jar).get(7), [100, 0, 0, 1]);
  assert.equal(codec.read({}).size, 0);
  assert.equal(codec.read({mv_device:"legacy-identifier"}).size, 0);
  assert.equal(value.length, 59);
});

test("rejects altered, misplaced, oversized or wrong-key state", () => {
  const [name, value] = codec.write(2, [100, 0, 0, 1]);
  const mutated = value[10] === "A" ? "B" : "A";
  assert.equal(codec.read({[name]:value.slice(0,10)+mutated+value.slice(11)}).size, 0);
  assert.equal(codec.read({mv_ap_3:value}).size, 0);
  assert.equal(codec.read({[name]:"v1."+"A".repeat(3500)}).size, 0);
  assert.equal(core.makeCodec("ac".repeat(32)).read({[name]:value}).size, 0);
  assert.equal(core.makeCodec(""), null);
});

test("independent concurrent task responses merge and cookie header remains bounded", () => {
  const old = {};
  const a = codec.write(...core.update(codec.read(old), 1, "solve", 99));
  const b = codec.write(...core.update(codec.read(old), 2, "solve", 100));
  const merged = codec.read(Object.fromEntries([a,b]));
  assert.equal(merged.size, 2);
  const entries = Array.from({length:32},(_,i)=>codec.write(i+1,[100,65535,1,65535]));
  assert.ok(entries.map(([n,v])=>n+"="+v).join("; ").length < 2400);
  assert.equal(codec.read(Object.fromEntries(entries)).size, 32);
  assert.equal(core.update(new Map([[1,[1,65535,0,65535]]]),1,"hint")[1][1],65535);
});

test("production flags, HTTPS and explicit loopback development", () => {
  const opt = core.cookieOptions({ hostname:"marketvaultacademy.ru" },false);
  assert.equal(opt.secure,true);
  assert.equal(opt.sameSite,"lax");
  assert.equal(opt.httpOnly,true);
  assert.equal(opt.path,"/api/academy");
  assert.equal("domain" in opt,false);
  assert.equal(core.cookieOptions({hostname:"localhost"},true).secure,false);
  assert.equal(core.cookieOptions({hostname:"localhost",secure:true},true).secure,true);
  assert.equal(core.cookieOptions({hostname:"example.com"},true).secure,true);
});

function sandbox(settings={}) {
  const code=fs.readFileSync(path.join(__dirname,"../../services/api-gateway/src/routes/academy.js"),"utf8");
  const calls=[];
  const routes=new Map();
  const router={
    get(p,...hooks){routes.set("GET "+p,hooks);},
    post(p,...hooks){routes.set("POST "+p,hooks);}
  };
  const requireUser=(req,res,next)=>req.user ? next() : res.status(401).json({error:"unauthorized"});
  const data=[{id:7,slug:"example",title:"Example",service:"test"}];
  const db={
    one:async(sql,params)=>{calls.push(sql); return params[0]==="example" ? {...data[0],flag:"fixture-answer",hint_1:"demo"} : null;},
    pool:{query:async(sql)=>{calls.push(sql); assert.match(sql,/^\s*SELECT\b/); return {rows:data};}}
  };
  vm.runInNewContext(code,{require:id=>({ "express":{Router:()=>router},"../db":db,"../auth":{requireUser},"../academy-progress-cookie":core })[id],module:{exports:{}},process:{env:{ACADEMY_PROGRESS_SECRET:secret,...settings}},console});
  async function invoke(route,{jar={},user="a",answer="",slug="example"}={}){
    const req={cookies:jar,user,params:{slug},query:{},body:{flag:answer},hostname:"example.com",secure:true};
    const headers={}; let status=200;
    const res={set(k,v){headers[k]=v;},status(n){status=n;return this;},json(body){return {status,body,headers};},
      cookie(name,value,opts){assert.equal(opts.secure,true); assert.equal(opts.httpOnly,true); jar[name]=value;}};
    const n=routes.get(route);
    const step=i=>n[i](req,res,()=>step(i+1));
    return await step(0);
  }
  return {invoke,calls};
}

test("Academy routes: unchanged auth gate, fresh, hint, miss, clean, same browser/new login, unrelated jars, no progress DB writes",async()=>{
  const {invoke,calls}=sandbox();
  const jar={};
  const get=()=>invoke("GET /progress",{jar});
  assert.equal((await invoke("GET /progress",{jar,user:null})).status,401);
  assert.equal((await get()).body.solved,0);
  const hint=await invoke("GET /challenges/:slug/hints",{jar});
  assert.equal(hint.status,200);
  assert.equal(hint.headers["Cache-Control"],"private, no-store");
  assert.equal((await invoke("POST /challenges/:slug/solve",{jar,answer:"not-answer"})).status,400);
  assert.equal((await get()).body.solved,0);
  assert.equal((await invoke("POST /challenges/:slug/solve",{jar,answer:"fixture-answer"})).body.progress.solved,1);
  assert.equal((await invoke("GET /progress",{jar,user:"b"})).body.solved,1);
  assert.equal((await invoke("GET /progress",{jar:{},user:"a"})).body.solved,0);
  assert.equal((await invoke("GET /challenges",{jar})).body.challenges[0].hints_used,1);
  assert.equal((await invoke("POST /challenges/:slug/solve",{jar,slug:"unknown",answer:"fixture-answer"})).status,404);
  assert.ok(calls.length>0 && calls.every(c=>/^\s*SELECT\b/.test(c) && !c.includes("device_progress")));
  assert.equal((await sandbox({ACADEMY_PROGRESS_SECRET:""}).invoke("GET /progress")).status,503);
});
