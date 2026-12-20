import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { load } from 'cheerio';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const endpoints = new Map([
  ['posts', 'wp/v2/posts'], ['pages', 'wp/v2/pages'], ['products', 'wc/v3/products'],
]);
const labels = { title: 'Tiêu đề', content: 'Nội dung', excerpt: 'Tóm tắt',
  name: 'Tên sản phẩm', description: 'Mô tả', short_description: 'Mô tả ngắn' };

function connection(input) {
  const url = new URL(input.wpUrl);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error('Dùng URL HTTPS của website, không kèm tham số hoặc mật khẩu.');
  }
  const product = input.type === 'products';
  const endpoint = endpoints.get(input.type);
  const user = product ? input.wooConsumerKey : input.wpUsername;
  const password = product ? input.wooConsumerSecret : input.wpAppPassword;
  if (!endpoint || !user || !password) throw new Error('Thiếu loại nội dung hoặc thông tin đăng nhập.');
  const site = url.href.replace(/\/+$/, '');
  const base = site + '/wp-json/' + endpoint;
  const root = process.env.SEO_TOOL_CONFIG_DIR || join(homedir(), '.seo-tool');
  const directory = join(root, 'wp-backups', hash([base, user, password]));
  const fields = product ? 'id,name,description,short_description,status,date_modified_gmt'
    : 'id,title,content,excerpt,status,modified_gmt';

  async function request(path, changes) {
    const target = new URL(base + path);
    target.searchParams.set('context', 'edit');
    target.searchParams.set('_fields', fields);
    const response = await fetch(target, {
      method: changes ? 'POST' : 'GET', redirect: 'error', signal: AbortSignal.timeout(45000),
      headers: { Authorization: 'Basic ' + Buffer.from(user + ':' + password).toString('base64'),
        'Content-Type': 'application/json' },
      body: changes ? JSON.stringify(changes) : undefined,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data?.message || 'WordPress HTTP ' + response.status);
    return { data, pages: Number(response.headers.get('x-wp-totalpages')) };
  }
  return { request, product, directory, site };
}

function rules({ variants, replacement }) {
  const terms = [...new Set(String(variants || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean))];
  if (!terms.length || terms.length > 50 || terms.some(t => t.length > 500)
    || typeof replacement !== 'string' || !replacement.trim() || replacement.length > 1000) {
    throw new Error('Nhập 1–50 cụm từ cũ và nội dung thay thế.');
  }
  const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = terms.sort((a, b) => b.length - a.length).map(term => {
    const literal = term.split(/\s+/).map(escape).join('(?:\\s|&nbsp;|&#160;|&#xa0;)+');
    return (/^\d/.test(term) ? '(?<!\\d)' : '') + literal + (/\d$/.test(term) ? '(?!\\d)' : '');
  }).join('|');
  const text = replacement.trim();
  if (/[<>\[\]]/.test(text)) throw new Error('Chỉ nhập văn bản, không dùng HTML hoặc shortcode.');
  return { pattern: new RegExp(pattern, 'giu'), text };
}

