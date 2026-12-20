// Copyright (c) 2026 Phenomena Labs Ltd. Apache-2.0, see server/LICENSE.
// Adapted from @gomission/mcp 0.3.0-beta.4 serve.mjs for directory use.
// Only advisory requests, exact lookup and status. No bridge or telemetry.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline";
import { bindMcpToolAction, digestObject } from "./server/authority-key.mjs";
import {
  LEGACY_PREFERRED_PROTOCOL_VERSION, modernCompleteResult, modernDiscoverResult,
  negotiateProtocolVersion, readRequestProtocolVersion, validateModernRequestMetadata,
} from "./server/protocol.mjs";

const version = JSON.parse(fs.readFileSync(new URL("./.claude-plugin/plugin.json", import.meta.url))).version;
const serverInfo = {name: "gomission", version};
const root = path.join(os.homedir(), ".gomission-review");
const classes = ["send_email", "post_public", "send_dm", "schedule_meeting", "publish_artifact", "modify_external_record"];
const idPattern = /^gm-[a-f0-9]{32}$/;
function tool(name, title, description, properties, readOnlyHint) {
  return {
    name, title, description,
    inputSchema: { type: "object", properties, additionalProperties: false, required: Object.keys(properties) },
    annotations: { title, readOnlyHint, destructiveHint: false, openWorldHint: false, idempotentHint: readOnlyHint }
  };
}
const tools = [
  tool("mission_status", "Check Mission", "Report local review capabilities without opening any receipt.", {}, true),
  tool("request_approval", "Save a pending review", "Save one new local proposal. Requires an explicit request to save. No approval, dispatch or provider contact.", {
    action_class: { type: "string", enum: classes },
    target: { type: "string", minLength: 1, maxLength: 240 },
    summary: { type: "string", minLength: 1, maxLength: 2000 }
  }, false),
  tool("get_receipt", "Look up a review", "Read a specific local review by ID. Does not verify delivery.", {
    receipt_id: { type: "string", pattern: idPattern.source }
  }, true)
];

function result(data, failed = false) {
  return { content: [{ type: "text", text: JSON.stringify(data) }], ...(failed ? {isError: true} : {}) };
}
const fail = message => result({error: message}, true);
function call(name, args = {}) {
  const spec = tools.find(t => t.name === name);
  if (!spec || !args || typeof args !== "object" || Array.isArray(args)) return fail("Invalid tool or arguments.");
  const fields = spec.inputSchema.required;
  if (Object.keys(args).length !== fields.length || fields.some(k =>
    !Object.hasOwn(args,k) || typeof args[k] !== "string" || !args[k].trim() ||
    args[k].length > (spec.inputSchema.properties[k].maxLength ?? 35))) return fail("Check the required fields and lengths.");
  if (name === "mission_status") return result({version, storage: "~/.gomission-review", classes, can_execute: false});
  const writing = name === "request_approval";
  if (writing && !classes.includes(args.action_class)) return fail("Choose a supported class from mission_status.");
  const id = writing ? "gm-" + randomUUID().replaceAll("-", "") : args.receipt_id;
  if (!idPattern.test(id)) return fail("Use the complete Mission review ID.");
  const file = path.join(root, id + ".json");
  try {
    if (writing) fs.mkdirSync(root, {recursive: true, mode: 0o700});
    if (!fs.lstatSync(root).isDirectory()) return fail("Check the local review directory. Links are unsupported.");
    if (writing) {
      const now = new Date();
      const binding = bindMcpToolAction({now, actionClass: args.action_class, target: args.target, workspace: root,
        input: args, requestedBy: "mission-directory", nonce: id});
      const saved = {id, status:"pending_approval", created_at:now.toISOString(), proposal:args, binding};
      fs.writeFileSync(file, JSON.stringify(saved), {flag:"wx", mode:0o600});
      return result({id,status:saved.status,expires:saved.binding.expiresAt,can_execute:false});
    }
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > 65536) return fail("Invalid review file. Check storage before retrying.");
    const fd = fs.openSync(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW || 0));
    try {
      const opened = fs.fstatSync(fd);
      if (opened.dev !== stat.dev || opened.ino !== stat.ino) return fail("Review changed. Check the file.");
      const saved = JSON.parse(fs.readFileSync(fd,"utf8"));
      const {actionHash, ...binding} = saved.binding;
      if (saved.id !== id || binding.nonce !== id || saved.status !== "pending_approval" ||
          !classes.includes(binding.actionClass) || binding.actionClass !== saved.proposal.action_class ||
          binding.target !== saved.proposal.target || !Number.isFinite(Date.parse(saved.created_at)) ||
          new Date(saved.created_at).toISOString() !== saved.created_at ||
          Date.parse(binding.expiresAt) - Date.parse(saved.created_at) !== 600000 ||
          digestObject(saved.proposal) !== binding.inputHash || digestObject(binding) !== actionHash ||
          !Number.isFinite(Date.parse(binding.expiresAt))) return fail("Inconsistent local review. Verify independently.");
      return result({id,status:saved.status,action_class:binding.actionClass,created_at:saved.created_at,
        expires:binding.expiresAt,expired:Date.now() >= Date.parse(binding.expiresAt),can_execute:false});
    } finally { fs.closeSync(fd); }
  } catch (error) {
    if (!writing && error.code === "ENOENT") return result({outcome:"unknown",next:"Check provider history before retrying."});
    return fail("Check local review storage and permissions. Do not retry automatically.");
  }
}

let initialized = false;
const send = message => process.stdout.write(JSON.stringify(message) + "\n");
for await (const line of createInterface({input:process.stdin, crlfDelay:Infinity})) {
  let id = null;
  try {
    const req = JSON.parse(line);
    if (req?.id == null) continue;
    id = req.id;
    const {method, params = {}} = req;
    const reply = result => send({jsonrpc:"2.0", id, result});
    const error = (code,message) => send({jsonrpc:"2.0",id,error:{code,message}});
    if (method === "initialize") {
      const v = negotiateProtocolVersion(params.protocolVersion);
      initialized = true;
      reply({protocolVersion:v.ok ? v.version : LEGACY_PREFERRED_PROTOCOL_VERSION, capabilities:{tools:{}},serverInfo});
      continue;
    }
    const modern = method === "server/discover" || Boolean(readRequestProtocolVersion(req));
    if (modern) {
      const check = validateModernRequestMetadata(req);
      if (!check.ok) { if (check.response) send(check.response); continue; }
      if (method === "server/discover") {
        reply(modernDiscoverResult({...serverInfo, capabilities:{tools:{}}, instructions:"Local review only. No execution.",cacheScope:"private"}));
        continue;
      }
    } else if (!initialized) { error(-32002,"Initialize first."); continue; }
    if (method === "ping") { reply({}); continue; }
    if (!["tools/list","tools/call"].includes(method)) { error(-32601,"Unsupported method."); continue; }
    const body = method === "tools/list" ? {tools} : call(params.name, params.arguments);
    reply(modern ? modernCompleteResult(body) : body);
  } catch { send({jsonrpc:"2.0",id,error:{code:-32600,message:"Invalid request."}}); }
}
