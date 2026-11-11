// E2E用: CircleNote の Router Worker の振る舞いを再現する小さなプロキシ。
// - /vram-calculator/... へのリクエストは、プレフィックスを除去して Pages（vite preview）へ転送する
// - /vram-calculator（末尾スラッシュなし）は /vram-calculator/ へ 301
// - それ以外のパスはポータルの担当なので 404 を返す（アプリが誤って / 直下を読みに行くと検出できる）
// レスポンスヘッダー（CSP など）はそのまま返す。
import http from 'node:http';

const PREFIX = '/vram-calculator';
const listenPort = Number(process.env.PROXY_PORT ?? 4174);
const upstreamPort = Number(process.env.UPSTREAM_PORT ?? 4173);

const server = http.createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');

  if (url.pathname === PREFIX) {
    response.writeHead(301, { Location: `${PREFIX}/${url.search}` });
    response.end();
    return;
  }

  if (!url.pathname.startsWith(`${PREFIX}/`)) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('not served by vram-calculator');
    return;
  }

  const upstreamPath = `${url.pathname.slice(PREFIX.length)}${url.search}`;
  const upstream = http.request(
    {
      host: 'localhost', // vite preview の待ち受け（IPv4/IPv6 のどちらか）に合わせる
      port: upstreamPort,
      path: upstreamPath,
      method: request.method,
      headers: { ...request.headers, host: `localhost:${upstreamPort}` },
    },
    (upstreamResponse) => {
      response.writeHead(upstreamResponse.statusCode ?? 502, upstreamResponse.headers);
      upstreamResponse.pipe(response);
    },
  );
  upstream.on('error', () => {
    response.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('upstream error');
  });
  request.pipe(upstream);
});

server.listen(listenPort, () => {
  console.log(`prefix proxy: http://localhost:${listenPort}${PREFIX}/ -> http://localhost:${upstreamPort}/`);
});
