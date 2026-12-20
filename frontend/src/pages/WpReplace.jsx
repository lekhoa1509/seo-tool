import React, { useEffect, useRef, useState } from 'react';
import { Search, RotateCcw, Loader2 } from 'lucide-react';
import { wpPostFinderAPI as api } from '../utils/api';

const types = { posts: 'Bài viết', pages: 'Trang', products: 'Sản phẩm WooCommerce' };
const statuses = { publish: 'Đã xuất bản', any: 'Tất cả', draft: 'Bản nháp', private: 'Riêng tư', pending: 'Chờ duyệt' };
const stored = key => localStorage.getItem(key) || '';

export default function WpReplace({ initial, busy, setBusy }) {
  const [form, setForm] = useState({
    wpUrl: initial.wpUrl, wpUsername: initial.wpUsername, wpAppPassword: initial.wpAppPassword,
    wooConsumerKey: stored('woo_consumer_key'), wooConsumerSecret: stored('woo_consumer_secret'),
    type: 'posts', status: 'publish', variants: '', replacement: '', includeTitle: false, includeExcerpt: false,
  });
  const [preview, setPreview] = useState(null);
  const [chosen, setChosen] = useState(new Set());
  const [history, setHistory] = useState(null);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);
  const stop = useRef(false);
  useEffect(() => {
    stop.current = false;
    return () => { stop.current = true; };
  }, []);

  const product = form.type === 'products';
  const connection = {
    type: form.type, wpUrl: form.wpUrl.trim(),
    ...(product ? { wooConsumerKey: form.wooConsumerKey.trim(), wooConsumerSecret: form.wooConsumerSecret.trim() }
      : { wpUsername: form.wpUsername.trim(), wpAppPassword: form.wpAppPassword.trim() }),
  };
  const query = { ...connection, status: form.status, variants: form.variants, replacement: form.replacement,
    includeTitle: form.includeTitle, includeExcerpt: form.includeExcerpt };

  function field(key, checkbox = false) {
    const prop = checkbox ? 'checked' : 'value';
    return { [prop]: form[key], onChange: e => {
      setForm({ ...form, [key]: e.target[prop] });
      setPreview(null);
      setHistory(null);
      setReport(null);
      setError('');
      setChosen(new Set());
    } };
  }

  async function run(action) {
    if (busy) return;
    stop.current = false;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setProgress('');
      setBusy(false);
    }
  }

  async function scan() {
    setPreview(null);
    setChosen(new Set());
    let pages = 1, scanned = 0;
    const rows = [];
    for (let page = 1; page <= pages; page++) {
      if (stop.current) return;
      setProgress('Đang quét trang ' + page + ' / ' + pages + ' · ' + scanned + ' mục');
      const result = await api.preview({ ...query, page });
      pages = result.pages;
      scanned += result.scanned;
      rows.push(...result.rows);
    }
    if (!stop.current) setPreview({ scanned, rows });
  }

  const rows = preview?.rows || [];
  const eligible = rows.filter(r => r.matches.length);
  const selected = eligible.filter(r => chosen.has(r.id));
  const count = items => items.reduce((n, row) => n + row.matches.length, 0);

  async function change(batchInfo) {
    const undo = Boolean(batchInfo);
    const items = undo ? batchInfo.ids.map(id => ({ id })) : selected;
    const verb = undo ? 'Hoàn tác' : 'Cập nhật';
    const details = undo ? new Date(batchInfo.time).toLocaleString('vi-VN')
      : count(items) + ' vị trí → “' + form.replacement.trim() + '”';
    if (!items.length || !window.confirm(verb + ' ' + items.length + ' mục trên ' + connection.wpUrl +
      '?\n' + types[form.type] + ' · ' + details + '\nThao tác sẽ ghi trực tiếp lên website.')) return;
    const batch = batchInfo?.batch || crypto.randomUUID();
    setPreview(null);
    setReport(null);
    const errors = [];
    let done = 0, unchanged = 0;
    for (const { id, token } of items) {
      if (stop.current) break;
      setProgress(verb + ' ' + (done + unchanged + errors.length + 1) + ' / ' + items.length);
      try {
        const result = undo ? await api.undo({ ...connection, batch, id })
          : await api.apply({ ...query, batch, id, token });
        if (result.unchanged) unchanged++;
        else done++;
      } catch (err) {
        errors.push('#' + id + ' · ' + err.message);
      }
    }
    setReport({ verb, done, unchanged, errors, skipped: items.length - done - unchanged - errors.length });
    if (stop.current) return;
    setHistory(await api.backups(connection));
    if (!undo) await scan();
  }

  function credentials(key, label, secret = false) {
    return <label className="block"><span className="label">{label}</span>
      <input className="input" type={secret ? 'password' : 'text'} autoComplete="off" required {...field(key)} />
    </label>;
  }

  return (
    <div className="space-y-4">
      <form onSubmit={e => { e.preventDefault(); setReport(null); run(scan); }}>
        <fieldset disabled={busy} className="card space-y-4 p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <label><span className="label">Website WordPress</span>
              <input type="url" required className="input" placeholder="https://example.com" {...field('wpUrl')} />
            </label>
            <label><span className="label">Loại nội dung</span>
              <select className="input" {...field('type')}>
                {Object.entries(types).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            {product ? credentials('wooConsumerKey', 'WooCommerce Consumer Key') : credentials('wpUsername', 'WordPress Username')}
            {product ? credentials('wooConsumerSecret', 'WooCommerce Consumer Secret', true)
              : credentials('wpAppPassword', 'WordPress Application Password', true)}
            <label><span className="label">Nội dung cũ · mỗi cách viết một dòng</span>
              <textarea className="input" rows={3} required placeholder={'123 Đường A, Quận 1\n123 đường A, Q.1'} {...field('variants')} />
            </label>
            <div className="space-y-3">
              <label className="block"><span className="label">Thay bằng</span>
                <input className="input" required maxLength={1000} placeholder="Địa chỉ mới" {...field('replacement')} />
              </label>
              <label className="block"><span className="label">Trạng thái</span>
                <select className="input" {...field('status')}>
                  {Object.entries(statuses).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </label>
            </div>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <span>{product ? 'Mô tả và mô tả ngắn' : 'Nội dung bài'}</span>
            <label><input type="checkbox" {...field('includeTitle', true)} /> Thêm tiêu đề</label>
            {!product && <label><input type="checkbox" {...field('includeExcerpt', true)} /> Thêm tóm tắt</label>}
          </div>
          <p className="text-xs leading-5 text-slate-500">
            Khớp cụm từ liền mạch, không phân biệt hoa thường và số khoảng trắng. Nhập riêng các biến thể dấu câu hoặc không dấu.
            Không sửa thuộc tính HTML, URL trong thẻ liên kết, nội dung chia giữa nhiều thẻ hay dữ liệu trình dựng trang.
          </p>
          <div className="flex flex-wrap gap-3">
            <button className="btn-primary"><Search size={16} /> Quét và xem trước</button>
            <button type="button" className="btn-secondary" onClick={() => run(async () => setHistory(await api.backups(connection)))}>
              <RotateCcw size={16} /> Lịch sử sao lưu
            </button>
          </div>
        </fieldset>
      </form>
      {busy && <div className="card flex items-center gap-3 p-4 text-sm" role="status">
        <Loader2 size={16} className="animate-spin" /> {progress || 'Đang tải…'}
        <button className="btn-secondary ml-auto" onClick={() => { stop.current = true; }}>Dừng sau mục này</button>
      </div>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {report && <div className="card space-y-2 p-4 text-sm">
        <strong>{report.verb} thành công {report.done} · Đã ở bản gốc {report.unchanged} · Chưa chạy {report.skipped} · Cần kiểm tra {report.errors.length}</strong>
        {report.errors.map(msg => <p key={msg} className="text-red-700">{msg}</p>)}
      </div>}
      {history && <details className="card p-4 text-sm" open>
        <summary className="cursor-pointer font-semibold">Sao lưu · {types[form.type]} · {history.length} đợt</summary>
        <p className="my-2 text-xs text-slate-500">Lưu trên máy chạy backend theo website và thông tin đăng nhập hiện tại.
          Hoàn tác bỏ qua nội dung đã chỉnh sửa sau đợt cập nhật.</p>
        {history.map(entry => <div key={entry.batch} className="flex flex-wrap items-center justify-between gap-2 border-t py-2">
          <span>{new Date(entry.time).toLocaleString('vi-VN')} · {entry.ids.length} bản sao</span>
          <button disabled={busy} className="btn-secondary" onClick={() => run(() => change(entry))}>Hoàn tác đợt này</button>
        </div>)}
      </details>}
      {preview && <section className="card divide-y text-sm">
        <div className="space-y-3 p-4">
          <h2 className="font-semibold">Đã quét {preview.scanned} mục · {rows.length} mục khớp · {count(rows)} vị trí</h2>
          {rows.some(r => r.review.length) && <p className="text-amber-800">
            {rows.filter(r => r.review.length).length} mục cần kiểm tra thủ công. Chỉ những vị trí có xem trước mới được thay.
          </p>}
          {!!eligible.length && <div className="flex flex-wrap items-center justify-between gap-3">
            <label><input type="checkbox" disabled={busy} checked={selected.length === eligible.length}
              onChange={e => setChosen(new Set(e.target.checked ? eligible.map(r => r.id) : []))} /> Chọn tất cả</label>
            <button disabled={busy || !selected.length} className="btn-primary" onClick={() => run(() => change())}>
              Sao lưu và thay {count(selected)} vị trí trong {selected.length} mục
            </button>
          </div>}
        </div>
        {rows.map(row => <article key={row.id} className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="font-medium"><input type="checkbox" disabled={busy || !row.matches.length} checked={chosen.has(row.id)}
              onChange={e => {
                const next = new Set(chosen);
                if (e.target.checked) next.add(row.id);
                else next.delete(row.id);
                setChosen(next);
              }} /> {row.title} · #{row.id} · {statuses[row.status] || row.status} · {row.matches.length} vị trí</label>
            <a className="text-primary-700" target="_blank" rel="noreferrer"
              href={connection.wpUrl.replace(/\/+$/, '') + '/wp-admin/post.php?post=' + row.id + '&action=edit'}>Mở trong WP ↗</a>
          </div>
          {!!row.review.length && <p className="text-amber-800">Kiểm tra thủ công phần {row.review.join(', ')}.
            Có thể cụm từ nằm giữa nhiều thẻ HTML hoặc chứa ký tự đặc biệt.</p>}
          {row.matches.map((m, i) => <div key={i} className="break-words rounded-lg bg-slate-50 p-3 leading-6">
            <div className="text-xs text-slate-500">{m.field}</div>
            {m.left}<del className="bg-red-100 text-red-800">{m.before}</del>{' '}
            <ins className="bg-emerald-100 text-emerald-800 no-underline">{m.after}</ins>{m.right}
          </div>)}
        </article>)}
      </section>}
    </div>
  );
}
