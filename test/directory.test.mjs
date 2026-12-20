import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";

const dir = fileURLToPath(new URL("../directory/mission/",import.meta.url));
const {gomission} = JSON.parse(fs.readFileSync(path.join(dir,".mcp.json")));
const init = {method:"initialize",params:{protocolVersion:"2025-11-25",capabilities:{},clientInfo:{name:"fixture",version:"1"}}};
const call = (name,args={}) => ({method:"tools/call",params:{name,arguments:args}});
const proposal = {action_class:"post_public",target:"Demo board",summary:"Preview starts Friday"};
function fixture(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(),"Mission review "));
  t.after(()=>fs.rmSync(home,{force:true,recursive:true}));
  const store = path.join(home,".gomission-review");
  function run(...requests) {
    const input = requests.map((r,i)=>JSON.stringify({jsonrpc:"2.0",id:i+1,...r})).join("\n")+"\n";
    const p = spawnSync(process.execPath,gomission.args.map(x=>x.replace("${CLAUDE_PLUGIN_ROOT}",dir)),{
      cwd:home,env:{HOME:home,USERPROFILE:home},input,encoding:"utf8",timeout:5000
    });
    assert.equal(p.status,0,p.stderr);
    const replies=p.stdout.trim().split("\n").map(x=>JSON.parse(x));
    assert.equal(replies.length,requests.length);
    return replies;
  }
  const invoke = (name,args) => run(init,call(name,args))[1].result;
  return {store,home,run,invoke};
}
const body = result => JSON.parse(result.content[0].text);
test("directory exposes only annotated review tools and reads do not create a store",t=>{
  const {run,store}=fixture(t);
  const [early,,list,status,miss]=run(call("mission_status"),init,{method:"tools/list"},call("mission_status"),call("get_receipt",{receipt_id:"gm-"+"0".repeat(32)}));
  assert.equal(early.error.code,-32002);
  assert.deepEqual(list.result.tools.map(x=>x.name),["mission_status","request_approval","get_receipt"]);
  for(const tool of list.result.tools) {
    assert.ok(tool.annotations.title);
    assert.equal(tool.annotations.readOnlyHint,tool.name!=="request_approval");
    assert.equal(tool.annotations.openWorldHint,false);
  }
  assert.equal(body(status.result).can_execute,false);
  assert.equal(body(miss.result).outcome,"unknown");
  assert.equal(fs.existsSync(store),false);
});
test("restart retains a pending request without echoing target or content, rejects altered records",t=>{
  const {invoke,store}=fixture(t);
  const saved=body(invoke("request_approval",proposal));
  assert.equal(saved.status,"pending_approval");
  const lookup=()=>invoke("get_receipt",{receipt_id:saved.id});
  const result=body(lookup());
  assert.equal(result.id,saved.id);
  assert.equal(result.expired,false);
  assert.equal(result.can_execute,false);
  assert.doesNotMatch(JSON.stringify(result),/Demo board|Preview starts/);
  const file=path.join(store,saved.id+".json");
  const raw=JSON.parse(fs.readFileSync(file));
  assert.equal(raw.binding.target,proposal.target);
  raw.proposal.summary="different";
  fs.writeFileSync(file,JSON.stringify(raw));
  assert.equal(lookup().isError,true);
  raw.status="completed";
  fs.writeFileSync(file,JSON.stringify(raw));
  assert.equal(lookup().isError,true);
  assert.equal(fs.readdirSync(store).length,1);
});
test("invalid, incomplete and unsupported actions fail without writes",t=>{
  const {invoke,store}=fixture(t);
  for(const args of [{},{...proposal,target:" "},{...proposal,action_class:"unknown"},{...proposal,extra:true},{...proposal,summary:"x".repeat(2001)}])
    assert.equal(invoke("request_approval",args).isError,true);
  assert.equal(invoke("get_receipt",{receipt_id:"invalid"}).isError,true);
  assert.equal(invoke("send_email",{}).isError,true);
  assert.equal(fs.existsSync(store),false);
});
test("redirected review store cannot receive proposals",t=>{
  const {invoke,store,home}=fixture(t);
  const other=path.join(home,"other");
  fs.mkdirSync(other);fs.symlinkSync(other,store,"dir");
  assert.equal(invoke("request_approval",proposal).isError,true);
  assert.deepEqual(fs.readdirSync(other),[]);
});
test("stateless discovery and tool list also work without initialization",t=>{
  const {run}=fixture(t);
  const params={_meta:{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{}}};
  const [discover,list]=run({method:"server/discover",params},{method:"tools/list",params});
  assert.equal(discover.result.resultType,"complete");
  assert.equal(list.result.tools.length,3);
});
test("expired proposals stay pending and cannot authorize an action",async t=>{
  const {digestObject}=await import("../directory/mission/server/authority-key.mjs");
  const {store,invoke}=fixture(t);
  const {id}=body(invoke("request_approval",proposal));
  const file=path.join(store,id+".json");
  const saved=JSON.parse(fs.readFileSync(file));
  saved.created_at="2020-01-01T00:00:00.000Z";
  saved.binding.expiresAt="2020-01-01T00:10:00.000Z";
  delete saved.binding.actionHash;
  saved.binding.actionHash=digestObject(saved.binding);
  fs.writeFileSync(file,JSON.stringify(saved));
  const result=body(invoke("get_receipt",{receipt_id:id}));
  assert.equal(result.expired,true);
  assert.equal(result.status,"pending_approval");
  assert.equal(result.can_execute,false);
});
