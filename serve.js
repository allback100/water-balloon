// 개발 확인용 로컬 서버: node serve.js
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
http.createServer((req, res) => {
  const name = path.basename(req.url.split('?')[0]) || 'index.html', ext = path.extname(name);
  fs.readFile(path.join(__dirname, name), (err, data) => {
    if (err || !type[ext]) return res.writeHead(404).end();
    res.writeHead(200, { 'content-type': type[ext] + '; charset=utf-8', 'cache-control': 'no-store' }).end(data);
  });
}).listen(5191, '127.0.0.1');
