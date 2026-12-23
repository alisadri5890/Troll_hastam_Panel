// Clean IPs. Two configs per IP: ports 443 and 8443.
const C = [
  "172.67.130.219",
  "104.21.9.126",
  "www.speedtest.net",
  "8.6.112.165",
  "chatgpt.com",
  "grok.com",
  "npmjs.com",
  "openai.com",
  "chess.com",
];

const TELEGRAM_LINK = '<a href="https://t.me/troll_hastam">@Troll_hastam</a>';

function L(a) { return a.includes(":") ? `[${a}]` : a; }

function link({ uuid, host, address, port, path }) {
  const q = new URLSearchParams();
  q.set("encryption", "none");
  q.set("security", "tls");
  q.set("type", "ws");
  q.set("sni", host);
  q.set("fp", "chrome");
  q.set("alpn", "http/1.1");
  q.set("host", host);
  q.set("path", path);
  const n = encodeURIComponent(`@Troll_Hastam - ${address}-${port}`);
  return `${atob("dmxlc3M6Ly8=")}${uuid}@${L(address)}:${port}?${q.toString()}#${n}`;
}

function u(k) {
  const h = k.replaceAll("-", "");
  if (!/^[0-9a-f]{32}$/i.test(h)) throw new Error("bad uuid");
  const o = new Uint8Array(16);
  for (let i = 0; i < 16; i++) o[i] = Number.parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return o;
}

function s(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

function p(b, id) {
  if (b.length < 18) return null;
  if (b[0] !== 0) return { error: "v" };
  if (!s(b.subarray(1, 17), id)) return { error: "u" };
  const e = b[17];
  let o = 18 + e;
  if (b.length < o + 4) return null;
  const c = b[o];
  const port = (b[o + 1] << 8) | b[o + 2];
  const k = b[o + 3];
  o += 4;

  let h = "";
  if (k === 1) {
    if (b.length < o + 4) return null;
    h = `${b[o]}.${b[o + 1]}.${b[o + 2]}.${b[o + 3]}`;
    o += 4;
  } else if (k === 2) {
    if (b.length < o + 1) return null;
    const len = b[o];
    o += 1;
    if (b.length < o + len) return null;
    h = new TextDecoder().decode(b.subarray(o, o + len));
    o += len;
  } else if (k === 3) {
    if (b.length < o + 16) return null;
    const parts = [];
    for (let i = 0; i < 16; i += 2) {
      parts.push(((b[o + i] << 8) | b[o + i + 1]).toString(16));
    }
    h = parts.join(":");
    o += 16;
  } else {
    return { error: "a" };
  }

  if (c !== 1 && c !== 2) return { error: "c" };
  return { command: c, port, host: h, rest: b.subarray(o) };
}

function B({ uuid, host, ips, path }) {
  const a = ips.length ? ips : [host];
  const l = [];
  for (const address of a) {
    for (const port of [443, 8443]) l.push(link({ uuid, host, address, port, path }));
  }
  return l;
}

function S(o) {
  const lines = B(o);
  const notice = "به  تلگرام ما سر بزنید @troll_hastam";
  const fake = `vless://${o.uuid}@127.0.0.1:1?encryption=none&security=tls&type=ws&sni=${o.host}&fp=chrome&alpn=http%2F1.1&host=${o.host}&path=${encodeURIComponent(o.path)}#${encodeURIComponent(notice)}`;
  lines.unshift(fake);
  return btoa(unescape(encodeURIComponent(`${lines.join("\n")}\n`)));
}

function T(pathname, uuid) { const t = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname; return t === `/Troll_hastam/${uuid}`; }

function Lh(host) {
  const n = host.toLowerCase().replace(/^\[|\]$/g, "");
  if (n === "localhost" || n.endsWith(".localhost")) return true;
  if (n === "::1" || n === "0.0.0.0" || n === "169.254.169.254") return true;
  return /^127\./.test(n);
}

function tb(d) {
  if (d instanceof ArrayBuffer) return new Uint8Array(d);
  if (ArrayBuffer.isView(d)) return new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
  if (typeof d === "string") return new TextEncoder().encode(d);
  return new Uint8Array(0);
}

function cat(l, r) { const o = new Uint8Array(l.length + r.length); o.set(l, 0); o.set(r, l.length); return o; }

function ed(r) {
  const h = r.headers.get("sec-websocket-protocol");
  if (!h) return null;
  const t = h.split(",")[0].trim();
  if (!t || t.length > 8192) return null;
  try {
    const n = t.replaceAll("-", "+").replaceAll("_", "/");
    const pp = n + "=".repeat((4 - (n.length % 4)) % 4);
    const b = atob(pp);
    const bytes = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) bytes[i] = b.charCodeAt(i);
    if (bytes.length < 18 || bytes[0] !== 0) return null;
    return { bytes, echo: t };
  } catch {
    return null;
  }
}

