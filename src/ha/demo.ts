// Geliştirici modu: Home Assistant olmadan arayüzü denemek için sahte bağlantı.
// Giriş ekranında başlığa 5 kez tıklanınca açılır. Hiçbir şey kaydedilmez, ağa çıkılmaz.
// Servis çağrıları (aç/kapat, parlaklık, kilit, süpürge…) bellekteki durumu değiştirir,
// oda/cihaz düzenlemeleri de bellekte uygulanır; böylece arayüz gerçek HA'daki gibi tepki verir.
import type { Connection, HassEntities, HassEntity } from "home-assistant-js-websocket";
import type { AreaEntry, DeviceEntry, EntityEntry, Registries } from "./client";

export const DEMO_URL = "http://demo.invalid";
export const DEMO_TOKEN = "demo";
export const isDemo = (url: string) => url === DEMO_URL;

type Attrs = Record<string, unknown>;

function now() {
  return new Date().toISOString();
}

function ent(entity_id: string, state: string, attributes: Attrs = {}): HassEntity {
  const ts = now();
  return {
    entity_id,
    state,
    attributes,
    last_changed: ts,
    last_updated: ts,
    context: { id: Math.random().toString(36).slice(2), parent_id: null, user_id: null },
  } as HassEntity;
}

/* ---------------- Örnek ev ---------------- */

interface DemoDevice {
  id: string;
  area: string;
  name: string;
  model?: string;
  manufacturer?: string;
  entities: HassEntity[];
}

