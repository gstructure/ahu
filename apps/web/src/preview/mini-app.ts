/**
 * Mini servidor con la forma de Fastify que usan las rutas de producto (get/post/put/delete, req.body/params/query/headers,
 * reply.code().send(), setErrorHandler). Así la lógica REAL de apps/api corre dentro del navegador, sin duplicarla.
 */
type Method = "GET" | "POST" | "PUT" | "DELETE";
export interface MiniReq { userId?: string; body: unknown; params: Record<string, string>; query: Record<string, string>; headers: Record<string, string>; url: string; ip: string; method: string }
export class MiniReply {
  statusCode = 200; payload: unknown = undefined; sent = false;
  code(n: number) { this.statusCode = n; return this; }
  status(n: number) { return this.code(n); }
  send(x?: unknown) { this.payload = x; this.sent = true; return this; }
  header() { return this; }
  getHeader() { return undefined; }
}
type Handler = (req: MiniReq, reply: MiniReply) => unknown;
interface Route { method: Method; parts: string[]; handler: Handler }

export class MiniApp {
  private routes: Route[] = [];
  private errorHandler: ((err: unknown, req: MiniReq, reply: MiniReply) => unknown) | null = null;
  private add(method: Method, path: string, handler: Handler) { this.routes.push({ method, parts: path.split("/").filter(Boolean), handler }); }
  get(path: string, h: Handler) { this.add("GET", path, h); }
  post(path: string, h: Handler) { this.add("POST", path, h); }
  put(path: string, h: Handler) { this.add("PUT", path, h); }
  delete(path: string, h: Handler) { this.add("DELETE", path, h); }
  setErrorHandler(fn: (err: unknown, req: MiniReq, reply: MiniReply) => unknown) { this.errorHandler = fn; }

  /** Ejecuta una petición. `userId` lo fija quien llama (en la vista previa hay una sola persona de demostración). */
  async inject(method: string, rawUrl: string, opts: { body?: unknown; headers?: Record<string, string>; userId?: string }): Promise<{ status: number; json: unknown }> {
    const u = new URL(rawUrl, "http://preview.local");
    const segs = u.pathname.split("/").filter(Boolean);
    for (const r of this.routes) {
      if (r.method !== method || r.parts.length !== segs.length) continue;
      const params: Record<string, string> = {}; let ok = true;
      r.parts.forEach((p, i) => { if (p.startsWith(":")) params[p.slice(1)] = decodeURIComponent(segs[i]!); else if (p !== segs[i]) ok = false; });
      if (!ok) continue;
      const req: MiniReq = { ...(opts.userId ? { userId: opts.userId } : {}), body: opts.body, params, query: Object.fromEntries(u.searchParams), headers: Object.fromEntries(Object.entries(opts.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v])), url: rawUrl, ip: "127.0.0.1", method };
      const reply = new MiniReply();
      try {
        const out = await r.handler(req, reply);
        if (reply.sent || out === reply) return { status: reply.statusCode, json: reply.payload ?? null };
        return { status: reply.statusCode, json: out === undefined ? null : out };
      } catch (err) {
        if (this.errorHandler) { const rep = new MiniReply(); await this.errorHandler(err, req, rep); return { status: rep.statusCode, json: rep.payload ?? null }; }
        return { status: 500, json: { error: "INTERNAL" } };
      }
    }
    return { status: 404, json: { error: "NOT_FOUND" } };
  }
}
