import { describe, expect, it } from "vitest";
import type { HassEntities, HassEntity } from "home-assistant-js-websocket";
import { buildAutomation, buttonCandidates, discoverButtons } from "../buttons";
import type { Registries } from "../client";

const ent = (id: string, name: string, state = "off"): HassEntity => ({
  entity_id: id, state, attributes: { friendly_name: name },
  last_changed: "", last_updated: "", context: { id: "", parent_id: null, user_id: null },
});
const reg = (id: string, device_id: string) => ({
  entity_id: id, device_id, area_id: null, hidden_by: null, disabled_by: null, entity_category: null,
});

describe("anahtar tabanlı düğmeler", () => {
  const entities: HassEntities = {
    "switch.salon_1": ent("switch.salon_1", "Salon Lambası 1 Anahtar (1)"),
    "switch.salon_2": ent("switch.salon_2", "Salon Lambası 1 Anahtar (2)"),
    "switch.dugme3_1": ent("switch.dugme3_1", "Akıllı Düğme 3 Anahtar (1)"),
    "switch.priz": ent("switch.priz", "Priz"),
  };
  const registries: Registries = {
    areas: [{ area_id: "salon", name: "Salon" } as Registries["areas"][number]],
    devices: [
      { id: "s1", name: "Salon Lambası 1", name_by_user: null, area_id: "salon", labels: ["akilli_dugme"] },
      { id: "d3", name: "SONOFF", name_by_user: "Akıllı Düğme 3", area_id: null },
      { id: "p", name: "Priz", name_by_user: null, area_id: null },
    ],
    entities: [reg("switch.salon_1", "s1"), reg("switch.salon_2", "s1"), reg("switch.dugme3_1", "d3"), reg("switch.priz", "p")],
  };

  it("etiketli ya da adı düğme olan cihazlar bulunur, diğerleri bulunmaz", () => {
    const b = discoverButtons(entities, registries);
    expect(b.map((x) => x.name)).toEqual(["Akıllı Düğme 3", "Salon Lambası 1"]);
    const salon = b.find((x) => x.deviceId === "s1")!;
    expect(salon.channels.map((c) => c.label)).toEqual(["Kanal 1", "Kanal 2"]);
    expect(salon.channels[0].slots.map((s) => s.eventType)).toEqual(["*", "on", "off"]);
  });

  it("otomasyon yalnızca elle basışta ve istenen durumda çalışır", () => {
    const b = discoverButtons(entities, registries).find((x) => x.deviceId === "s1")!;
    const cfg = buildAutomation(b, { "switch.salon_2|on": { action: "on", target: "light.abajur" } }, (id) => id);
    expect(cfg.triggers).toEqual([
      expect.objectContaining({ entity_id: "switch.salon_2", not_from: ["unavailable", "unknown"] }),
    ]);
    const conds = JSON.stringify(cfg.actions);
    expect(conds).toContain("context.user_id is none");
    expect(conds).toContain('"state":"on"');
  });

  it("etiketle eklenen çıkarılabilir; eklenebilecekler listesinde yalnızca düğme olmayanlar var", () => {
    const b = discoverButtons(entities, registries);
    expect(b.find((x) => x.deviceId === "s1")!.source).toBe("label");
    expect(b.find((x) => x.deviceId === "d3")!.source).toBe("name");
    expect(buttonCandidates(entities, registries, b).map((c) => c.name)).toEqual(["Priz"]);
  });
});

describe("Matter kurulum kodu", () => {
  it("tireli/boşluklu 11 ve 21 haneli kodlar ile MT: kabul edilir, diğerleri edilmez", async () => {
    const { normalizeCode } = await import("../matter");
    expect(normalizeCode("3497-011-2332")).toEqual({ ok: true, code: "34970112332" });
    expect(normalizeCode(" 3497 011 2332 ")).toEqual({ ok: true, code: "34970112332" });
    expect(normalizeCode("749701123365521327694")).toEqual({ ok: true, code: "749701123365521327694" });
    expect(normalizeCode("mt:y.k9042c00ka0648g00")).toEqual({ ok: true, code: "MT:Y.K9042C00KA0648G00" });
    expect(normalizeCode("")).toEqual({ ok: false, reason: "empty" });
    expect(normalizeCode("1234-567")).toEqual({ ok: false, reason: "format" });
  });
});

describe("Tapo", () => {
  it("IP doğrulama ve hub seçimi", async () => {
    const { validHost, tapoHubs } = await import("../tapo");
    expect(validHost("192.168.68.50")).toBe(true);
    expect(validHost(" 192.168.68.50 ")).toBe(true);
    expect(validHost("192.168 .1")).toBe(false);
    expect(validHost("")).toBe(false);
    const hubs = tapoHubs([
      { id: "h", name: "Akıllı Hub", name_by_user: null, area_id: null, model: "H100", identifiers: [["tapo", "x"]] },
      { id: "p", name: "Priz", name_by_user: null, area_id: null, model: "P100", identifiers: [["tapo", "y"]] },
      { id: "m", name: "Matter hub", name_by_user: null, area_id: null, model: "H100", identifiers: [["matter", "z"]] },
    ]);
    expect(hubs.map((h) => h.id)).toEqual(["h"]);
    const { isNotTapo } = await import("../tapo");
    expect(["M4R", "X20", "Deco M5", "P100", "L530", "H100", "S210", "P110M", "T100"].map(isNotTapo)).toEqual([true, true, true, false, false, false, false, false, false]);
  });
});