function sampleHome(): { entities: HassEntities; reg: Registries } {
  const areas: AreaEntry[] = [
    { area_id: "salon", name: "Salon" },
    { area_id: "mutfak", name: "Mutfak" },
    { area_id: "yatak", name: "Yatak odası" },
    { area_id: "calisma", name: "Çalışma odası" },
    { area_id: "antre", name: "Antre" },
  ];

  const devices: DemoDevice[] = [
    {
      id: "d_salon_avize", area: "salon", name: "Salon Avize", manufacturer: "Philips", model: "Hue White",
      entities: [ent("light.salon_avize", "on", { friendly_name: "Salon Avize", brightness: 180, supported_color_modes: ["brightness"], color_mode: "brightness" })],
    },
    {
      id: "d_salon_led", area: "salon", name: "TV Arkası LED", manufacturer: "Tuya",
      entities: [ent("light.tv_led", "off", { friendly_name: "TV Arkası LED", supported_color_modes: ["brightness"] })],
    },
    {
      id: "d_salon_tv", area: "salon", name: "Televizyon Prizi", manufacturer: "TP-Link", model: "Tapo P110",
      entities: [
        ent("switch.tv_prizi", "on", { friendly_name: "Televizyon Prizi" }),
        ent("sensor.tv_prizi_guc", "86.4", { friendly_name: "Televizyon Prizi Güç", device_class: "power", unit_of_measurement: "W", state_class: "measurement" }),
        ent("sensor.tv_prizi_enerji", "12.73", { friendly_name: "Televizyon Prizi Enerji", device_class: "energy", unit_of_measurement: "kWh", state_class: "total_increasing" }),
      ],
    },
    {
      id: "d_salon_klima", area: "salon", name: "Klima", manufacturer: "Daikin",
      entities: [
        ent("climate.salon_klima", "cool", {
          friendly_name: "Klima", hvac_modes: ["off", "cool", "heat", "auto"], current_temperature: 24.5, temperature: 22,
          min_temp: 16, max_temp: 30, target_temp_step: 0.5,
        }),
      ],
    },
    {
      id: "d_salon_sensor", area: "salon", name: "Salon Sensörü", manufacturer: "Aqara",
      entities: [
        ent("sensor.salon_sicaklik", "23.1", { friendly_name: "Salon Sensörü Sıcaklık", device_class: "temperature", unit_of_measurement: "°C", state_class: "measurement" }),
        ent("sensor.salon_nem", "46", { friendly_name: "Salon Sensörü Nem", device_class: "humidity", unit_of_measurement: "%", state_class: "measurement" }),
      ],
    },
    {
      id: "d_mutfak_spot", area: "mutfak", name: "Mutfak Spot", manufacturer: "Sonoff",
      entities: [ent("light.mutfak_spot", "off", { friendly_name: "Mutfak Spot", supported_color_modes: ["onoff"] })],
    },
    {
      id: "d_kettle", area: "mutfak", name: "Kettle Prizi", manufacturer: "TP-Link", model: "Tapo P110",
      entities: [
        ent("switch.kettle", "off", { friendly_name: "Kettle Prizi" }),
        ent("sensor.kettle_guc", "0", { friendly_name: "Kettle Prizi Güç", device_class: "power", unit_of_measurement: "W", state_class: "measurement" }),
      ],
    },
    {
      id: "d_yatak_lamba", area: "yatak", name: "Abajur", manufacturer: "IKEA",
      entities: [ent("light.abajur", "off", { friendly_name: "Abajur", supported_color_modes: ["brightness"] })],
    },
    {
      id: "d_yatak_hareket", area: "yatak", name: "Yatak Odası Hareket", manufacturer: "Aqara",
      entities: [
        ent("binary_sensor.yatak_hareket", "off", { friendly_name: "Yatak Odası Hareket", device_class: "motion" }),
        ent("sensor.yatak_hareket_isik", "35", { friendly_name: "Yatak Odası Hareket Işık", device_class: "illuminance", unit_of_measurement: "lx" }),
        ent("sensor.yatak_hareket_pil", "82", { friendly_name: "Yatak Odası Hareket Pil", device_class: "battery", unit_of_measurement: "%" }),
      ],
    },
    {
      id: "d_calisma_masa", area: "calisma", name: "Masa Lambası", manufacturer: "Xiaomi",
      entities: [ent("light.masa_lambasi", "on", { friendly_name: "Masa Lambası", brightness: 230, supported_color_modes: ["brightness"], color_mode: "brightness" })],
    },
    {
      id: "d_yazici", area: "calisma", name: "3D Yazıcı", manufacturer: "TP-Link", model: "Tapo P110",
      entities: [
        ent("switch.yazici", "on", { friendly_name: "3D Yazıcı" }),
        ent("sensor.yazici_guc", "142.7", { friendly_name: "3D Yazıcı Güç", device_class: "power", unit_of_measurement: "W", state_class: "measurement" }),
        ent("sensor.yazici_enerji", "38.2", { friendly_name: "3D Yazıcı Enerji", device_class: "energy", unit_of_measurement: "kWh", state_class: "total_increasing" }),
      ],
    },
    {
      id: "d_calisma_hareket", area: "calisma", name: "Çalışma Odası Hareket", manufacturer: "Aqara",
      entities: [
        ent("binary_sensor.calisma_hareket", "on", { friendly_name: "Çalışma Odası Hareket", device_class: "occupancy" }),
        ent("sensor.calisma_hareket_pil", "64", { friendly_name: "Çalışma Odası Hareket Pil", device_class: "battery", unit_of_measurement: "%" }),
      ],
    },
    {
      id: "d_kapi_kilidi", area: "antre", name: "Kapı Kilidi", manufacturer: "Nuki",
      entities: [ent("lock.kapi", "locked", { friendly_name: "Kapı Kilidi" })],
    },
    {
      id: "d_kapi_sensor", area: "antre", name: "Kapı Sensörü", manufacturer: "Aqara",
      entities: [ent("binary_sensor.kapi", "off", { friendly_name: "Kapı Sensörü", device_class: "door" })],
    },
    {
      id: "d_supurge", area: "salon", name: "Robot Süpürge", manufacturer: "Roborock", model: "S8 Pro",
      entities: [
        ent("vacuum.supurge", "docked", { friendly_name: "Robot Süpürge", fan_speed: "balanced", fan_speed_list: ["quiet", "balanced", "turbo", "max"], battery_level: 100 }),
        ent("sensor.supurge_pil", "100", { friendly_name: "Robot Süpürge Pil", device_class: "battery", unit_of_measurement: "%" }),
      ],
    },
  ];

  const loose: HassEntity[] = [
    ent("person.ev_sahibi", "home", { friendly_name: "Ev Sahibi" }),
    ent("sun.sun", "above_horizon", { friendly_name: "Güneş", next_setting: new Date(Date.now() + 4 * 3600_000).toISOString(), next_rising: new Date(Date.now() + 16 * 3600_000).toISOString() }),
    ent("scene.film_gecesi", "unknown", { friendly_name: "Film Gecesi" }),
    ent("script.hepsini_kapat", "off", { friendly_name: "Hepsini Kapat" }),
    ent("automation.aksam_isiklari", "on", { friendly_name: "Akşam ışıkları", id: "demo1", last_triggered: new Date(Date.now() - 20 * 3600_000).toISOString() }),
    ent("automation.hareketle_abajur", "on", { friendly_name: "Hareketle abajur", id: "demo2", last_triggered: null }),
    ent("automation.sabah_klima", "off", { friendly_name: "Sabah klima", id: "demo3", last_triggered: null }),
  ];

  const all = [...devices.flatMap((d) => d.entities), ...loose];
  const entities: HassEntities = Object.fromEntries(all.map((e) => [e.entity_id, e]));
  const reg: Registries = {
    areas,
    devices: devices.map<DeviceEntry>((d) => ({
      id: d.id, area_id: d.area, name: d.name, name_by_user: null,
      model: d.model ?? null, manufacturer: d.manufacturer ?? null, labels: [], identifiers: [["demo", d.id]], config_entries: [], via_device_id: null,
    })),
    entities: devices.flatMap((d) =>
      d.entities.map<EntityEntry>((e) => ({ entity_id: e.entity_id, area_id: null, device_id: d.id, hidden_by: null, disabled_by: null, entity_category: null })),
    ),
  };
  return { entities, reg };
}

