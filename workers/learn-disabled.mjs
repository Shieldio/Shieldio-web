// No assets, bindings, login, API forwarding or storage on the retired service.
const PAGE = `<!doctype html><html lang="cs"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Shieldio Learn je mimo provoz</title><main><h1>Shieldio Learn je mimo provoz</h1><p>Tato služba se již nepoužívá. Návody a editor pro desku RED najdete na <a href="https://shieldio.cz/">shieldio.cz</a>.</p><p>Starší místní postup lze smazat v nastavení dat tohoto webu ve vašem prohlížeči.</p><p><a href="https://shieldio.cz/company/privacy.html">Ochrana osobních údajů</a></p></main></html>`;

export default {
  fetch(request) {
    const headers = new Headers({
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'",
      "Strict-Transport-Security": "max-age=31536000",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), serial=()",
      "X-Robots-Tag": "noindex, nofollow",
      "Set-Cookie": "shieldio_elektro_beta=; Path=/maturita/; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
    });
    return new Response(request.method === "HEAD" ? null : PAGE, { status: 410, headers });
  },
};
