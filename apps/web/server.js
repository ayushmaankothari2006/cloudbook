const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const PORT = Number(process.env.PORT) || 3000;
const WEB_ROOT = __dirname;
const REPO_ROOT = path.resolve(__dirname, '..', '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon'
};

const COMPRESSIBLE_EXTS = new Set(['.html', '.css', '.js', '.json', '.svg']);
const IMMUTABLE_ASSET_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.svg']);

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://cdn.jsdelivr.net",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' data: blob: https:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://cdn.jsdelivr.net",
    "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://codesandbox.io https://stackblitz.com",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'self'"
  ].join('; ')
};

const ALLOWED_WEB_FILES = new Set([
  'index.html',
  'auth.html',
  'login.html',
  'signup.html',
  'favicon.ico'
]);
const ALLOWED_WEB_DIRS = new Set(['src', 'assets']);

const ROUTE_ALIASES = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/auth': 'auth.html',
  '/auth.html': 'auth.html',
  '/login': 'login.html',
  '/login.html': 'login.html',
  '/signup': 'signup.html',
  '/signup.html': 'signup.html'
};

const sharedPkg = require(path.join(REPO_ROOT, 'packages', 'shared', 'src', 'index.js'));
const CONFIG_JSON_BUF = Buffer.from(
  JSON.stringify({
    supabaseUrl: sharedPkg.SUPABASE.url,
    publishableKey: sharedPkg.SUPABASE.publishableKey,
    storageBucket: sharedPkg.SUPABASE.storageBucket,
    quotaBytes: sharedPkg.STORAGE_QUOTA_BYTES
  })
);

// In-memory static file + Brotli/Gzip cache (invalidates automatically via mtimeMs + size)
const fileCache = new Map();

function buildCacheEntry(filePath, stats, raw) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const etag = `W/"${stats.size.toString(36)}-${Math.trunc(stats.mtimeMs).toString(36)}"`;
  const cacheControl = IMMUTABLE_ASSET_EXTS.has(ext)
    ? 'public, max-age=86400, stale-while-revalidate=604800'
    : 'public, max-age=0, must-revalidate';

  let br = null;
  let gz = null;
  if (COMPRESSIBLE_EXTS.has(ext) && raw.length >= 512) {
    br = zlib.brotliCompressSync(raw, {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 }
    });
    gz = zlib.gzipSync(raw, { level: 6 });
  }

  return {
    mtimeMs: stats.mtimeMs,
    size: stats.size,
    contentType,
    etag,
    cacheControl,
    raw,
    br,
    gz
  };
}

function resolveRequestFile(reqUrl) {
  const rawPath = String(reqUrl || '/').split('?')[0];
  let cleanUrl = '/';
  try {
    cleanUrl = decodeURIComponent(rawPath);
  } catch (e) {
    return { status: 400, filePath: null };
  }

  // Reject null bytes, backslashes, dot-segments, or hidden dotfiles
  if (cleanUrl.includes('\0') || cleanUrl.includes('\\')) {
    return { status: 403, filePath: null };
  }
  const rawSegments = cleanUrl.split('/');
  if (rawSegments.some((seg) => seg === '..' || seg === '.' || (seg.startsWith('.') && seg.length > 1))) {
    return { status: 403, filePath: null };
  }

  const normalized = path.posix.normalize(cleanUrl);
  if (normalized.includes('..')) {
    return { status: 403, filePath: null };
  }

  if (ROUTE_ALIASES[normalized]) {
    return { status: 200, filePath: path.join(WEB_ROOT, ROUTE_ALIASES[normalized]) };
  }

  // Monorepo shared packages (allow only /packages/shared/src/* and /packages/supabase/src/*)
  if (normalized.startsWith('/packages/')) {
    const relPkgPath = normalized.slice(1);
    const pkgParts = relPkgPath.split('/');
    if (
      pkgParts.length >= 4 &&
      (pkgParts[1] === 'shared' || pkgParts[1] === 'supabase') &&
      pkgParts[2] === 'src'
    ) {
      const candidate = path.resolve(REPO_ROOT, relPkgPath);
      const allowedPkgDir = path.join(REPO_ROOT, 'packages', pkgParts[1], 'src') + path.sep;
      if (candidate.startsWith(allowedPkgDir)) {
        return { status: 200, filePath: candidate };
      }
    }
    return { status: 403, filePath: null };
  }

  // Convenience fallback for direct logo filenames requested at root
  if (normalized === '/cloudbook_logo_light_text.png' || normalized === '/cloudbook_logo_dark_text.png') {
    return { status: 200, filePath: path.join(WEB_ROOT, 'assets', normalized.slice(1)) };
  }

  // Web client files inside apps/web (explicit root files, /src/*, or /assets/* only; blocks /server.js & /package.json)
  const relWebPath = normalized.replace(/^\/+/, '');
  const firstSegment = relWebPath.split('/')[0];
  if (!relWebPath || (!ALLOWED_WEB_FILES.has(relWebPath) && !ALLOWED_WEB_DIRS.has(firstSegment))) {
    return { status: 403, filePath: null };
  }

  const webCandidate = path.resolve(WEB_ROOT, relWebPath);
  if (webCandidate.startsWith(WEB_ROOT + path.sep)) {
    return { status: 200, filePath: webCandidate };
  }
  return { status: 403, filePath: null };
}

