export function downloadCertificate(name: string, course: string) {
  const escape = (s: string) =>
    s.replace(
      /[<>&"']/g,
      (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c] ?? c,
    );
  const css = getComputedStyle(document.documentElement);
  const bg = css.getPropertyValue("--background");
  const ink = css.getPropertyValue("--foreground");
  const accent = css.getPropertyValue("--accent");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1100"><rect width="1600" height="1100" fill="${bg}"/><rect x="40" y="40" width="1520" height="1020" fill="none" stroke="${accent}" stroke-width="4"/><g text-anchor="middle" font-family="Georgia" fill="${ink}"><text x="800" y="220" font-size="38">Academia Creativa</text><text x="800" y="360" font-size="65">Certificado de finalización</text><text x="800" y="490" font-size="30">Se certifica que</text><text x="800" y="600" font-size="60">${escape(name)}</text><text x="800" y="700" font-size="30">ha completado todas las lecciones de</text><text x="800" y="800" font-size="42">${escape(course)}</text><text x="800" y="950" font-size="26">${new Date().toLocaleDateString("es-ES")}</text></g></svg>`;
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `certificado-${course.replace(/[^a-zA-Z0-9]/g, "-")}.svg`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
