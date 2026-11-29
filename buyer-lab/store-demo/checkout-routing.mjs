const SKU = /^ARAZVERA-(L2|L3|L4|BUNDLE)-[A-Z0-9-]{1,85}$/;
const safeTitle = value =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  value.trim().length <= 120 &&
  !/[\x00-\x1f\x7f]/.test(value)
    ? value.trim()
    : "";

export function buildCheckoutUrl(accountUrl, products, focus = "") {
  const url = new URL(accountUrl);
  url.searchParams.set("return", "checkout");
  const seen = new Set();
  const ids = [];

  for (const product of Array.isArray(products) ? products : []) {
    const id = product?.id;
    if (typeof id !== "string" || !SKU.test(id) || seen.has(id) || ids.length >= 44) continue;
    seen.add(id);
    ids.push(id);
    url.searchParams.append("sku", id);
    const title = safeTitle(product?.title);
    if (title) url.searchParams.append("title", title);
  }

  const target = typeof focus === "string" && seen.has(focus) ? focus : ids[0];
  if (target) url.searchParams.set("focus", target);
  return url.href;
}