function sendEntry(req, res, entry) {
  const acceptEnc = String(req.headers['accept-encoding'] || '');
  const headers = {
    ...SECURITY_HEADERS,
    'Content-Type': entry.contentType,
    ETag: entry.etag,
    'Cache-Control': entry.cacheControl,
    Vary: 'Accept-Encoding'
  };

  if (req.headers['if-none-match'] === entry.etag) {
    res.writeHead(304, headers);
    res.end();
    return;
  }

  let body = entry.raw;
  if (entry.br && /\bbr\b/i.test(acceptEnc)) {
    body = entry.br;
    headers['Content-Encoding'] = 'br';
  } else if (entry.gz && /\bgzip\b/i.test(acceptEnc)) {
    body = entry.gz;
    headers['Content-Encoding'] = 'gzip';
  }

  headers['Content-Length'] = body.length;
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, {
      ...SECURITY_HEADERS,
      Allow: 'GET, HEAD',
      'Content-Type': 'text/plain; charset=utf-8'
    });
    res.end('405 Method Not Allowed');
    return;
  }

  let cleanPath = '/';
  try {
    cleanPath = decodeURIComponent(String(req.url || '/').split('?')[0]);
  } catch (e) {
    res.writeHead(400, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('400 Bad Request');
    return;
  }

  if (cleanPath === '/api/health') {
    const body = Buffer.from(
      JSON.stringify({ ok: true, service: 'cloudbook-web', timestamp: new Date().toISOString() })
    );
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Length': body.length
    });
    res.end(req.method === 'HEAD' ? undefined : body);
    return;
  }

  if (cleanPath === '/api/config') {
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Length': CONFIG_JSON_BUF.length
    });
    res.end(req.method === 'HEAD' ? undefined : CONFIG_JSON_BUF);
    return;
  }

  const resolved = resolveRequestFile(req.url);
  if (!resolved.filePath) {
    res.writeHead(resolved.status || 403, {
      ...SECURITY_HEADERS,
      'Content-Type': 'text/plain; charset=utf-8'
    });
    res.end(resolved.status === 400 ? '400 Bad Request' : '403 Forbidden');
    return;
  }
  const filePath = resolved.filePath;

  fs.stat(filePath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      res.writeHead(statErr && statErr.code !== 'ENOENT' ? 500 : 404, {
        ...SECURITY_HEADERS,
        'Content-Type': 'text/plain; charset=utf-8'
      });
      res.end(statErr && statErr.code !== 'ENOENT' ? 'Internal Server Error' : '404 Not Found');
      return;
    }

    const cached = fileCache.get(filePath);
    if (cached && cached.mtimeMs === stats.mtimeMs && cached.size === stats.size) {
      sendEntry(req, res, cached);
      return;
    }

    fs.readFile(filePath, (readErr, raw) => {
      if (readErr) {
        res.writeHead(500, {
          ...SECURITY_HEADERS,
          'Content-Type': 'text/plain; charset=utf-8'
        });
        res.end('Internal Server Error');
        return;
      }
      const entry = buildCacheEntry(filePath, stats, raw);
      fileCache.set(filePath, entry);
      sendEntry(req, res, entry);
    });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`CloudBook web server running at http://localhost:${PORT}/`);
});

module.exports = server;
