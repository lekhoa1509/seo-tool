import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { backups, changeOne, previewPage } from '../src/services/wpReplace.js';

const input = {
  wpUrl: 'https://wp.example/blog/', wpUsername: 'editor', wpAppPassword: 'test',
  type: 'posts', page: 1, status: 'publish', variants: '12 Đường A\n12 Đ. A', replacement: '39 Đường B',
};

function setup(t, item) {
  const dir = mkdtempSync(join(tmpdir(), 'wp-replace-'));
  process.env.SEO_TOOL_CONFIG_DIR = dir;
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const writes = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.searchParams.get('context'), 'edit');
    assert.equal(options.redirect, 'error');
    const single = url.pathname.endsWith('/7');
    if (options.method === 'POST') {
      assert.ok(single);
      const patch = JSON.parse(options.body);
      writes.push(patch);
      for (const [key, value] of Object.entries(patch)) {
        item[key] = item.name ? value : { raw: value };
      }
    }
    return Response.json(single ? item : [item], { headers: { 'X-WP-TotalPages': '2' } });
  });
  return writes;
}

test('preview, changed-field write, backup, safe undo and repeated undo', async t => {
  const raw = '<!-- wp:paragraph --><p>🏠 12&nbsp;đường A, 12 Đ. A, 112 Đường A</p>' +
    '<a href="12 Đường A">link</a><code>12 Đường A</code>[x title="12 Đường A"]<!-- /wp:paragraph -->';
  const item = { id: 7, title: { raw: '12 Đường A' }, content: { raw } };
  const writes = setup(t, item);
  const { rows, pages } = await previewPage(input);
  assert.equal(pages, 2);
  assert.equal(rows[0].matches.length, 2);
  assert.equal(writes.length, 0);
  const req = { ...input, id: 7, token: rows[0].token, batch: randomUUID() };
  await assert.rejects(changeOne({ ...req, replacement: 'changed' }), /quét lại/);
  item.content.raw += 'edit';
  await assert.rejects(changeOne(req), /quét lại/);
  item.content.raw = raw;
  await changeOne(req);
  const after = raw.replace('12&nbsp;đường A, 12 Đ. A', '39 Đường B, 39 Đường B');
  assert.deepEqual(writes, [{ content: after }]);
  assert.equal((await previewPage(input)).rows.length, 0);
  assert.deepEqual((await backups(input))[0].ids, [7]);
  assert.deepEqual(await backups({ ...input, wpUrl: 'https://second.example' }), []);
  item.content.raw += 'edited later';
  await assert.rejects(changeOne(req, true), /tránh ghi đè/);
  item.content.raw = after;
  await changeOne(req, true);
  assert.equal(item.content.raw, raw);
  assert.ok((await changeOne(req, true)).unchanged);
  assert.equal(writes.length, 2);
});

test('WooCommerce descriptions and optional name', async t => {
  const writes = setup(t, { id: 7, name: '12 Đường A', description: '12 Đường A', short_description: '12 Đ. A' });
  const query = { ...input, type: 'products', wooConsumerKey: 'ck', wooConsumerSecret: 'cs', includeTitle: true };
  const { rows } = await previewPage(query);
  assert.equal(rows[0].matches.length, 3);
  await changeOne({ ...query, token: rows[0].token, id: 7, batch: randomUUID() });
  assert.deepEqual(writes[0], { name: '39 Đường B', description: '39 Đường B', short_description: '39 Đường B' });
});

test('flag addresses split by inline tags without changing markup', async t => {
  const writes = setup(t, { id: 7, content: { raw: '<p>12 <strong>Đường</strong> A</p>' } });
  const { rows } = await previewPage(input);
  assert.deepEqual(rows[0].review, ['Nội dung']);
  assert.equal(rows[0].matches.length, 0);
  await assert.rejects(changeOne({ ...input, id: 7, token: rows[0].token, batch: randomUUID() }));
  assert.equal(writes.length, 0);
});

test('pages require raw edit fields, HTTPS and credentials', async t => {
  const item = { id: 7, content: { rendered: '12 Đường A' } };
  setup(t, item);
  const query = { ...input, type: 'pages', includeExcerpt: true };
  await assert.rejects(previewPage(query), /nội dung gốc/);
  await assert.rejects(previewPage({ ...query, wpUrl: 'http://wp.example' }), /HTTPS/);
  await assert.rejects(previewPage({ ...query, wpAppPassword: '' }), /đăng nhập/);
  item.content.raw = '12 Đường A';
  item.excerpt = { raw: '12 Đ. A' };
  assert.equal((await previewPage(query)).rows[0].matches.length, 2);
});
