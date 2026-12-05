// Efectos especiales de algunas portadas al pasar el ratón, por slug del curso. Se hacen con CSS
// sobre la foto, así que solo sirven para movimientos que no necesitan ver otras caras del
// objeto. Para giros o choques de verdad, ver src/assets/cover-videos/README.md.
export type CoverEffect = {
  /** Flash de cámara: posición del flash en la portada, en % del ancho y del alto. */
  flash?: { x: number; y: number };
};

const EFFECTS: Record<string, CoverEffect> = {
  // La cámara de «Dirección de arte para marcas» saca una foto.
  "direccion-de-arte": { flash: { x: 67.4, y: 35.8 } },
};

export const coverEffect = (slug: string): CoverEffect | undefined => EFFECTS[slug];
