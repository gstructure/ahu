

/** `fetch` de la vista previa: responde con el servidor real que corre dentro del navegador. */
export async function previewFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const { getPreview } = await import("./server"); // trozo aparte: PGlite y la API real no bloquean el primer pintado
  const { app, userId } = await getPreview();
  const path = url.replace(/^\/api/, "");
  const body = typeof init.body === "string" && init.body ? JSON.parse(init.body) : undefined;
  const r = await app.inject(init.method ?? "GET", path, { body, headers: (init.headers as Record<string, string>) ?? {}, userId });
  if (r.status >= 500) console.error(`vista previa: ${init.method ?? "GET"} ${path} → ${r.status}`);
  return new Response(r.json === null ? "" : JSON.stringify(r.json), { status: r.status, headers: { "content-type": "application/json" } });
}
