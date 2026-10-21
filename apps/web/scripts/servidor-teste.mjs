// Servidor de TESTE do pacote da hospedagem (apps/web/hospedagem), parecido com o Apache da
// Locaweb: arquivos estáticos, regras do .htaccess e a API em PHP via php-cgi (uma requisição
// por processo, como o PHP em CGI). Não vai para a hospedagem.
//
//   INTRANET_CONFIG=<config.php de teste> node apps/web/scripts/servidor-teste.mjs [porta]
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'hospedagem');
const PORTA = Number(process.argv[2] ?? 8080);
const PHP_CGI = process.env.PHP_CGI ?? 'php-cgi';
const PHP_ARGS = (process.env.PHP_ARGS ?? '').split(' ').filter(Boolean);

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
};

const CABECALHOS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
  'Content-Security-Policy':
    "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
};

function php(req, res, script) {
  const corpo = [];
  req.on('data', (c) => corpo.push(c));
  req.on('end', () => {
    const dados = Buffer.concat(corpo);
    const [caminho, qs = ''] = req.url.split('?');
    const env = {
      ...process.env,
      GATEWAY_INTERFACE: 'CGI/1.1',
      REDIRECT_STATUS: '200',
      REQUEST_METHOD: req.method,
      REQUEST_URI: req.url,
      SCRIPT_NAME: caminho,
      SCRIPT_FILENAME: script,
      QUERY_STRING: qs,
      CONTENT_TYPE: req.headers['content-type'] ?? '',
      CONTENT_LENGTH: String(dados.length),
      DOCUMENT_ROOT: RAIZ,
      SERVER_NAME: 'localhost',
      SERVER_PORT: String(PORTA),
      SERVER_PROTOCOL: 'HTTP/1.1',
      REMOTE_ADDR: req.socket.remoteAddress?.replace(/^::ffff:/, '') ?? '127.0.0.1',
    };
    for (const [k, v] of Object.entries(req.headers)) {
      env['HTTP_' + k.toUpperCase().replace(/-/g, '_')] = Array.isArray(v) ? v.join(', ') : v;
    }
    const p = spawn(PHP_CGI, PHP_ARGS, { env });
    const saida = [];
    p.stdout.on('data', (c) => saida.push(c));
    p.stderr.on('data', (c) => process.stderr.write(c));
    p.on('close', () => {
      const tudo = Buffer.concat(saida);
      const fim = tudo.indexOf('\r\n\r\n');
      const cab = tudo.subarray(0, fim).toString().split('\r\n');
      let status = 200;
      const headers = {};
      for (const l of cab) {
        const i = l.indexOf(':');
        const k = l.slice(0, i).trim();
        if (i < 1 || !/^[\w-]+$/.test(k)) continue;
        const v = l.slice(i + 1).trim();
        if (k.toLowerCase() === 'status') status = Number(v.split(' ')[0]);
        else if (k.toLowerCase() === 'set-cookie') (headers['Set-Cookie'] ??= []).push(v);
        else headers[k] = v;
      }
      res.writeHead(status, { ...CABECALHOS, ...headers });
      res.end(tudo.subarray(fim + 4));
    });
    p.stdin.end(dados);
  });
}

createServer((req, res) => {
  const caminho = decodeURIComponent(req.url.split('?')[0]);
  if (caminho.includes('/_lib') || /\/\./.test(caminho)) {
    res.writeHead(403, CABECALHOS).end();
    return;
  }
  const alvo = normalize(join(RAIZ, caminho));
  if (!alvo.startsWith(RAIZ + sep) && alvo !== RAIZ) {
    res.writeHead(403).end();
    return;
  }
  const ehPasta = existsSync(alvo) && statSync(alvo).isDirectory();
  if (ehPasta && !caminho.endsWith('/')) {
    const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
    res.writeHead(301, { Location: caminho + '/' + qs }).end();
    return;
  }
  if (ehPasta && existsSync(join(alvo, 'index.php'))) return php(req, res, join(alvo, 'index.php'));
  if (!ehPasta && alvo.endsWith('.php') && existsSync(alvo)) return php(req, res, alvo);
  const arquivo = ehPasta ? join(alvo, 'index.html') : alvo;
  if (existsSync(arquivo) && statSync(arquivo).isFile()) {
    res.writeHead(200, {
      ...CABECALHOS,
      'Content-Type': TIPOS[extname(arquivo)] ?? 'application/octet-stream',
    });
    createReadStream(arquivo).pipe(res);
    return;
  }
  res.writeHead(404, { ...CABECALHOS, 'Content-Type': TIPOS['.html'] });
  const p404 = join(RAIZ, 'intranet', '404.html');
  if (existsSync(p404)) createReadStream(p404).pipe(res);
  else res.end();
}).listen(PORTA, () => console.log(`Servidor de teste em http://localhost:${PORTA}/intranet/`));
