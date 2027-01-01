// 개발 확인용 로컬 서버: node serve.js
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
http.createServer((req, res) => {
  const url = req.url.split('?')[0], file = path.join(__dirname, url === '/' ? 'index.html' : url), ext = path.extname(file);
  if (!type[ext] || !file.startsWith(__dirname + path.sep)) return res.writeHead(404).end();
  fs.readFile(file, (err, data) => {
    if (err) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': type[ext] + (/^text/.test(type[ext]) ? '; charset=utf-8' : ''), 'cache-control': 'no-store' }).end(data);
  });
}).listen(5191, '127.0.0.1');
