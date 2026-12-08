// Ayarlar → "Matter cihazı ekle": Apple Home (ya da başka bir uygulama) eşleştirme koduyla
// cihazı Home Assistant'a da ekler, ardından adını, odasını ve düğme olup olmadığını sorar.
import { useState } from "react";
import type { DeviceEntry } from "../ha/client";
import { commissionMatter, explainMatterError, normalizeCode } from "../ha/matter";
import { BUTTON_LABEL, setButtonLabel } from "../ha/buttons";
import { useHa } from "../state/ha";
import { t, tk } from "../i18n";

const ERRORS = {
  noserver: tk("Home Assistant'ta Matter sunucusu çalışmıyor. Ayarlar → Uygulamalar'dan Matter Server'ı başlat."),
  exists: tk("Bu cihaz Home Assistant'ta zaten ekli."),
  notfound: tk("Cihaz ağda bulunamadı. Apple Home'da eşleştirme modunun hâlâ açık olduğundan (birkaç dakika sürer) ve cihazın açık olduğundan emin ol, sonra yeni bir kodla tekrar dene."),
  code: tk("Kod kabul edilmedi. Apple Home'da yeniden \"Eşleştirme Modunu Aç\" deyip yeni kodu dene."),
  other: tk("Eklenemedi: {e}"),
} as const;

export default function MatterAdd() {
  const { conn, status } = useHa();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [found, setFound] = useState<DeviceEntry[] | null>(null);

  const check = normalizeCode(code);

  async function start() {
    if (!check.ok) return;
    setBusy(true);
    setError(null);
    setFound(null);
    try {
      const devs = await commissionMatter(conn, check.code);
      setFound(devs);
      setCode("");
    } catch (e) {
      const msg = (e as { message?: string })?.message ?? String(e);
      const kind = explainMatterError(msg);
      setError(t(ERRORS[kind], { e: msg }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel-card matter-add">
      <div className="panel-head">
        <h2>{t("Matter cihazı ekle")}</h2>
      </div>
      <ol className="steps muted small">
        <li>{t("Yeni cihazı önce telefondan Apple Home'a ekle (ilk kurulum Bluetooth ister, bu uygulama yapamaz).")}</li>
        <li>{t("Apple Home'da cihaza uzun bas → Ayarlar → \"Eşleştirme Modunu Aç\". Ekranda bir kurulum kodu çıkar.")}</li>
        <li>{t("Kodu aşağıya yaz. Cihaz Apple Home'da kalır, Home Assistant'a da eklenir.")}</li>
      </ol>
      <div className="matter-code">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && start()}
          placeholder={t("Kurulum kodu, ör. 1234-567-8901")}
          disabled={busy}
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
        />
        <button className="btn-primary" disabled={!check.ok || busy || status !== "connected"} onClick={start}>
          {busy ? t("Ekleniyor…") : t("Ekle")}
        </button>
      </div>
      {!check.ok && check.reason === "format" && (
        <p className="muted small">{t("Kod 11 ya da 21 haneli olmalı (tireler önemli değil) ya da MT: ile başlamalı.")}</p>
      )}
      {busy && <p className="muted small">{t("Cihaz aranıyor ve ekleniyor; bir dakikaya kadar sürebilir.")}</p>}
      {error && <p className="error-text">{error}</p>}
      {found && found.length === 0 && (
        <p className="muted">{t("Home Assistant kodu kabul etti ama yeni bir cihaz görünmedi. Cihaz zaten ekliyse Tüm Cihazlar'da ara.")}</p>
      )}
      {found?.map((d) => <NewDevice key={d.id} device={d} />)}
    </section>
  );
}

export function NewDevice({ device }: { device: DeviceEntry }) {
  const { conn, registries } = useHa();
  const [name, setName] = useState(device.name_by_user || device.name || "");
  const [area, setArea] = useState(device.area_id ?? "");
  const [asButton, setAsButton] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const areas = [...registries.areas].sort((a, b) => a.name.localeCompare(b.name, "tr"));

  async function save() {
    setState("busy");
    setError(null);
    try {
      await conn.sendMessagePromise({
        type: "config/device_registry/update",
        device_id: device.id,
        name_by_user: name.trim() && name.trim() !== device.name ? name.trim() : null,
        area_id: area || null,
      });
      if (asButton && !(device.labels ?? []).includes(BUTTON_LABEL)) await setButtonLabel(conn, device.id, true, device.labels ?? []);
      setState("done");
    } catch (e) {
      setError((e as { message?: string })?.message ?? String(e));
      setState("idle");
    }
  }

  return (
    <div className="matter-new">
      <p className="ok-text">
        ✓ {t("Eklendi")}: {[device.manufacturer, device.model].filter(Boolean).join(" ") || device.name}
      </p>
      {state === "done" ? (
        <p className="muted small">
          {t("{name} kaydedildi.", { name: name.trim() || device.name || "" })}{" "}
          {asButton ? t("Akıllı Düğmeler sayfasından ne yapacağını seçebilirsin.") : t("Odalar ve Tüm Cihazlar sayfalarında görünür.")}
        </p>
      ) : (
        <div className="matter-form">
          <label>
            <span className="muted small">{t("Ad")}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            <span className="muted small">{t("Oda")}</span>
            <select value={area} onChange={(e) => setArea(e.target.value)}>
              <option value="">{t("Odasız")}</option>
              {areas.map((a) => (
                <option key={a.area_id} value={a.area_id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="check">
            <input type="checkbox" checked={asButton} onChange={(e) => setAsButton(e.target.checked)} />
            {t("Akıllı Düğmeler'e de ekle")}
          </label>
          <button className="btn-primary" disabled={state === "busy"} onClick={save}>
            {state === "busy" ? t("Kaydediliyor…") : t("Kaydet")}
          </button>
        </div>
      )}
      {error && <p className="error-text">{t("Hata")}: {error}</p>}
    </div>
  );
}
