/** A readable, stable identifier; existing courses keep their ID when renamed. */
export function courseTitleId(title: string, existingIds: readonly string[] = []): string {
  const stem = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90)
    .replace(/-+$/g, "");
  if (!stem) throw new Error("El título debe contener letras o números.");
  const existing = new Set(existingIds);
  let id = stem;
  let suffix = 2;
  while (existing.has(id)) id = `${stem}-${suffix++}`;
  return id;
}
