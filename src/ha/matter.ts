// Matter cihazını Home Assistant'a ekleme (commission).
// Yeni bir Matter cihazına Wi-Fi bilgisini vermek Bluetooth ister; bu uygulama bunu yapamaz.
// Bu yüzden cihaz önce telefondan başka bir sisteme (Apple Home vb.) eklenir, oradan alınan
// eşleştirme koduyla HA cihazı ağ üzerinden kendine de ekler (Matter "çoklu yönetici").
import type { Connection } from "home-assistant-js-websocket";
import type { DeviceEntry } from "./client";

export type CodeCheck = { ok: true; code: string } | { ok: false; reason: "empty" | "format" };

/** Elle girilen eşleştirme kodu (11 ya da 21 hane, tire/boşluk serbest) ya da QR içeriği (MT:…) */
export function normalizeCode(raw: string): CodeCheck {
  const s = raw.trim();
  if (!s) return { ok: false, reason: "empty" };
  if (/^MT:[0-9A-Z.\-]{19,}$/i.test(s)) return { ok: true, code: "MT:" + s.slice(3).toUpperCase() };
  const digits = s.replace(/[\s\-.]/g, "");
  if (/^\d{11}$/.test(digits) || /^\d{21}$/.test(digits)) return { ok: true, code: digits };
  return { ok: false, reason: "format" };
}

export const isMatterDevice = (d: DeviceEntry) => (d.identifiers ?? []).some(([domain]) => domain === "matter");

const listDevices = (conn: Connection) => conn.sendMessagePromise<DeviceEntry[]>({ type: "config/device_registry/list" });

/**
 * Cihazı ekler ve HA'da beliren yeni Matter cihaz(lar)ını döndürür.
 * HA komutu yeni cihazın kimliğini döndürmediği için önce/sonra listesi karşılaştırılır.
 */
export async function commissionMatter(conn: Connection, code: string, timeoutMs = 60_000): Promise<DeviceEntry[]> {
  const before = new Set((await listDevices(conn)).filter(isMatterDevice).map((d) => d.id));
  await conn.sendMessagePromise({ type: "matter/commission", code, network_only: true });
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const fresh = (await listDevices(conn)).filter((d) => isMatterDevice(d) && !before.has(d.id));
    if (fresh.length) return fresh;
    await new Promise((r) => setTimeout(r, 2000));
  }
  return [];
}

/** Matter hata iletilerini kullanıcıya anlaşılır bir nedene çevirir. */
export function explainMatterError(msg: string): "notfound" | "code" | "exists" | "noserver" | "other" {
  const m = msg.toLowerCase();
  if (/unknown command|not loaded|matter server/.test(m)) return "noserver";
  if (/already|exists|duplicate/.test(m)) return "exists";
  if (/discover|timeout|timed out|not found|unreachable|no device/.test(m)) return "notfound";
  if (/passcode|setup ?code|invalid|pase|commissioning failed/.test(m)) return "code";
  return "other";
}