// Edit original offsets only. Serializing a DOM can rewrite Gutenberg markup.
function replaceText(raw, field, rule, matches, review) {
  const $ = load(raw, { sourceCodeLocationInfo: true }, false);
  const edits = [];
  const visible = [];
  function visit(node) {
    if (['script', 'style', 'code', 'pre', 'textarea', 'template', 'svg', 'noscript'].includes(node.name)) return;
    if (['br', 'p', 'div', 'li', 'td'].includes(node.name)) visible.push(' ');
    if (node.type === 'text' && node.sourceCodeLocation) {
      visible.push(node.data.replace(/\[[^\]]*\]/g, ' '));
      const { startOffset, endOffset } = node.sourceCodeLocation;
      const source = raw.slice(startOffset, endOffset);
      const protectedParts = [...source.matchAll(/\[[^\]]*\]|&(?:#\d+|#x[\da-f]+|[a-z]+);/gi)];
      for (const m of source.matchAll(rule.pattern)) {
        const end = m.index + m[0].length;
        if (protectedParts.some(p => p.index < end && p.index + p[0].length > m.index &&
          (p[0].startsWith('[') || p.index < m.index || p.index + p[0].length > end))) continue;
        const value = ['name', 'title'].includes(field) ? rule.text : rule.text.replaceAll('&', '&amp;');
        if (value === m[0]) continue;
        edits.push({ start: startOffset + m.index, end: startOffset + end, value });
        matches.push({ field: labels[field], before: m[0], after: rule.text,
          left: source.slice(Math.max(0, m.index - 45), m.index), right: source.slice(end, end + 45) });
      }
    }
    node.children?.forEach(visit);
  }
  visit($.root()[0]);
  // Flag text that only matches after decoding entities or joining inline elements.
  const joined = visible.join('');
  const candidates = [...joined.matchAll(rule.pattern)].filter(m => m[0] !== rule.text);
  if (candidates.length > edits.length) review.push(labels[field]);
  let result = '', cursor = 0;
  for (const edit of edits.sort((a, b) => a.start - b.start)) {
    if (edit.start < cursor) throw new Error('HTML phức tạp, cần kiểm tra thủ công.');
    result += raw.slice(cursor, edit.start) + edit.value;
    cursor = edit.end;
  }
  return result + raw.slice(cursor);
}

function plan(item, input, rule) {
  const product = input.type === 'products';
  const fields = product ? ['description', 'short_description'] : ['content'];
  if (input.includeTitle === true) fields.push(product ? 'name' : 'title');
  if (!product && input.includeExcerpt === true) fields.push('excerpt');
  const matches = [], review = [], before = {}, after = {};
  for (const key of fields) {
    const raw = product ? item[key] : item[key]?.raw;
    if (typeof raw !== 'string') throw new Error('Không đọc được nội dung gốc. Kiểm tra quyền chỉnh sửa.');
    const next = replaceText(raw, key, rule, matches, review);
    if (raw !== next) {
      before[key] = raw;
      after[key] = next;
    }
  }
  const title = (product ? item.name : item.title?.raw) || '#' + item.id;
  // Rendered WordPress fields can contain dynamic shortcodes and nonces.
  const token = hash([input.wpUrl, input.type, item.id, title, item.status,
    item.modified_gmt || item.date_modified_gmt, before, after]);
  return { before, after, preview: { id: item.id, title, status: item.status, matches, review, token } };
}

export async function previewPage(input) {
  const { request } = connection(input);
  const rule = rules(input);
  const { page, status } = input;
  if (!Number.isSafeInteger(page) || page < 1 ||
    !['publish', 'draft', 'pending', 'private', 'any'].includes(status)) throw new Error('Bộ lọc không hợp lệ.');
  const params = new URLSearchParams({ page, status, per_page: 50, orderby: 'id', order: 'asc' });
  const { data, pages } = await request('?' + params);
  if (!Array.isArray(data)) throw new Error('WordPress trả về danh sách không hợp lệ.');
  if (!pages && data.length === 50) throw new Error('Thiếu X-WP-TotalPages, không thể xác nhận đủ số trang.');
  const rows = data.map(item => plan(item, input, rule).preview).filter(row => row.matches.length || row.review.length);
  return { rows, scanned: data.length, pages: pages || 1 };
}

function sameFields(item, expected, product) {
  return Object.entries(expected).every(([key, value]) =>
    (product ? item[key] : item[key]?.raw) === value);
}

const locks = new Set();
export async function changeOne(input, undo = false) {
  const { request, product, directory, site } = connection(input);
  const { id, batch } = input;
  if (!Number.isSafeInteger(id) || id < 1 || !/^[a-f0-9-]{36}$/.test(String(batch))) {
    throw new Error('Mã bài hoặc đợt cập nhật không hợp lệ.');
  }
  const lock = [site, input.type, id].join('|');
  if (locks.has(lock)) throw new Error('Bài này đang được cập nhật.');
  locks.add(lock);
  try {
    const folder = join(directory, batch);
    const file = join(folder, id + '.json');
    const path = '/' + id;
    const current = (await request(path)).data;
    if (current.id !== id) throw new Error('WordPress trả về sai ID.');
    let patch;
    if (undo) {
      const saved = JSON.parse(await readFile(file, 'utf8'));
      if (sameFields(current, saved.before, product)) return { ok: true, unchanged: true };
      if (!sameFields(current, saved.after, product)) throw new Error('Nội dung đã đổi. Bỏ qua để tránh ghi đè.');
      patch = saved.before;
    } else {
      const { before, after, preview } = plan(current, input, rules(input));
      if (!preview.matches.length || preview.token !== input.token) {
        throw new Error('Bài hoặc yêu cầu đã thay đổi. Hãy quét lại.');
      }
      await mkdir(folder, { recursive: true, mode: 0o700 });
      await writeFile(file, JSON.stringify({ before, after }), { flag: 'wx', mode: 0o600 });
      patch = after;
    }
    await request(path, patch);
    const verified = (await request(path)).data;
    if (verified.id !== id || !sameFields(verified, patch, product)) {
      throw new Error('WordPress lưu khác bản xem trước. Kiểm tra bài và bản sao lưu.');
    }
    return { ok: true };
  } finally {
    locks.delete(lock);
  }
}

export async function backups(input) {
  const { directory } = connection(input);
  const list = async path => readdir(path).catch(err => {
    if (err.code === 'ENOENT') return [];
    throw err;
  });
  const batches = [];
  for (const batch of await list(directory)) {
    if (!/^[a-f0-9-]{36}$/.test(batch)) continue;
    const ids = (await list(join(directory, batch))).filter(f => /^\d+\.json$/.test(f)).map(f => parseInt(f, 10));
    if (ids.length) batches.push({ batch, ids, time: (await stat(join(directory, batch))).mtimeMs });
  }
  return batches.sort((a, b) => b.time - a.time);
}
