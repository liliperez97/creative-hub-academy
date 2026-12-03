/**
 * Dirección de la web para los enlaces de los emails: la de la petición que los origina
 * (producción, la Preview o local). SITE_URL la fija si hiciera falta.
 */
export function siteOrigin(request: Request): string {
  const configured = process.env["SITE_URL"];
  if (configured) return configured.replace(/\/+$/, "");
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const proto = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  return `${proto}://${host}`;
}
