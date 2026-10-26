export function StatusBadge({ status }: { status: string }) {
  const labels: Record<string, string> = {
    paid: "Pagado",
    pending: "Pendiente",
    failed: "Fallido",
    refunded: "Reembolsado",
    manual: "Acceso manual",
    revoked: "Sin acceso",
  };
  const tone =
    status === "publicado" || status === "paid" || status === "manual"
      ? "bg-success-soft text-success"
      : status === "pausado" || status === "pending"
        ? "bg-warning-soft text-warning"
        : status === "eliminado" || status === "failed" || status === "revoked"
          ? "bg-destructive/10 text-destructive"
          : "bg-secondary text-muted-foreground";
  return <span className={`status-badge ${tone}`}>{labels[status] ?? status}</span>;
}
