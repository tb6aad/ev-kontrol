// Ayarlar → "Tapo cihazı ekle": HA'nın bulduğu ya da IP'si yazılan Tapo cihazını ekler;
// hub'a eklenen yeni alt cihazlar için hub'ı yeniler.
import { useEffect, useState } from "react";
import type { DeviceEntry } from "../ha/client";
import { addTapo, devicesOfEntry, discoveredTapo, reloadEntries, tapoHubs, validHost, type DiscoveredTapo, type TapoError } from "../ha/tapo";
import { useHa } from "../state/ha";
import { NewDevice } from "./MatterAdd";
import { t, tk } from "../i18n";

const ERRORS: Record<TapoError, string> = {
  invalid_auth: tk("Tapo e-postası ya da şifresi yanlış."),
  cannot_connect: tk("Cihaza bağlanılamadı. IP adresini ve cihazın açık olduğunu kontrol et."),
  invalid_hostname: tk("IP adresi geçersiz."),
  already_configured: tk("Bu cihaz Home Assistant'ta zaten ekli."),
  unknown: tk("Eklenemedi. Ayrıntı Home Assistant günlüğünde."),
};

export default function TapoAdd() {
  const { conn, registries, settings, status } = useHa();
  const [found, setFound] = useState<DiscoveredTapo[]>([]);
  const [host, setHost] = useState("");
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<DeviceEntry[] | null>(null);
  const [hubMsg, setHubMsg] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (status !== "connected") return;
    discoveredTapo(conn).then(setFound).catch(() => setFound([]));
  }, [conn, status, tick]);

  const hubs = tapoHubs(registries.devices);
  const hubEntries = [...new Set(hubs.flatMap((h) => h.config_entries ?? []))];
  const ready = validHost(host) && user.trim().length > 0 && pass.length > 0 && status === "connected";

  async function add() {
    if (!ready) return;
    setBusy(true);
    setError(null);
    setAdded(null);
    try {
      const r = await addTapo(settings.url, settings.token, host, user, pass);
      if (!r.ok) {
        setError(t(ERRORS[r.error]));
        return;
      }
      setPass("");
      setHost("");
      setAdded(await devicesOfEntry(conn, r.entryId));
      setTick((n) => n + 1);
    } catch (e) {
      setError(t("Eklenemedi: {e}", { e: (e as { message?: string })?.message ?? String(e) }));
    } finally {
      setBusy(false);
    }
  }

  async function refreshHubs() {
    setHubMsg(t("Hub yenileniyor…"));
    try {
      await reloadEntries(settings.url, settings.token, hubEntries);
      setHubMsg(t("Hub yenilendi. Yeni alt cihazlar birkaç saniye içinde Tüm Cihazlar'da görünür."));
    } catch (e) {
      setHubMsg(t("Eklenemedi: {e}", { e: (e as { message?: string })?.message ?? String(e) }));
    }
  }

  return (
    <section className="panel-card tapo-add">
      <div className="panel-head">
        <h2>{t("Tapo cihazı ekle")}</h2>
      </div>
      <ol className="steps muted small">
        <li>{t("Yeni cihazı önce telefondan Tapo uygulamasına ekle.")}</li>
        <li>{t("Hub'a bağlanan cihazlar (anahtar, sensör, düğme) için aşağıdan hub'ı yenilemen yeter.")}</li>
        <li>{t("Priz, ampul gibi Wi-Fi cihazları için IP adresini ve Tapo hesabını yazıp ekle. IP'yi Deco uygulamasında görebilirsin; adresin değişmemesi için orada sabitle.")}</li>
      </ol>

      {hubEntries.length > 0 && (
        <div className="setting-row">
          <span>
            <b>{t("Hub'daki yeni cihazları getir")}</b>
            <span className="muted small">{hubs.map((h) => h.name_by_user || h.name).filter((v, i, a) => a.indexOf(v) === i).join(", ")}</span>
          </span>
          <button className="btn-small" disabled={status !== "connected"} onClick={refreshHubs}>
            {t("Hub'ı yenile")}
          </button>
        </div>
      )}
      {hubMsg && <p className="muted small">{hubMsg}</p>}

      {found.length > 0 && (
        <div className="tapo-found">
          <b>{t("Home Assistant'ın bulduğu cihazlar")}</b>
          <div className="chips">
            {found.map((f) => (
              <button key={f.flowId} className={host === f.host ? "active" : ""} onClick={() => setHost(f.host)}>
                {f.model} · {f.host}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="tapo-form">
        <label>
          <span className="muted small">{t("IP adresi")}</span>
          <input value={host} onChange={(e) => setHost(e.target.value)} placeholder="192.168.68.50" disabled={busy} spellCheck={false} />
        </label>
        <label>
          <span className="muted small">{t("Tapo e-postası")}</span>
          <input type="email" value={user} onChange={(e) => setUser(e.target.value)} disabled={busy} autoComplete="username" spellCheck={false} />
        </label>
        <label>
          <span className="muted small">{t("Tapo şifresi")}</span>
          <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} disabled={busy} autoComplete="current-password" onKeyDown={(e) => e.key === "Enter" && add()} />
        </label>
        <button className="btn-primary" disabled={!ready || busy} onClick={add}>
          {busy ? t("Ekleniyor…") : t("Ekle")}
        </button>
      </div>
      <p className="muted small">{t("E-posta ve şifre yalnızca Home Assistant'a iletilir; bu uygulamada saklanmaz ve gösterilmez.")}</p>
      {error && <p className="error-text">{error}</p>}
      {added && added.length === 0 && <p className="muted">{t("Cihaz eklendi ama henüz görünmedi; birazdan Tüm Cihazlar'da çıkar.")}</p>}
      {added?.map((d) => <NewDevice key={d.id} device={d} />)}
    </section>
  );
}
