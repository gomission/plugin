import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = file => readFileSync(new URL('../plugins/mission/'+file,import.meta.url),'utf8');
test('recovery stays read-only and holds stop before execution',()=>{
  const lookup = read('commands/receipts.md');
  assert.match(lookup,/outcome unknown/);
  assert.doesNotMatch(lookup,/mission_ask|log_action|request_approval/);
  const agent = read('agents/mission-executor.md');
  assert.deepEqual(JSON.parse(agent.match(/^tools: (.+)$/m)[1]),['mission_status','request_approval','get_receipt'].map(x=>'mcp__gomission__'+x));
  assert.doesNotMatch(read('commands/approve.md')+agent,/draft\.compose|should_proceed/);
});
