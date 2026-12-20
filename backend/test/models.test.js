import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';

test('saved GPT model controls all text requests', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'seo-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const app = express();
  app.use(express.json());
  const sent = [];
  app.post('/chat/completions', (req, res) => {
    sent.push(req.body.model);
    if (req.body.stream) return res.type('text/event-stream').end('data: [DONE]\n\n');
    res.json({ choices: [{ message: { content: '{}' } }] });
  });
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  Object.assign(process.env, {
    SEO_TOOL_CONFIG_DIR: dir, SEO_TOOL_DESKTOP: '1',
    GPT_CHAT_API_KEY: 'test', GPT_CHAT_BASE_URL: url, GPT_CHAT_MODEL: 'cx/gpt-old',
  });
  for (const route of ['settings', 'keywords', 'chat']) {
    app.use('/' + route, (await import('../src/routes/' + route + '.js')).default);
  }
  const post = (path, body) => fetch(url + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const model = 'cx/gpt-6-astra';
  const save = await post('/settings', { GPT_CHAT_MODEL: model });
  assert.equal((await save.json()).models.chat, model);
  assert.equal((await post('/settings', { GPT_CHAT_MODEL: 'cc/other' })).status, 400);
  const chat = { model: 'cx/gpt-old', messages: [{ role: 'user', content: 'test' }] };
  assert.equal((await post('/chat/message', chat)).status, 200);
  await (await post('/chat/stream', chat)).text();
  assert.equal((await post('/keywords/research', { seedKeyword: 'test' })).status, 200);
  process.env.GPT_CHAT_MODEL = 'cx/gpt-old';
  (await import('../src/config/settingsStore.js')).loadSettingsIntoEnv();
  assert.equal((await (await fetch(url + '/settings/models')).json()).chat, model);
  await (await import('../src/services/openai.js')).chatCompletion('test', 'test');
  assert.deepEqual(sent, Array(4).fill(model));
});
