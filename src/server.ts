import fs from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { isInside, readDesign, type Design } from './design.js';
import { isThisComputer, networkAddresses, newKey, sameKey } from './network.js';
import { ToolError } from './output.js';
import { LIVE_JS } from './view/live.js';
import { messagePage, startPage } from './view/start.js';

const TYPES: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  mjs: 'text/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
  woff2: 'font/woff2',
  woff: 'font/woff',
  ttf: 'font/ttf',
  otf: 'font/otf',
  mp4: 'video/mp4',
  webm: 'video/webm',
};

export interface ServeOptions {
  port?: number;
  /** Origins that may show the pages in a frame. */
  embed?: string[];
  /** Also for other devices in the network, with a key. */
  wifi?: boolean;
  /** Pages load again when a file changes. Off while pictures are taken. */
  reload?: boolean;
}

export interface LiveServer {
  address: string;
  wifi?: string;
  close(): Promise<void>;
}

export async function startServer(folder: string, opts: ServeOptions = {}): Promise<LiveServer> {
  const { folder: root } = readDesign(folder);
  const reload = opts.reload ?? true;
  const networks = opts.wifi ? networkAddresses() : [];
  if (opts.wifi && networks.length === 0) throw new ToolError('This computer is not in a network. Start without --wifi.');
  const key = newKey();
  const policy = [
    "default-src 'self' data: blob:",
    "script-src 'self' 'unsafe-inline' blob:",
    "style-src 'self' 'unsafe-inline'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // 'self': the start page shows the pages in a frame.
    ["frame-ancestors 'self'", ...(opts.embed ?? []).map(originOf)].join(' '),
  ].join('; ');

  // The start time is part of it, so that open pages also notice a new server on the same port.
  const started = Date.now().toString(36);
  let changes = 0;
  /** File to the count of its last change, so that the start page can mark it. */
  const changed = new Map<string, number>();
  const version = (): string => `${started}-${changes}`;
  const watcher = reload
    ? fs.watch(root, { recursive: true }, (_event, name) => {
        const file = name?.replaceAll('\\', '/') ?? '';
        // Pictures of a check and of an export do not change the design.
        if (file.startsWith('.') || /^export(\/[^/]+\.png)?$/i.test(file)) return;
        changes++;
        if (isServed(file)) changed.set(file, changes);
      })
    : undefined;
  watcher?.on('error', () => watcher.close()); // for example when the folder is deleted

  let hosts = new Set<string>();
  let cookie = '';
  let exporting = false;

  const server = http.createServer((req, res) => {
    const headers: http.OutgoingHttpHeaders = {
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'content-security-policy': policy,
    };
    const send = (status: number, type: string, body: string): void => {
      res.writeHead(status, { ...headers, 'content-type': TYPES[type] ?? 'text/plain; charset=utf-8', 'content-length': Buffer.byteLength(body) });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    const page = (html: string): void => send(200, 'html', withLiveScript(html, reload ? version() : ''));

    // A foreign site could otherwise reach this server through its own name.
    if (!hosts.has((req.headers.host ?? '').toLowerCase())) return send(403, 'text', 'Unknown host');
    const [rawPath, query = ''] = (req.url ?? '/').split('?', 2);
    if (!isThisComputer(req.socket.remoteAddress)) {
      const fromCookie = req.headers.cookie?.split('; ').find((c) => c.startsWith(`${cookie}=`))?.slice(cookie.length + 1);
      if (sameKey(new URLSearchParams(query).get('key'), key)) headers['set-cookie'] = `${cookie}=${key}; Path=/; HttpOnly; SameSite=Strict`;
      else if (!sameKey(fromCookie, key)) return send(403, 'text', 'Open the full address with the key');
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      headers.allow = 'GET, HEAD';
      return send(405, 'text', 'Not allowed');
    }

    let rel: string;
    try {
      rel = decodeURIComponent(rawPath).slice(1);
    } catch {
      return send(404, 'text', 'Not found');
    }
    if (rel === 'favicon.ico') return void res.writeHead(204, headers).end();
    if (rel === '_ds/live.js') return send(200, 'js', LIVE_JS);
    if (rel === '_ds/version') return send(200, 'text', version());
    if (rel === '_ds/changes') return send(200, 'json', JSON.stringify(Object.fromEntries(changed)));
    if (rel === '_ds/export') {
      // It starts a browser and writes files, so only the start page on this computer may ask, and only once at a time.
      if (!isThisComputer(req.socket.remoteAddress)) return send(403, 'text', 'Export works only on the computer that runs the live view.');
      if (req.method !== 'GET' || req.headers['sec-fetch-site'] !== 'same-origin') return send(403, 'text', 'Not allowed');
      if (exporting) return send(409, 'text', 'Another export is still running.');
      exporting = true;
      void import('./export.js')
        .then(({ exportPictures }) => exportPictures(root, new URLSearchParams(query).getAll('picture')))
        .then(
          (saved) => send(200, 'json', JSON.stringify(saved)),
          (err: Error) => send(500, 'text', err.message),
        )
        .finally(() => { exporting = false; });
      return;
    }
    if (rel === '' || rel === '_ds/pages') {
      let design: Design;
      try {
        design = readDesign(root);
      } catch (err) {
        return page(messagePage('The design cannot be shown', (err as Error).message));
      }
      return rel === '' ? send(200, 'html', startPage(design, version())) : send(200, 'json', JSON.stringify(design.pages));
    }

    const file = findFile(root, rel);
    if (!file) {
      const planned = plannedPage(root, rel);
      return planned ? page(messagePage(planned.title, 'This page is not designed yet.')) : send(404, 'text', 'Not found');
    }
    const type = path.extname(file).slice(1).toLowerCase();
    try {
      if (type === 'html') return page(fs.readFileSync(file, 'utf8'));
      sendFile(req, res, file, { ...headers, 'content-type': TYPES[type] });
    } catch {
      send(404, 'text', 'Not found'); // deleted or locked in this moment
    }
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', (err: NodeJS.ErrnoException) => {
      watcher?.close();
      reject(new ToolError(['EADDRINUSE', 'EACCES'].includes(err.code ?? '') ? `Port ${opts.port} is in use. Choose another one with --port.` : err.message));
    });
    server.listen(opts.port ?? 0, opts.wifi ? '0.0.0.0' : '127.0.0.1', resolve);
  });
  const { port } = server.address() as AddressInfo;
  // Cookies are shared between ports, so two servers need two names.
  cookie = `ds-key-${port}`;
  hosts = new Set(['127.0.0.1', 'localhost', ...networks].map((host) => `${host}:${port}`));

  return {
    address: `http://127.0.0.1:${port}/`,
    wifi: opts.wifi ? `http://${networks[0]}:${port}/?key=${key}` : undefined,
    close: () =>
      new Promise((resolve) => {
        watcher?.close();
        server.close(() => resolve());
        server.closeAllConnections();
      }),
  };
}

