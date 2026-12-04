// Plantillas de email de Academia Creativa, escritas en React y convertidas a HTML.
// Los emails necesitan estilos en línea y tablas: muchos clientes de correo ignoran el CSS.
import type { CSSProperties, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const color = {
  ink: "#141414",
  muted: "#6b6b6b",
  accent: "#ffd600",
  accentSoft: "#fff7d1",
  paper: "#ffffff",
  page: "#f6f5f2",
  border: "#e7e7e7",
};
const serif = "'DM Serif Display', Georgia, 'Times New Roman', serif";
const sans = "'DM Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif";

export type RenderedEmail = { subject: string; html: string; text: string };

function Layout({ preview, children }: { preview: string; children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@400;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{ margin: 0, padding: 0, background: color.page }}>
        {/* Texto que los clientes de correo muestran junto al asunto. */}
        <div style={{ display: "none", maxHeight: 0, overflow: "hidden" }}>{preview}</div>
        <table role="presentation" width="100%" cellPadding={0} cellSpacing={0}>
          <tbody>
            <tr>
              <td align="center" style={{ padding: "32px 16px" }}>
                <table
                  role="presentation"
                  width="100%"
                  cellPadding={0}
                  cellSpacing={0}
                  style={{
                    maxWidth: 560,
                    background: color.paper,
                    border: `1px solid ${color.border}`,
                  }}
                >
                  <tbody>
                    <tr>
                      <td style={{ padding: "28px 36px 0" }}>
                        <Logo />
                      </td>
                    </tr>
                    <tr>
                      <td
                        style={{
                          padding: "24px 36px 36px",
                          fontFamily: sans,
                          fontSize: 16,
                          lineHeight: 1.6,
                          color: color.ink,
                        }}
                      >
                        {children}
                        <Signature />
                      </td>
                    </tr>
                  </tbody>
                </table>
                <p
                  style={{
                    maxWidth: 560,
                    margin: "16px auto 0",
                    fontFamily: sans,
                    fontSize: 12,
                    lineHeight: 1.5,
                    color: color.muted,
                  }}
                >
                  Academia Creativa · Cursos de diseño, branding, ilustración y motion.
                  <br />
                  Recibes este email porque tienes una cuenta en la academia.
                </p>
              </td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  );
}

function Logo() {
  return (
    <table role="presentation" cellPadding={0} cellSpacing={0}>
      <tbody>
        <tr>
          <td
            width={36}
            height={36}
            align="center"
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              background: color.accent,
              color: color.ink,
              fontFamily: "Arial, sans-serif",
              fontSize: 26,
              fontWeight: 700,
              lineHeight: "44px",
            }}
          >
            *
          </td>
          <td
            style={{
              paddingLeft: 10,
              fontFamily: sans,
              fontSize: 13,
              lineHeight: 1.1,
              color: color.ink,
            }}
          >
            academia
            <br />
            <b>creativa.</b>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

const Title = ({ children }: { children: ReactNode }) => (
  <h1
    style={{
      margin: "0 0 20px",
      fontFamily: serif,
      fontWeight: 400,
      fontSize: 34,
      lineHeight: 1.15,
      color: color.ink,
    }}
  >
    {children}
  </h1>
);

const P = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <p style={{ margin: "0 0 16px", ...style }}>{children}</p>
);

