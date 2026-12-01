export const rwf = (n: number) =>
  `${Math.round(n).toLocaleString("en-US")} RWF`;

export const kg = (n: number) =>
  `${n.toLocaleString("en-US", { maximumFractionDigits: 1 })} kg`;

export const fmtDate = (iso: string) => iso.slice(0, 10);

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

export const fmtDateTime = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Kigali", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(new Date(iso));
