import laura from "@/assets/teacher-laura.jpg";
import marta from "@/assets/teacher-marta.jpg";
import ana from "@/assets/teacher-ana.jpg";
import leo from "@/assets/teacher-leo.jpg";
import nico from "@/assets/teacher-nico.jpg";

export const TEACHERS = [
  { name: "Laura Martínez", specialty: "Dirección de la academia", image: laura },
  { name: "Marta Ruiz", specialty: "Branding y estrategia", image: marta },
  { name: "Ana Ferrer", specialty: "Diseño y dirección de arte", image: ana },
  { name: "Leo Campos", specialty: "Ilustración", image: leo },
  { name: "Nico Vidal", specialty: "Motion graphics", image: nico },
];
export const teacherImage = (name: string) => TEACHERS.find((t) => t.name === name)?.image;
