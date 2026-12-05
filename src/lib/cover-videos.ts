// Vídeos opcionales de las portadas, por slug del curso: src/assets/cover-videos/<slug>.mp4.
// Vite los encuentra al compilar; si no hay vídeo para un curso, la tarjeta usa la foto fija.
const files = import.meta.glob<string>("../assets/cover-videos/*.mp4", {
  eager: true,
  query: "?url",
  import: "default",
});

const bySlug = new Map(
  Object.entries(files).map(([path, url]) => [
    path
      .split("/")
      .pop()!
      .replace(/\.mp4$/, ""),
    url,
  ]),
);

export const coverVideo = (slug: string): string | undefined => bySlug.get(slug);
