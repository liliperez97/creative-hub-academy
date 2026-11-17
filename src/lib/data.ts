import branding from "@/assets/object-brand.jpg";
import ilustracion from "@/assets/object-illustration.jpg";
import motion from "@/assets/object-motion-simple.jpg";
import diseno from "@/assets/object-graphic.jpg";
import naming from "@/assets/object-naming.jpg";
import logoAnimado from "@/assets/object-logo-motion-simple.jpg";

export type Category = "diseno" | "branding" | "ilustracion" | "motion";
export const CATEGORIES: { id: Category | "all"; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "diseno", label: "Diseño gráfico" },
  { id: "branding", label: "Branding" },
  { id: "ilustracion", label: "Ilustración" },
  { id: "motion", label: "Motion graphics" },
];
export const categoryLabel = (c: Category) => CATEGORIES.find((x) => x.id === c)?.label ?? c;

export type LessonType = "video" | "texto" | "descarga";
export type Lesson = {
  id: string;
  title: string;
  type: LessonType;
  duration: string;
  body?: string;
};
export type Module = { id: string; title: string; lessons: Lesson[] };
export type Course = {
  rating?: number;
  students?: number;
  level?: string;
  updatedAt?: string;
  id: string;
  slug: string;
  title: string;
  category: Category;
  price: number;
  tagline: string;
  description: string;
  teacher: string;
  cover: string;
  status: "publicado" | "pausado";
  deliverables: string[];
  modules: Module[];
};

const mk = (prefix: string, mods: [string, [string, LessonType, string][]][]): Module[] =>
  mods.map(([title, ls], i) => ({
    id: `${prefix}-m${i + 1}`,
    title,
    lessons: ls.map(([t, type, d], j) => ({
      id: `${prefix}-m${i + 1}-l${j + 1}`,
      title: t,
      type,
      duration: d,
    })),
  }));