/* ---------------- Sahte bağlantı ---------------- */

export interface DemoHandle {
  conn: Connection;
  watchEntities: (cb: (e: HassEntities) => void) => () => void;
}

const ON_OFF = new Set(["light", "switch", "fan", "input_boolean", "automation", "media_player"]);

export function createDemoConnection(): DemoHandle {
  const home = sampleHome();
  let entities: HassEntities = home.entities;
  const reg: Registries = home.reg;
  const entityListeners = new Set<(e: HassEntities) => void>();
  const eventListeners = new Map<string, Set<(ev: unknown) => void>>();
  let labels: { label_id: string; name: string }[] = [];

  const emitEntities = () => entityListeners.forEach((cb) => cb(entities));
  const fire = (type: string, data: unknown = {}) =>
    [eventListeners.get(type), eventListeners.get("*")].forEach((set) => set?.forEach((cb) => cb({ event_type: type, data, time_fired: now() })));

  function setState(id: string, state: string, attrs: Attrs = {}) {
    const old = entities[id];
    if (!old) return;
    const ts = now();
    entities = {
      ...entities,
      [id]: {
        ...old,
        state,
        attributes: { ...old.attributes, ...attrs },
        last_updated: ts,
        last_changed: state !== old.state ? ts : old.last_changed,
      },
    };
  }

  /** Prizin gücünü anahtarla birlikte değiştir (enerji özeti canlı görünsün) */
  function syncPower(switchId: string) {
    const base = switchId.split(".")[1];
    const power = entities[`sensor.${base}_guc`];
    if (!power) return;
    const on = entities[switchId]?.state === "on";
    const typical: Record<string, number> = { tv_prizi: 86.4, kettle: 2050, yazici: 142.7 };
    setState(power.entity_id, on ? String(typical[base] ?? 25) : "0");
  }

  function callService(service: string, data: Attrs) {
    const ids = ([] as string[]).concat((data.entity_id as string | string[] | undefined) ?? []);
    for (const id of ids) {
      const e = entities[id];
      if (!e) continue;
      const dom = id.split(".")[0];
      const { entity_id: _omit, ...rest } = data;
      if (ON_OFF.has(dom) && ["turn_on", "turn_off", "toggle"].includes(service)) {
        const on = service === "toggle" ? e.state !== "on" : service === "turn_on";
        const attrs: Attrs = {};
        const dimmable = ((e.attributes.supported_color_modes as string[] | undefined) ?? []).some((m) => m !== "onoff");
        if (dom === "light" && dimmable) {
          if (on) attrs.brightness = (rest.brightness as number) ?? (rest.brightness_pct != null ? Math.round((rest.brightness_pct as number) * 2.55) : (e.attributes.brightness as number) ?? 255);
          else attrs.brightness = null;
        }
        setState(id, on ? "on" : "off", attrs);
        if (dom === "switch") syncPower(id);
      } else if (dom === "automation" && service === "trigger") {
        setState(id, e.state, { last_triggered: now() });
      } else if (dom === "lock") {
        setState(id, service === "lock" ? "locked" : "unlocked");
      } else if (dom === "climate") {
        if (service === "set_temperature") setState(id, e.state, { temperature: rest.temperature });
        if (service === "set_hvac_mode") setState(id, String(rest.hvac_mode));
        if (service === "turn_off") setState(id, "off");
        if (service === "turn_on") setState(id, "cool");
      } else if (dom === "vacuum") {
        const map: Record<string, string> = { start: "cleaning", return_to_base: "returning", pause: "paused", stop: "idle" };
        if (map[service]) {
          setState(id, map[service]);
          if (service === "return_to_base") setTimeout(() => (setState(id, "docked"), emitEntities()), 4000);
        }
        if (service === "set_fan_speed") setState(id, e.state, { fan_speed: rest.fan_speed });
      } else if (dom === "scene" || dom === "script" || dom === "button" || dom === "input_button") {
        setState(id, dom === "script" ? "off" : now());
      } else {
        setState(id, e.state, rest);
      }
    }
    emitEntities();
  }

  function updateRegistry(type: string, msg: Attrs): unknown {
    const pick = (o: Attrs, keys: string[]) => Object.fromEntries(keys.filter((k) => k in o).map((k) => [k, o[k]]));
    switch (type) {
      case "config/area_registry/create": {
        const name = String(msg.name);
        const area = { area_id: name.toLocaleLowerCase("tr").replace(/[^a-z0-9]+/g, "_") + "_" + Date.now().toString(36), name };
        reg.areas = [...reg.areas, area];
        fire("area_registry_updated");
        return area;
      }
      case "config/area_registry/update": {
        reg.areas = reg.areas.map((a) => (a.area_id === msg.area_id ? { ...a, ...pick(msg, ["name"]) } : a));
        fire("area_registry_updated");
        return reg.areas.find((a) => a.area_id === msg.area_id);
      }
      case "config/area_registry/delete": {
        reg.areas = reg.areas.filter((a) => a.area_id !== msg.area_id);
        reg.devices = reg.devices.map((d) => (d.area_id === msg.area_id ? { ...d, area_id: null } : d));
        fire("area_registry_updated");
        return null;
      }
      case "config/device_registry/update": {
        reg.devices = reg.devices.map((d) => (d.id === msg.device_id ? { ...d, ...pick(msg, ["area_id", "name_by_user", "labels"]) } : d));
        fire("device_registry_updated");
        return reg.devices.find((d) => d.id === msg.device_id);
      }
      case "config/entity_registry/update": {
        reg.entities = reg.entities.map((e) => (e.entity_id === msg.entity_id ? { ...e, ...pick(msg, ["area_id", "hidden_by", "disabled_by"]) } : e));
        fire("entity_registry_updated");
        return { entity_entry: reg.entities.find((e) => e.entity_id === msg.entity_id) };
      }
    }
    return undefined;
  }

  async function handle(msg: Attrs): Promise<unknown> {
    // Gerçek ağ gecikmesine benzesin, arayüzdeki "bekleniyor" durumları da görülsün
    await new Promise((r) => setTimeout(r, 120));
    const type = String(msg.type);
    switch (type) {
      case "config/area_registry/list":
        return reg.areas;
      case "config/device_registry/list":
        return reg.devices;
      case "config/entity_registry/list":
        return reg.entities;
      case "config/label_registry/list":
        return labels;
      case "config/label_registry/create": {
        const label = { label_id: String(msg.name).toLowerCase().replace(/\W+/g, "_"), name: String(msg.name) };
        labels = [...labels, label];
        return label;
      }
      case "call_service": {
        const data = { ...((msg.service_data as Attrs) ?? {}), ...((msg.target as Attrs) ?? {}) };
        callService(String(msg.service), data);
        return { context: { id: "demo" } };
      }
      case "get_states":
        return Object.values(entities);
      case "energy/get_prefs":
        return { energy_sources: [], device_consumption: [] };
      case "recorder/statistics_during_period":
      case "recorder/statistic_during_period":
      case "history/history_during_period":
        return {};
      case "validate_config":
        return {};
      case "config_entries/flow/progress":
        return [];
    }
    const r = updateRegistry(type, msg);
    if (r !== undefined) return r;
    throw { code: "not_supported", message: `Geliştirici modunda desteklenmiyor: ${type}` };
  }

  const conn = {
    connected: true,
    haVersion: "2026.12.0",
    options: { setupRetry: 0 },
    sendMessagePromise: (msg: Attrs) => handle(msg),
    sendMessage: (msg: Attrs) => void handle(msg).catch(() => {}),
    async subscribeEvents(cb: (ev: unknown) => void, eventType?: string) {
      const key = eventType ?? "*";
      if (!eventListeners.has(key)) eventListeners.set(key, new Set());
      eventListeners.get(key)!.add(cb);
      return async () => {
        eventListeners.get(key)?.delete(cb);
      };
    },
    async subscribeMessage() {
      return async () => {};
    },
    addEventListener() {},
    removeEventListener() {},
    close() {
      entityListeners.clear();
      eventListeners.clear();
    },
    reconnect() {},
    ping: async () => {},
  } as unknown as Connection;

  return {
    conn,
    watchEntities(cb) {
      entityListeners.add(cb);
      cb(entities);
      // Hareket sensörü ve güç değerleri ara sıra değişsin
      const timer = setInterval(() => {
        const motion = entities["binary_sensor.yatak_hareket"];
        if (motion && Math.random() < 0.3) setState(motion.entity_id, motion.state === "on" ? "off" : "on");
        const power = entities["sensor.yazici_guc"];
        if (power && entities["switch.yazici"]?.state === "on") setState(power.entity_id, (130 + Math.random() * 25).toFixed(1));
        emitEntities();
      }, 5000);
      return () => {
        clearInterval(timer);
        entityListeners.delete(cb);
      };
    },
  };
}
