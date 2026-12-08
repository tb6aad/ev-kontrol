// Tapo cihazını (HACS "tapo" eklentisi) Home Assistant'a ekleme.
// Eklenti her cihaz için Tapo hesabının e-posta ve şifresini ister; uygulama bunları saklamaz,
// yalnızca HA'nın kurulum akışına iletir (HA kendi config entry'sinde tutar).
import type { Connection } from "home-assistant-js-websocket";
import type { DeviceEntry } from "./client";
import { rest } from "./automations";

export const TAPO = "tapo";

export interface DiscoveredTapo {
  flowId: string;
  model: string;
  host: string;
}

interface FlowProgress {
  flow_id: string;
  handler: string;
  step_id?: string;
  context?: { source?: string; title_placeholders?: Record<string, string> };
}

/** Eklenti TP-Link Deco modem/uydularını (M4R, X20, BE65…) da "bulur"; onlar Tapo cihazı değildir. */
export const isNotTapo = (model: string) => /^(deco|m\d|x\d|e\d|be\d|p9)/i.test(model.trim());

/** HA'nın ağda bulup onay bekleyen Tapo cihazları */
export async function discoveredTapo(conn: Connection): Promise<DiscoveredTapo[]> {
  const flows = await conn.sendMessagePromise<FlowProgress[]>({ type: "config_entries/flow/progress" });
  return flows
    .filter((f) => f.handler === TAPO && f.context?.title_placeholders?.host && !isNotTapo(f.context.title_placeholders.name ?? ""))
    .map((f) => ({ flowId: f.flow_id, model: f.context!.title_placeholders!.name ?? "Tapo", host: f.context!.title_placeholders!.host }));
}

export type TapoError = "invalid_auth" | "cannot_connect" | "invalid_hostname" | "already_configured" | "unknown";

export type TapoResult = { ok: true; entryId: string; title: string } | { ok: false; error: TapoError };

/** IPv4 ya da makine adı (boşluksuz) */
export const validHost = (h: string) => /^(\d{1,3}\.){3}\d{1,3}(:\d+)?$/.test(h.trim()) || /^[a-z0-9][a-z0-9.-]*[a-z0-9](:\d+)?$/i.test(h.trim());

/**
 * Cihazı IP adresiyle ekler. Bulunan cihazlar için de bu yol kullanılır: keşif akışı
 * cihazın o anki IP'sini kalıcı kaydeder ve IP değişince bağlantı kopar (daha önce yaşandı);
 * elle akışta bu bilgi tutulmaz. Kayıt oluşunca HA aynı cihazın keşif akışını kendisi kapatır.
 */
export async function addTapo(baseUrl: string, token: string, host: string, username: string, password: string): Promise<TapoResult> {
  const start = await rest(baseUrl, token, "POST", "/api/config/config_entries/flow", { handler: TAPO, show_advanced_options: false });
  const flowId: string = start?.flow_id;
  try {
    const r = await rest(baseUrl, token, "POST", `/api/config/config_entries/flow/${flowId}`, { host: host.trim(), username: username.trim(), password });
    if (r?.type === "create_entry") return { ok: true, entryId: r.result?.entry_id ?? r.result ?? "", title: r.title ?? "" };
    if (r?.type === "abort") return { ok: false, error: r.reason === "already_configured" ? "already_configured" : "unknown" };
    const base = r?.errors?.base as string | undefined;
    await rest(baseUrl, token, "DELETE", `/api/config/config_entries/flow/${flowId}`).catch(() => {});
    return { ok: false, error: (["invalid_auth", "cannot_connect", "invalid_hostname"].includes(base ?? "") ? base : "unknown") as TapoError };
  } catch (e) {
    await rest(baseUrl, token, "DELETE", `/api/config/config_entries/flow/${flowId}`).catch(() => {});
    throw e;
  }
}

/** Yeni kaydın cihaz(lar)ı HA'da belirene kadar bekler. */
export async function devicesOfEntry(conn: Connection, entryId: string, timeoutMs = 20_000): Promise<DeviceEntry[]> {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const devs = await conn.sendMessagePromise<DeviceEntry[]>({ type: "config/device_registry/list" });
    const mine = devs.filter((d) => (d.config_entries ?? []).includes(entryId));
    if (mine.length) return mine;
    await new Promise((r) => setTimeout(r, 1500));
  }
  return [];
}

/** Tapo hub'ları (H100/H200 vb.): hub'a Tapo uygulamasından eklenen yeni alt cihazlar hub yeniden yüklenince gelir. */
export function tapoHubs(devices: DeviceEntry[]): DeviceEntry[] {
  return devices.filter((d) => !d.via_device_id && /^H\d{3}/i.test(d.model ?? "") && (d.identifiers ?? []).some(([dom]) => dom === TAPO));
}

export async function reloadEntries(baseUrl: string, token: string, entryIds: string[]) {
  for (const id of entryIds) await rest(baseUrl, token, "POST", `/api/config/config_entries/entry/${id}/reload`);
}
