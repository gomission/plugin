import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const root = fileURLToPath(new URL("../directory/gomission-action-review/",import.meta.url));
const read = name => fs.readFileSync(path.join(root,name),"utf8");
const manifest = JSON.parse(read(".claude-plugin/plugin.json"));
const prompts = ["skills/action-review/SKILL.md","commands/compare.md","commands/preview.md","commands/recover.md"];

test("directory identity is distinct from the full Mission marketplace plugin",()=>{
  assert.equal(manifest.name,"gomission-action-review");
  assert.equal(manifest.displayName,"GoMission Action Review");
  assert.equal(manifest.license,"MIT");
  assert.match(read("LICENSE"),/MIT License/);
  assert.equal(JSON.parse(read("../../plugins/mission/.claude-plugin/plugin.json")).name,"mission");
});

test("directory archive contains only review content, metadata and icon",()=>{
  const files = [];
  function walk(folder) {
    for (const item of fs.readdirSync(path.join(root,folder),{withFileTypes:true})) {
      const name = path.posix.join(folder,item.name);
      assert.ok(!item.isSymbolicLink());
      if (item.isDirectory()) walk(name);
      else {
        assert.equal(fs.statSync(path.join(root,name)).mode & 0o111,0,name);
        files.push(name);
      }
    }
  }
  walk("");
  assert.deepEqual(files.sort(),[...prompts,"README.md","LICENSE",".claude-plugin/plugin.json",".claude-plugin/icon.png"].sort());
  assert.deepEqual(Object.keys(manifest).sort(),["author","description","displayName","homepage","keywords","license","name","repository","version"]);
});

test("every entry point stays conversational with no implicit tools",()=>{
  for (const file of prompts) {
    const text = read(file);
    assert.match(text,/^---\n[\s\S]*description: .+\n---\n/);
    assert.match(text,/Do not call tools/);
    assert.doesNotMatch(text,/allowed-tools:|mcp__|!\x60|\$\{/);
  }
});

test("recovery guidance retains uncertainty and duplicate protection",()=>{
  for (const file of [prompts[0],"commands/recover.md"]) {
    assert.match(read(file),/outcome unknown/);
    assert.match(read(file),/Never recommend automatic replay/);
    assert.match(read(file),/original (operation )?reference/);
  }
});

test("listing describes each command, data boundary and limitations",()=>{
  const doc = read("README.md");
  for (const command of ["compare","preview","recover"]) assert.ok(doc.includes("/"+manifest.name+":"+command));
  assert.match(doc,/no tools, hooks, external connections or storage/);
  assert.match(doc,/cannot read your workspace/);
  assert.ok(doc.split(/\s+/).length>=40);
});
