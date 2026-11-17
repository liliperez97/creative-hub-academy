export function canReplyToSupport(
  status: string,
  ownerId: string,
  userId: string,
  isAdmin: boolean,
) {
  return isAdmin || (ownerId === userId && status === "open");
}
export function openSupportCount(rows: { status: string }[]) {
  return rows.filter((row) => row.status === "open").length;
}
