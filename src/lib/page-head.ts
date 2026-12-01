export function pageHead(section: string) {
  const title = `${section} — Horizon Supreme Coffee L.T.D`;
  const description = `${section} for Horizon Supreme Coffee L.T.D coffee factories, farmer deliveries and payments in Rwanda.`;
  return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] };
}