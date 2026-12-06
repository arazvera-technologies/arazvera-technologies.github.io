export function resolveCartAction(selectedIds, offers) {
  if (!Array.isArray(selectedIds) || selectedIds.length === 0) return "empty";
  if (!offers || typeof offers.has !== "function") return "quote";
  return selectedIds.every(id => typeof id === "string" && offers.has(id))
    ? "checkout"
    : "quote";
}
