import { useMemo, useState } from "react";
import { useHa, useHaControls } from "../state/ha";
import { usePrefs } from "../state/prefs";
import { filterDevices, groupByArea } from "../ha/filter";
import { deviceIsOn, isUnavailable, type DeviceItem } from "../ha/devices";
import { kindOf, type Kind } from "../ha/kinds";
import { fmtWatts } from "../ha/energy";
import DeviceCard, { EmptyState } from "../ui/DeviceCard";
import Icon from "../ui/Icon";
import { t } from "../i18n";

/** Işıklar ya da Prizler: o türdeki cihazlar oda oda. */
export default function KindPage({ kind, onOpen }: { kind: Kind; onOpen: (key: string) => void }) {
  const { devices } = useHa();
  const { prefs } = usePrefs();
  const [query, setQuery] = useState("");

  const all = useMemo(() => devices.filter((d) => kindOf(d, prefs.kinds) === kind), [devices, prefs.kinds, kind]);
  const rooms = useMemo(() => groupByArea(filterDevices(all, query, "all", [])), [all, query]);
  const onCount = all.filter(deviceIsOn).length;

  return (
    <div className="page">
      <div className="toolbar2">
        <label className="search-box">
          <Icon name="search" size={16} />
          <input
            placeholder={kind === "light" ? t("Işık ya da oda ara…") : t("Priz ya da oda ara…")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <span className="muted small">
          {kind === "light"
            ? t("{n} ışık · {on} açık", { n: all.length, on: onCount })
            : t("{n} priz · {on} açık", { n: all.length, on: onCount })}
        </span>
      </div>

      {rooms.length === 0 ? (
        <EmptyState
          icon={kind === "light" ? "bulb" : "plug"}
          title={query ? t("Eşleşen cihaz yok") : kind === "light" ? t("Işık bulunamadı") : t("Priz bulunamadı")}
          text={t("Bir cihaz yanlış sayfadaysa ayrıntısını açıp \"Tür\" seçeneğinden değiştirebilirsin.")}
        />
      ) : (
        rooms.map(([room, list]) => <KindRoom key={room} name={room} list={list} kind={kind} onOpen={onOpen} />)
      )}
    </div>
  );
}

function KindRoom({ name, list, kind, onOpen }: { name: string; list: DeviceItem[]; kind: Kind; onOpen: (key: string) => void }) {
  const { commands, status } = useHaControls();
  const onList = list.filter((d) => deviceIsOn(d) && !isUnavailable(d.primary));
  const watts = list.reduce((s, d) => s + (d.power ? Number(d.power.state) || 0 : 0), 0);
  const hasPower = list.some((d) => d.power);

  const allOff = () => {
    for (const d of onList) if (!commands.pending.has(d.primary.entity_id)) commands.run(d.primary, d.name);
  };

  return (
    <section className="section">
      <div className="section-head">
        <h2>{name}</h2>
        <span className="section-meta">
          {t("{n} cihaz · {on} açık", { n: list.length, on: onList.length })}
          {hasPower ? ` · ${fmtWatts(watts)}` : ""}
        </span>
        {onList.length > 1 && (
          <span className="room-tools">
            <button className="link" disabled={status !== "connected"} onClick={allOff}>
              {kind === "light" ? t("Odadaki ışıkları kapat") : t("Odadaki prizleri kapat")}
            </button>
          </span>
        )}
      </div>
      <div className="grid-wrap">
        <div className="device-grid">
          {list.map((d) => (
            <DeviceCard key={d.key} device={d} onOpen={onOpen} />
          ))}
        </div>
      </div>
    </section>
  );
}
