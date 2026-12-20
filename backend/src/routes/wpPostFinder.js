import { Router } from 'express';
import { searchWpPosts } from '../services/wpPostFinder.js';
import { previewPage, changeOne, backups } from '../services/wpReplace.js';

const router = Router();

function getErrorStatus(error) {
  return /Thiếu|Cần|không hợp lệ|required/i.test(error?.message || '') ? 400 : 500;
}

function readPayload(body = {}) {
  return {
    wpUrl: body.wpUrl,
    wpUsername: body.wpUsername,
    wpAppPassword: body.wpAppPassword,
    phrase: body.phrase,
    maxItems: body.maxItems,
    status: body.status,
  };
}

router.post('/search', async (req, res) => {
  try {
    const result = await searchWpPosts(readPayload(req.body));
    res.json(result);
  } catch (err) {
    const status = getErrorStatus(err);
    if (status >= 500) {
      console.error('WP post finder error:', err);
    }
    res.status(status).json({ error: err.message });
  }
});

for (const [path, handler] of Object.entries({
  preview: previewPage, apply: changeOne, undo: body => changeOne(body, true), backups,
})) {
  router.post('/' + path, async (req, res) => {
    try {
      res.json(await handler(req.body));
    } catch (err) {
      const message = err.path ? 'Không thể đọc hoặc ghi bản sao lưu. Kiểm tra quyền lưu tệp và mã đợt.' : err.message;
      res.status(400).json({ error: message });
    }
  });
}

export default router;
