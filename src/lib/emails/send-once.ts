/**
 * Envía un email una sola vez.
 *
 * 1. `claim` marca el envío en la base de datos solo si no estaba marcado, en una única
 *    operación. Si dos peticiones llegan a la vez (webhook y página de éxito), solo una gana.
 * 2. Si el envío falla, `release` quita la marca para poder reintentarlo más tarde.
 */
export async function sendOnce<T>(steps: {
  claim: () => Promise<T | null>;
  send: (claimed: T) => Promise<void>;
  release: () => Promise<void>;
}): Promise<"sent" | "already_sent"> {
  const claimed = await steps.claim();
  if (claimed === null) return "already_sent";
  try {
    await steps.send(claimed);
    return "sent";
  } catch (error) {
    await steps.release();
    throw error;
  }
}
