import manifest from "./avr-toolchain.generated.mjs";

const upstream = `https://cdn.jsdelivr.net/npm/@horang-corp/avr-gcc-wasm@${manifest.version}/`;
const contentTypes = {
  mjs: "text/javascript; charset=utf-8",
  json: "application/json",
  wasm: "application/wasm",
  md: "text/markdown; charset=utf-8",
};

export async function recoverAvrAsset(request, pathname, fetcher = fetch) {
  if (!pathname.startsWith(manifest.prefix) || !["GET", "HEAD"].includes(request.method)) return null;
  const path = pathname.slice(manifest.prefix.length);
  if (!Object.hasOwn(manifest.hashes, path)) return null;
  try {
    const response = await fetcher(upstream + path, { redirect: "error", signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error("AVR asset unavailable");
    const bytes = await response.arrayBuffer();
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    const digest = Array.from(hash, byte => byte.toString(16).padStart(2, "0")).join("");
    if (digest !== manifest.hashes[path]) throw new Error("AVR asset integrity check failed");
    const extension = path.split(".").at(-1);
    const type = Object.hasOwn(contentTypes, extension) ? contentTypes[extension] : "application/octet-stream";
    return new Response(request.method === "HEAD" ? null : bytes, {
      headers: { "Content-Type": type, "Content-Length": String(bytes.byteLength) },
    });
  } catch {
    return new Response("AVR asset temporarily unavailable", {
      status: 503,
      headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