function CTA({ href, children }: { href: string; children: ReactNode }) {
  return (
    <table role="presentation" cellPadding={0} cellSpacing={0} style={{ margin: "28px 0" }}>
      <tbody>
        <tr>
          <td style={{ borderRadius: 999, background: color.accent }}>
            <a
              href={href}
              style={{
                display: "inline-block",
                padding: "14px 28px",
                fontFamily: sans,
                fontSize: 15,
                fontWeight: 600,
                color: color.ink,
                textDecoration: "none",
              }}
            >
              {children} →
            </a>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function Signature() {
  return (
    <p style={{ margin: "32px 0 0", paddingTop: 20, borderTop: `1px solid ${color.border}` }}>
      Un abrazo,
      <br />
      <span style={{ fontFamily: serif, fontSize: 22 }}>Laura Martínez</span>
      <br />
      <span style={{ fontSize: 13, color: color.muted }}>Directora de Academia Creativa</span>
    </p>
  );
}

const render = (node: ReactNode) => "<!doctype html>" + renderToStaticMarkup(node);
const firstName = (name: string) => name.trim().split(/\s+/)[0] || "";
const greeting = (name: string) => (firstName(name) ? `Hola, ${firstName(name)}:` : "Hola:");
const signatureText = "Un abrazo,\nLaura Martínez\nDirectora de Academia Creativa";
const euros = (amount: number) =>
  new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(amount);

// ── Bienvenida ─────────────────────────────────────────────────────────────

export function welcomeEmail(input: { name: string; siteUrl: string }): RenderedEmail {
  const subject = "Te damos la bienvenida a Academia Creativa";
  const url = `${input.siteUrl}/`;
  const lines = [
    "Qué alegría tenerte aquí. Academia Creativa es un espacio para aprender diseño, branding, ilustración y motion haciendo: con proyectos reales, a tu ritmo y buscando tu propia mirada.",
    "Cada curso está pensado para que termines con algo que enseñar. Echa un vistazo al catálogo y elige por dónde quieres empezar.",
  ];
  return {
    subject,
    html: render(
      <Layout preview="Tu espacio creativo ya está listo.">
        <Title>Bienvenida a tu espacio creativo.</Title>
        <P>{greeting(input.name)}</P>
        {lines.map((l) => (
          <P key={l}>{l}</P>
        ))}
        <CTA href={url}>Ver los cursos</CTA>
        <P style={{ color: color.muted, fontSize: 14 }}>
          Si tienes cualquier duda, escríbenos desde la sección de soporte de tu cuenta.
        </P>
      </Layout>,
    ),
    text: [greeting(input.name), ...lines, `Ver los cursos: ${url}`, signatureText].join("\n\n"),
  };
}

// ── Confirmación de compra ─────────────────────────────────────────────────

export const purchaseSubject = (courseTitle: string) => `Ya tienes acceso a ${courseTitle}`;

export function purchaseEmail(input: {
  name: string;
  courseTitle: string;
  courseSlug: string;
  amountPaid: number | null;
  /** Código promocional usado y cuánto se descontó, si lo hubo. */
  discount?: { code: string; amount: number | null } | null;
  siteUrl: string;
}): RenderedEmail {
  const url = `${input.siteUrl}/mi-cuenta/${input.courseSlug}`;
  const discountLine = input.discount
    ? `Código ${input.discount.code}` +
      (input.discount.amount ? `: −${euros(input.discount.amount)}` : "")
    : null;
  const intro = `Tu compra se ha completado y «${input.courseTitle}» ya está en tu panel. Puedes empezar ahora mismo: las lecciones te esperan y avanzan a tu ritmo.`;
  return {
    subject: purchaseSubject(input.courseTitle),
    html: render(
      <Layout preview={`«${input.courseTitle}» ya está en tu panel.`}>
        <Title>Ya tienes acceso a tu curso.</Title>
        <P>{greeting(input.name)}</P>
        <P>{intro}</P>
        <table
          role="presentation"
          width="100%"
          cellPadding={0}
          cellSpacing={0}
          style={{ margin: "8px 0", background: color.accentSoft }}
        >
          <tbody>
            <tr>
              <td style={{ padding: "16px 20px", fontSize: 14 }}>
                <span style={{ color: color.muted }}>Curso</span>
                <br />
                <b style={{ fontSize: 16 }}>{input.courseTitle}</b>
                {input.amountPaid !== null && (
                  <>
                    <br />
                    <span style={{ color: color.muted }}>Importe pagado: </span>
                    {euros(input.amountPaid)}
                  </>
                )}
                {discountLine && (
                  <>
                    <br />
                    <span style={{ color: color.muted }}>Descuento: </span>
                    {discountLine}
                  </>
                )}
              </td>
            </tr>
          </tbody>
        </table>
        <CTA href={url}>Empezar el curso</CTA>
        <P style={{ color: color.muted, fontSize: 14 }}>
          El acceso es para siempre: puedes volver a las lecciones y materiales cuando quieras.
        </P>
      </Layout>,
    ),
    text: [
      greeting(input.name),
      intro,
      `Curso: ${input.courseTitle}` +
        (input.amountPaid !== null ? `\nImporte pagado: ${euros(input.amountPaid)}` : "") +
        (discountLine ? `\nDescuento: ${discountLine}` : ""),
      `Empezar el curso: ${url}`,
      signatureText,
    ].join("\n\n"),
  };
}

// ── Recordatorio de actividad ──────────────────────────────────────────────

export function reminderEmail(input: {
  name: string;
  courseTitle: string;
  courseSlug: string;
  daysInactive: number;
  completedLessons: number;
  totalLessons: number;
  siteUrl: string;
}): RenderedEmail {
  const url = `${input.siteUrl}/mi-cuenta/${input.courseSlug}`;
  const started = input.completedLessons > 0;
  const lines = [
    `Hace ${input.daysInactive} días que no pasas por «${input.courseTitle}» y queríamos recordarte que sigue aquí, esperándote.`,
    started
      ? `Llevas ${input.completedLessons} de ${input.totalLessons} lecciones. Retomarlo con una sola lección hoy es la mejor forma de no perder el hilo.`
      : "Todavía no has empezado la primera lección. Es corta: dale diez minutos hoy y verás qué fácil es seguir.",
  ];
  return {
    subject: `Tu curso «${input.courseTitle}» te está esperando`,
    html: render(
      <Layout preview="Una lección hoy y retomas el ritmo.">
        <Title>{started ? "Retoma donde lo dejaste." : "Tu primera lección te espera."}</Title>
        <P>{greeting(input.name)}</P>
        {lines.map((l) => (
          <P key={l}>{l}</P>
        ))}
        <CTA href={url}>{started ? "Continuar el curso" : "Empezar el curso"}</CTA>
      </Layout>,
    ),
    text: [greeting(input.name), ...lines, `Ir al curso: ${url}`, signatureText].join("\n\n"),
  };
}
