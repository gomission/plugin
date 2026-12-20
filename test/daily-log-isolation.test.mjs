import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

const plugin = path.resolve(import.meta.dirname, '../plugins/mission');
const hook = path.join(plugin, 'hooks/append-daily-log.sh');
function fixture(fn) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mission-plugin-hook-'));
  try {
    const workspace = path.join(root, 'workspace with spaces');
    fs.mkdirSync(path.join(workspace, 'trackers'), { recursive: true });
    const log = path.join(workspace, 'trackers/daily-log.md');
    fs.writeFileSync(log, 'Existing synthetic workspace log\n');
    const other = path.join(root, 'other-log.md');
    fs.writeFileSync(other, 'Unrelated synthetic log\n');
    const run = (extra = {}) => {
      // Only the patched hook runs. No inherited workspace or personal HOME lookup.
      const result = spawnSync('/bin/bash', [hook], { cwd: workspace, encoding: 'utf8', env: { PATH: process.env.PATH, ...extra } });
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout, '');
      assert.equal(result.stderr, '');
    };
    return fn({ root, workspace, log, other, run });
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
}

test('hook has no home/project fallback and is syntactically valid', () => {
  const source = fs.readFileSync(hook, 'utf8');
  assert.doesNotMatch(source, /\$HOME|ronen-positioning|Projects\/gomission|LOG_CANDIDATES/);
  assert.equal(spawnSync('/bin/bash', ['-n', hook]).status, 0);
});

test('unconfigured hook never infers an existing log from cwd', () => fixture(({ log, other, run }) => {
  run();
  assert.equal(fs.readFileSync(log, 'utf8'), 'Existing synthetic workspace log\n');
  assert.equal(fs.readFileSync(other, 'utf8'), 'Unrelated synthetic log\n');
}));

test('explicit workspace updates only its own existing tracker', () => fixture(({ workspace, log, other, run }) => {
  run({ MISSION_WORKSPACE: workspace });
  assert.match(fs.readFileSync(log, 'utf8'), /\[Claude Code \d\d:\d\d\] session closed/);
  assert.equal(fs.readFileSync(other, 'utf8'), 'Unrelated synthetic log\n');
}));

test('explicit file wins over workspace and does not duplicate the daily heading', () => fixture(({ workspace, log, other, run }) => {
  run({ MISSION_WORKSPACE: workspace, MISSION_DAILY_LOG: other });
  run({ MISSION_WORKSPACE: workspace, MISSION_DAILY_LOG: other });
  const text = fs.readFileSync(other, 'utf8');
  assert.equal((text.match(/^## /gm) || []).length, 1);
  assert.equal((text.match(/session closed/g) || []).length, 2);
  assert.equal(fs.readFileSync(log, 'utf8'), 'Existing synthetic workspace log\n');
}));

test('invalid explicit file neither falls back nor creates files', () => fixture(({ root, workspace, log, run }) => {
  const missing = path.join(root, 'missing.md');
  run({ MISSION_DAILY_LOG: missing, MISSION_WORKSPACE: workspace });
  assert.equal(fs.existsSync(missing), false);
  assert.equal(fs.readFileSync(log, 'utf8'), 'Existing synthetic workspace log\n');
}));

test('relative selections are rejected instead of binding to the current process directory', () => fixture(({ log, run }) => {
  run({ MISSION_DAILY_LOG: 'trackers/daily-log.md' });
  run({ MISSION_WORKSPACE: '.' });
  assert.equal(fs.readFileSync(log, 'utf8'), 'Existing synthetic workspace log\n');
}));

test('selected workspace cannot follow a tracker-directory symlink elsewhere', () => fixture(({ root, workspace, log, run }) => {
  const external = path.join(root, 'external-trackers');
  fs.renameSync(path.dirname(log), external);
  fs.symlinkSync(external, path.join(workspace, 'trackers'));
  run({ MISSION_WORKSPACE: workspace });
  assert.equal(fs.readFileSync(path.join(external, 'daily-log.md'), 'utf8'), 'Existing synthetic workspace log\n');
}));

test('a log-file symlink is not followed, even with explicit selection', () => fixture(({ workspace, log, other, run }) => {
  fs.unlinkSync(log);
  fs.symlinkSync(other, log);
  run({ MISSION_WORKSPACE: workspace });
  run({ MISSION_DAILY_LOG: log });
  assert.equal(fs.readFileSync(other, 'utf8'), 'Unrelated synthetic log\n');
}));

test('no log is created for an explicit workspace without a tracker', () => fixture(({ root, run }) => {
  const empty = path.join(root, 'empty');
  fs.mkdirSync(empty);
  run({ MISSION_WORKSPACE: empty });
  assert.deepEqual(fs.readdirSync(empty), []);
}));

test('runtime and operational command examples use the same exact published package', () => {
  const config = JSON.parse(fs.readFileSync(path.join(plugin, '.mcp.json'), 'utf8'));
  assert.deepEqual(config.gomission, { command: 'npx', args: ['-y', '@gomission/mcp@0.3.0-beta.4', 'serve'] });
  for (const file of ['README.md', 'commands/install.md', 'commands/verify.md', 'commands/doctor.md']) {
    const commands = fs.readFileSync(path.join(plugin, file), 'utf8').match(/npx -y @gomission\/mcp[^\s"]*/g);
    assert.ok(commands?.length, file);
    for (const cmd of commands) assert.equal(cmd, 'npx -y ' + config.gomission.args[1], file);
    assert.doesNotMatch(fs.readFileSync(path.join(plugin, file), 'utf8'), /npx -y @gomission\/mcp(?:\s|["'`])/);
  }
});