export const COURSES: Course[] = [
  {
    id: "1",
    slug: "identidad-de-marca-desde-cero",
    title: "Identidad de marca desde cero",
    category: "branding",
    price: 59,
    tagline: "Diseña un sistema visual completo para una marca real.",
    teacher: "Marta Ruiz",
    cover: branding,
    status: "publicado",
    description:
      "Aprende el proceso profesional para crear identidades de marca: desde la investigación y la estrategia hasta el logotipo, la paleta, la tipografía y el manual de marca. Trabajarás sobre un briefing real y terminarás con un proyecto listo para tu portfolio.",
    deliverables: [
      "Plantilla de briefing (PDF)",
      "Manual de marca editable (Figma)",
      "Kit de mockups",
      "Certificado de finalización",
    ],
    modules: mk("b", [
      [
        "Introducción",
        [
          ["Bienvenida al curso", "video", "4 min"],
          ["Qué es una identidad", "texto", "6 min"],
        ],
      ],
      [
        "Estrategia",
        [
          ["Investigación y briefing", "video", "18 min"],
          ["Plantilla de briefing", "descarga", "PDF"],
          ["Posicionamiento", "video", "14 min"],
        ],
      ],
      [
        "Diseño del sistema",
        [
          ["Bocetos de logotipo", "video", "22 min"],
          ["Color y tipografía", "video", "19 min"],
          ["Aplicaciones", "video", "16 min"],
        ],
      ],
      [
        "Entrega",
        [
          ["Manual de marca", "descarga", "Figma"],
          ["Presentar al cliente", "texto", "8 min"],
        ],
      ],
    ]),
  },
  {
    id: "2",
    slug: "ilustracion-digital-en-procreate",
    title: "Ilustración digital en Procreate",
    category: "ilustracion",
    price: 45,
    tagline: "Personajes con textura y color desde tu iPad.",
    teacher: "Leo Campos",
    cover: ilustracion,
    status: "publicado",
    description:
      "Domina Procreate creando personajes expresivos con pinceles texturizados, gestión de capas y paletas de color con intención narrativa.",
    deliverables: [
      "Pack de 30 pinceles",
      "Paletas de color (.swatches)",
      "Archivos de ejemplo .procreate",
    ],
    modules: mk("i", [
      [
        "Primeros pasos",
        [
          ["Interfaz de Procreate", "video", "10 min"],
          ["Pinceles incluidos", "descarga", "ZIP"],
        ],
      ],
      [
        "Personaje",
        [
          ["Formas y silueta", "video", "20 min"],
          ["Expresión", "video", "15 min"],
        ],
      ],
      [
        "Color y textura",
        [
          ["Paletas narrativas", "video", "17 min"],
          ["Texturas", "video", "21 min"],
          ["Ejercicio final", "texto", "5 min"],
        ],
      ],
    ]),
  },
  {
    id: "3",
    slug: "motion-graphics-con-after-effects",
    title: "Motion graphics con After Effects",
    category: "motion",
    price: 69,
    tagline: "Anima formas, tipografía y logos con ritmo.",
    teacher: "Nico Vidal",
    cover: motion,
    status: "publicado",
    description:
      "Desde los principios de la animación hasta piezas listas para redes: keyframes, curvas, shape layers y animación tipográfica.",
    deliverables: ["Proyectos .aep", "Presets de curvas", "Pack de música libre"],
    modules: mk("m", [
      [
        "Fundamentos",
        [
          ["Principios de animación", "video", "12 min"],
          ["Interfaz de AE", "video", "14 min"],
        ],
      ],
      [
        "Formas",
        [
          ["Shape layers", "video", "20 min"],
          ["Editor de curvas", "video", "18 min"],
          ["Presets", "descarga", "ZIP"],
        ],
      ],
      [
        "Tipografía en movimiento",
        [
          ["Kinetic type", "video", "25 min"],
          ["Exportar para redes", "texto", "7 min"],
        ],
      ],
    ]),
  },
  {
    id: "4",
    slug: "diseno-grafico-suizo",
    title: "Diseño gráfico: estilo suizo",
    category: "diseno",
    price: 39,
    tagline: "Retículas, tipografía y carteles con carácter.",
    teacher: "Ana Ferrer",
    cover: diseno,
    status: "publicado",
    description:
      "Un recorrido práctico por el Estilo Tipográfico Internacional. Construye retículas, compón con tipografía y diseña una serie de carteles.",
    deliverables: ["Retículas descargables", "Guía tipográfica (PDF)", "Plantillas de cartel"],
    modules: mk("d", [
      [
        "Historia",
        [
          ["Orígenes del estilo suizo", "texto", "9 min"],
          ["Referentes", "video", "11 min"],
        ],
      ],
      [
        "Retícula",
        [
          ["Construir una retícula", "video", "16 min"],
          ["Retículas", "descarga", "PDF"],
        ],
      ],
      [
        "Carteles",
        [
          ["Composición", "video", "19 min"],
          ["Serie final", "video", "24 min"],
        ],
      ],
    ]),
  },
  {
    id: "5",
    slug: "naming-y-voz-de-marca",
    title: "Naming y voz de marca",
    category: "branding",
    price: 35,
    tagline: "Encuentra el nombre y el tono perfectos.",
    teacher: "Marta Ruiz",
    cover: naming,
    status: "pausado",
    description:
      "Técnicas creativas para generar nombres memorables y definir la personalidad verbal de una marca.",
    deliverables: ["Cuaderno de ejercicios", "Checklist de naming"],
    modules: mk("n", [
      [
        "Naming",
        [
          ["Métodos creativos", "video", "15 min"],
          ["Checklist", "descarga", "PDF"],
        ],
      ],
      ["Voz", [["Tono y personalidad", "video", "13 min"]]],
    ]),
  },
  {
    id: "6",
    slug: "logo-animado",
    title: "Animación de logotipos",
    category: "motion",
    price: 49,
    tagline: "Dale vida a cualquier marca en 5 segundos.",
    teacher: "Nico Vidal",
    cover: logoAnimado,
    status: "publicado",
    description:
      "Aprende a animar logotipos de forma elegante y profesional, con transiciones y sound design básico.",
    deliverables: ["10 plantillas de logo reveal", "Efectos de sonido"],
    modules: mk("l", [
      ["Preparación", [["Preparar el archivo", "video", "9 min"]]],
      [
        "Animación",
        [
          ["Reveal clásico", "video", "18 min"],
          ["Plantillas", "descarga", "ZIP"],
        ],
      ],
    ]),
  },
];

