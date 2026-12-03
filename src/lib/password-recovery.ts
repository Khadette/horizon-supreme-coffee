export function isPasswordRecoveryLink(hash: string) {
  const type = new URLSearchParams(hash.replace(/^#/, "")).get("type");
  return type === "recovery" || type === "invite";
}

export function passwordResetUrl(origin: string) {
  return new URL("/reset-password", origin).href;
}