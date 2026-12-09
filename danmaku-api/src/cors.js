// 跨域白名单与响应头，公开接口与管理接口共用一份，
// 免得两处各写一遍、以后改域名漏掉一边。

export const ALLOWED = [
  'https://oio.xyz.ci',
  'https://soloshow.eu.cc',
  'https://www.soloshow.eu.cc',
  'https://chorus7.github.io',
  'http://127.0.0.1:8123',
  'http://localhost:8123',
];

export function corsHeaders(origin, methods = 'GET, POST, OPTIONS') {
  const allow = ALLOWED.includes(origin) ? origin : ALLOWED[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': methods,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}
