import { useRef, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { HaSettings } from "../ha/settings";
import { t } from "../i18n";

interface Props {
  initial: HaSettings | null;
  /** Kayıtlı bir token var → alan boş bırakılırsa o kullanılır */
  hasSavedToken?: boolean;
  error: string | null;
  busy: boolean;
  onSubmit: (s: HaSettings) => void;
  /** Başlığa art arda 5 tıklama: HA olmadan geliştirici moduna gir */
  onDemo?: () => void;
}

const DEMO_TAPS = 5;
const DEMO_WINDOW_MS = 3000;

export default function Login({ initial, hasSavedToken, error, busy, onSubmit, onDemo }: Props) {
  const [url, setUrl] = useState(initial?.url ?? "http://homeassistant.local:8123");
  const [token, setToken] = useState(initial?.token ?? "");
  const taps = useRef<number[]>([]);

  function onTitleTap() {
    if (!onDemo) return;
    const t0 = Date.now();
    taps.current = [...taps.current.filter((x) => t0 - x < DEMO_WINDOW_MS), t0];
    if (taps.current.length >= DEMO_TAPS) {
      taps.current = [];
      onDemo();
    }
  }

  return (
    <div className="login">
      <form
        className="login-card"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ url: url.trim(), token: token.trim() });
        }}
      >
        <h1 onClick={onTitleTap} style={{ userSelect: "none" }}>Ev Kontrol</h1>
        <p className="muted">{t("Home Assistant'a bağlan")}</p>

        <label>
          {t("Adres")}
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="http://homeassistant.local:8123" />
        </label>

        <label>
          {t("Uzun ömürlü erişim jetonu")}
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder={hasSavedToken ? t("Kayıtlı token kullanılacak") : "eyJhbGciOi..."}
          />
        </label>
        <p className="hint">
          {hasSavedToken ? (
            <>{isTauri() ? t("Token bu bilgisayarda kayıtlı; değiştirmek istemiyorsan boş bırak.") : t("Token bu tarayıcıda kayıtlı; değiştirmek istemiyorsan boş bırak.")}</>
          ) : (
            <>{isTauri()
              ? t("HA → Profil → Güvenlik → Uzun ömürlü erişim jetonları → Jeton oluştur. Bir kez girmen yeter; Windows'ta güvenle saklanır.")
              : t("HA → Profil → Güvenlik → Uzun ömürlü erişim jetonları → Jeton oluştur. Token bu tarayıcıda saklanır; bu cihaz için ayrı bir jeton oluştur, cihaz kaybolursa yalnızca onu silersin.")}</>
          )}
        </p>

        {error && <div className="error">{error}</div>}

        <button type="submit" disabled={busy || !url || (!token && !hasSavedToken)}>
          {busy ? t("Bağlanıyor…") : t("Bağlan")}
        </button>
      </form>
    </div>
  );
}
