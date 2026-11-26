// 管理接口（只有站主自己用）
//   GET    /api/manage/danmaku        → 列出全部留言（含 IP 哈希）
//   DELETE /api/manage/danmaku/{id}   → 删掉一条
//
// 路径叫 manage 不叫 admin：Azure Functions 的 host 把 admin 当内置管理段保留，
// route 以 admin 开头会被静默丢掉——不报错、也不出现在函数列表里，线上表现是
// 一个空 body 的 404（踩过）。函数名同样不能以 admin 开头。
//
// 鉴权：请求头 Authorization: Bearer <ADMIN_TOKEN>，令牌存在函数应用的环境变量里，
// 不进仓库、不进前端包。没配 ADMIN_TOKEN 时整个接口直接 503，不会裸奔。

import { app } from '@azure/functions';
import { timingSafeEqual } from 'node:crypto';
import { ensureTable, listAllMessages, deleteMessage, isValidRowKey } from '../store.js';
import { corsHeaders } from '../cors.js';

const METHODS = 'GET, DELETE, OPTIONS';

function jsonHeaders(origin) {
  return { ...corsHeaders(origin, METHODS), 'Content-Type': 'application/json; charset=utf-8' };
}

// 定长比较，避免用 === 逐字符比较带来的时序差异
function safeEqual(a, b) {
  const ba = Buffer.from(String(a), 'utf8');
  const bb = Buffer.from(String(b), 'utf8');
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

function authorized(req) {
  const expected = process.env.ADMIN_TOKEN;
  if (!expected) return 'unset';
  const header = req.headers.get('authorization') || '';
  const token = header.replace(/^Bearer\s+/i, '').trim();
  if (!token) return 'missing';
  return safeEqual(token, expected) ? 'ok' : 'bad';
}

app.http('manage-danmaku', {
  methods: ['GET', 'DELETE', 'OPTIONS'],
  authLevel: 'anonymous',
  route: 'manage/danmaku/{id?}',
  handler: async (req, context) => {
    const origin = req.headers.get('origin') || '';
    const headers = jsonHeaders(origin);

    if (req.method === 'OPTIONS') return { status: 204, headers };

    const auth = authorized(req);
    if (auth === 'unset') {
      return { status: 503, headers, jsonBody: { ok: false, message: '服务端未配置 ADMIN_TOKEN' } };
    }
    if (auth !== 'ok') {
      // 401 不带任何提示细节，免得被拿来试令牌
      return { status: 401, headers, jsonBody: { ok: false, message: '令牌无效' } };
    }

    try {
      await ensureTable();

      if (req.method === 'GET') {
        const items = await listAllMessages(500);
        // 管理页要看到刚发生的事，不能走公开接口那 30 秒缓存
        return {
          status: 200,
          headers: { ...headers, 'Cache-Control': 'no-store' },
          jsonBody: { ok: true, items },
        };
      }

      // ---- DELETE ----
      const id = req.params?.id || '';
      if (!isValidRowKey(id)) {
        return { status: 400, headers, jsonBody: { ok: false, message: 'id 格式不对' } };
      }
      const removed = await deleteMessage(id);
      if (!removed) {
        return { status: 404, headers, jsonBody: { ok: false, message: '这条已经不在了' } };
      }
      return { status: 200, headers, jsonBody: { ok: true, id } };
    } catch (e) {
      context.error('manage-danmaku error', e);
      return { status: 500, headers, jsonBody: { ok: false, message: '服务器出错，看函数日志' } };
    }
  },
});