async function rl(ws, early, uuid) {
  const queue = [];
  let notify = null;
  let closed = false;
  const push = (chunk) => {
    if (notify) { const resolve = notify; notify = null; resolve(chunk); } else { queue.push(chunk); }
  };
  ws.addEventListener("message", (e) => push(tb(e.data)));
  ws.addEventListener("close", () => { closed = true; push(null); });
  const next = async () => {
    if (queue.length) return queue.shift();
    if (closed) return null;
    return new Promise((resolve) => { notify = resolve; });
  };

  let buf = early?.length ? early : new Uint8Array(0);
  let parsed = null;
  while (!parsed) {
    const attempt = p(buf, u(uuid));
    if (attempt === null) {
      if (buf.length > 8192) { ws.close(1008, "bad"); return; }
      const more = await next();
      if (!more) { ws.close(1008, "bad"); return; }
      buf = cat(buf, more);
      continue;
    }
    parsed = attempt;
  }

  if (parsed.error || parsed.command !== 1 || parsed.port < 1 || parsed.port > 65535 || !parsed.host || Lh(parsed.host)) {
    ws.close(1008, "bad");
    return;
  }

  let socket;
  try {
    const { connect } = await import("cloudflare:sockets");
    socket = connect({ hostname: parsed.host, port: parsed.port }, { secureTransport: "off", allowHalfOpen: true });
  } catch {
    ws.close(1011, "connect");
    return;
  }

  const writer = socket.writable.getWriter();
  const reader = socket.readable.getReader();
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    try { socket.close(); } catch { }
    try { ws.close(); } catch { }
  };
  ws.addEventListener("error", stop);

  try {
    if (parsed.rest.length) await writer.write(parsed.rest);
    ws.send(new Uint8Array([0, 0]));
  } catch {
    stop();
    return;
  }

  const upload = (async () => {
    try {
      while (!stopped) {
        const chunk = await next();
        if (!chunk) return;
        await writer.write(chunk);
      }
    } catch {
      stop();
    }
  })();

  try {
    while (!stopped) {
      const { done, value } = await reader.read();
      if (done) break;
      if (ws.readyState !== 1) break;
      ws.send(value);
    }
  } catch {}
  stop();
  await upload.catch(() => {});
}

function sub(hostname, uuid) {
  const p = `/Troll_hastam/${uuid}?ed=2048`;
  const body = S({ uuid, host: hostname, ips: C, path: p });
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "profile-update-interval": "24" },
  });
}

const TELEGRAM_PAGE = `<!DOCTYPE html><html lang="fa"><head><meta charset="utf-8"><title>تلگرام ما</title></head><body style="font-family:Tahoma,arial,sans-serif;text-align:center;padding-top:20vh"><h1>تلگرام ما ${TELEGRAM_LINK}</h1></body></html>`;

async function handleRequest(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, "") : url.pathname;

  if (path === "/") {
    if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405 });
    if (request.method === "HEAD") return new Response(null, { headers: { "content-type": "text/html; charset=utf-8" } });
    return new Response(TELEGRAM_PAGE, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }

  if (!T(path, env.K)) return new Response(null, { status: 404 });

  if (request.headers.get("Upgrade")?.toLowerCase() === "websocket") {
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    const early = ed(request);
    const headers = new Headers();
    if (early?.echo) headers.set("Sec-WebSocket-Protocol", early.echo);
    rl(server, early?.bytes, env.K).catch(() => { try { server.close(); } catch {} });
    return new Response(null, { status: 101, webSocket: client, headers });
  }

  if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405 });
  if (request.method === "HEAD") return new Response(null, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  return sub(url.hostname, env.K);
}

export default {
  async fetch(request, env) { return handleRequest(request, env); },
};