function originOf(text: string): string {
  const origin = URL.canParse(text) ? new URL(text).origin : 'null';
  if (!/^https?:\/\//.test(origin)) throw new ToolError(`--embed needs an address such as http://127.0.0.1:4317, and got "${text}".`);
  return origin;
}

const isServed = (rel: string): boolean =>
  isInside(rel) && Object.hasOwn(TYPES, path.extname(rel).slice(1).toLowerCase()) && rel.toLowerCase() !== 'design.json';

/** A served file of the design. Links are refused, because they could lead out of the folder. */
function findFile(root: string, rel: string): string | undefined {
  if (!isServed(rel)) return undefined;
  const file = path.join(root, rel);
  try {
    return fs.realpathSync(file) === file && fs.statSync(file).isFile() ? file : undefined;
  } catch {
    return undefined;
  }
}

function plannedPage(root: string, rel: string): { title: string } | undefined {
  try {
    return readDesign(root).pages.find((p) => p.file === rel && !p.exists);
  } catch {
    return undefined; // design.json is broken: the start page says so
  }
}

function withLiveScript(html: string, version: string): string {
  const tag = `<script src="/_ds/live.js" data-version="${version}"></script>`;
  const at = [...html.matchAll(/<\/body>/gi)].at(-1)?.index;
  return at === undefined ? html + tag : html.slice(0, at) + tag + html.slice(at);
}

/** With parts of a file, because phones play a video only that way. */
function sendFile(req: http.IncomingMessage, res: http.ServerResponse, file: string, headers: http.OutgoingHttpHeaders): void {
  const { size } = fs.statSync(file);
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
  const start = range ? Number(range[1]) : 0;
  const end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  const partial = range !== null && start <= end;
  res.writeHead(partial ? 206 : 200, {
    ...headers,
    'accept-ranges': 'bytes',
    'content-length': partial ? end - start + 1 : size,
    ...(partial && { 'content-range': `bytes ${start}-${end}/${size}` }),
  });
  if (req.method === 'HEAD' || size === 0) return void res.end();
  fs.createReadStream(file, partial ? { start, end } : {})
    .on('error', () => res.destroy())
    .pipe(res);
}
