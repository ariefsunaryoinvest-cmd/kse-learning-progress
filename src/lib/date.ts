// Tanggal hari ini menurut zona waktu Jakarta, format YYYY-MM-DD.
export const todayJakarta = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
export const isValidDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