import packaging from "@/assets/object-packaging-mint.jpg";
import typography from "@/assets/object-typography-simple.jpg";
import collage from "@/assets/object-collage.jpg";
import editorial from "@/assets/object-editorial.jpg";
import threeD from "@/assets/object-3d.jpg";
import direction from "@/assets/object-direction.jpg";
const extra: [string, string, Category, number, string, string][] = [
  [
    "Packaging con personalidad",
    "packaging-con-personalidad",
    "branding",
    65,
    packaging,
    "Marta Ruiz",
  ],
  [
    "Tipografía que cuenta historias",
    "tipografia-que-cuenta-historias",
    "diseno",
    49,
    typography,
    "Ana Ferrer",
  ],
  [
    "Collage: pensar con las manos",
    "collage-pensar-con-las-manos",
    "ilustracion",
    39,
    collage,
    "Leo Campos",
  ],
  [
    "Ilustración editorial y narrativa",
    "ilustracion-editorial",
    "ilustracion",
    55,
    editorial,
    "Leo Campos",
  ],
  ["Universos 3D en movimiento", "universos-3d", "motion", 79, threeD, "Nico Vidal"],
  ["Dirección de arte para marcas", "direccion-de-arte", "diseno", 59, direction, "Ana Ferrer"],
];
extra.forEach(([title, slug, category, price, cover, teacher], i) =>
  COURSES.push({
    id: String(i + 7),
    title,
    slug,
    category,
    price,
    cover,
    teacher,
    status: "publicado",
    tagline: "De la primera idea a un proyecto con voz propia.",
    description: `Explora ${title.toLowerCase()} con un proceso práctico: observa referentes, experimenta con recursos visuales y desarrolla una pieza original para tu portfolio.`,
    deliverables: [
      "Cuaderno de ejercicios PDF",
      "Recursos del proyecto",
      "Plantilla de presentación",
    ],
    modules: mk(`x${i + 7}`, [
      [
        "Mirar y descubrir",
        [
          ["Bienvenida y proyecto", "video", "8 min"],
          ["Referentes y concepto", "texto", "12 min"],
        ],
      ],
      [
        "Explorar y construir",
        [
          ["Proceso creativo", "video", "25 min"],
          ["Recursos del proyecto", "descarga", "ZIP"],
          ["Desarrollo de la pieza", "video", "30 min"],
        ],
      ],
      [
        "Tu proyecto final",
        [
          ["Detalles y presentación", "video", "18 min"],
          ["Reflexión final", "texto", "8 min"],
        ],
      ],
    ]),
  }),
);
COURSES.forEach((c, i) => {
  c.rating = Number((4.7 + (i % 3) * 0.1).toFixed(1));
  c.students = 142 + (12 - i) * 83;
  c.level = i % 3 === 0 ? "Todos los niveles" : "Iniciación";
  c.updatedAt = `2026-10-${String(14 - i).padStart(2, "0")}`;
});
export const courseHours = (c: Course) => {
  const n = c.modules
    .flatMap((m) => m.lessons)
    .reduce((n, l) => n + (parseInt(l.duration) || 0), 0);
  return `${(n / 60).toFixed(1).replace(".", ",")} h`;
};
export const courseCover = (id: string) => COURSES.find((c) => c.id === id)?.cover ?? packaging;
export const lessonCount = (c: Course) => c.modules.reduce((n, m) => n + m.lessons.length, 0);
export const eur = (n: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(n);

/** Mirrors a Stripe Checkout/PaymentIntent status. Access is granted only when "paid" (or manual grant). */
export type PaymentStatus = "paid" | "pending" | "failed" | "refunded";
export type Enrollment = {
  courseId: string;
  purchasedAt: string;
  paymentStatus: PaymentStatus;
  stripeSessionId?: string;
  manualGrant?: boolean;
  completedLessonIds: string[];
};
export const hasAccess = (e: Enrollment) => e.manualGrant || e.paymentStatus === "paid";

export type Student = { id: string; name: string; email: string; enrollments: Enrollment[] };

export const STUDENTS: Student[] = [
  {
    id: "u1",
    name: "Lucía Martín",
    email: "lucia@correo.com",
    enrollments: [
      {
        courseId: "1",
        purchasedAt: "2026-09-02",
        paymentStatus: "paid",
        stripeSessionId: "cs_test_a1",
        completedLessonIds: ["b-m1-l1", "b-m1-l2", "b-m2-l1", "b-m2-l2", "b-m2-l3", "b-m3-l1"],
      },
      {
        courseId: "2",
        purchasedAt: "2026-09-20",
        paymentStatus: "paid",
        stripeSessionId: "cs_test_a2",
        completedLessonIds: ["i-m1-l1", "i-m1-l2", "i-m2-l1", "i-m2-l2", "i-m3-l1", "i-m3-l2"],
      },
      {
        courseId: "3",
        purchasedAt: "2026-10-10",
        paymentStatus: "pending",
        stripeSessionId: "cs_test_a3",
        completedLessonIds: [],
      },
    ],
  },
  {
    id: "u2",
    name: "Pablo Gómez",
    email: "pablo@correo.com",
    enrollments: [
      { courseId: "3", purchasedAt: "2026-08-14", paymentStatus: "paid", completedLessonIds: [] },
    ],
  },
  {
    id: "u3",
    name: "Sara López",
    email: "sara@correo.com",
    enrollments: [
      { courseId: "4", purchasedAt: "2026-07-30", paymentStatus: "failed", completedLessonIds: [] },
      {
        courseId: "1",
        purchasedAt: "2026-06-11",
        paymentStatus: "refunded",
        manualGrant: true,
        completedLessonIds: [],
      },
    ],
  },
  {
    id: "u4",
    name: "Diego Navarro",
    email: "diego@correo.com",
    enrollments: [
      { courseId: "1", purchasedAt: "2026-09-28", paymentStatus: "paid", completedLessonIds: [] },
      { courseId: "6", purchasedAt: "2026-10-01", paymentStatus: "paid", completedLessonIds: [] },
    ],
  },
  { id: "u5", name: "Irene Castro", email: "irene@correo.com", enrollments: [] },
];

export const SALES = [
  { courseId: "1", units: 142 },
  { courseId: "3", units: 98 },
  { courseId: "2", units: 87 },
  { courseId: "4", units: 61 },
  { courseId: "6", units: 40 },
  { courseId: "5", units: 12 },
];

export const TESTIMONIALS = [
  {
    name: "Lucía M.",
    role: "Diseñadora freelance",
    text: "Terminé el curso de identidad con un proyecto que hoy es la pieza principal de mi portfolio.",
  },
  {
    name: "Javier R.",
    role: "Estudiante de Bellas Artes",
    text: "Las lecciones son cortas, claras y muy prácticas. Se nota que los profes trabajan en estudio.",
  },
  {
    name: "Carmen T.",
    role: "Motion designer",
    text: "Por fin entendí el editor de curvas. Mis animaciones cambiaron por completo.",
  },
];
