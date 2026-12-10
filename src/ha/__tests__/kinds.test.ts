import { describe, expect, it } from "vitest";
import type { HassEntity } from "home-assistant-js-websocket";
import { guessKind, kindOf } from "../kinds";
import type { DeviceItem } from "../devices";

const ent = (id: string, name: string, attrs: Record<string, unknown> = {}): HassEntity => ({
  entity_id: id, state: "off", attributes: { friendly_name: name, ...attrs },
  last_changed: "", last_updated: "", context: { id: "", parent_id: null, user_id: null },
});
const dev = (key: string, name: string, primary: HassEntity): DeviceItem => ({
  key, name, area: "Salon", areaId: "salon", entities: [primary], primary,
});

describe("ışık / priz ayrımı", () => {
  it("light domain'i her zaman ışık", () => {
    expect(guessKind(dev("a", "Abajur", ent("light.abajur", "Abajur Light Bulb")))).toBe("light");
  });
  it("priz olarak kayıtlı ama adı lamba olan anahtar ışık sayılır", () => {
    expect(guessKind(dev("b", "Salon Lambası 1", ent("switch.salon_1", "Salon Lambası 1 Anahtar (1)", { device_class: "outlet" })))).toBe("light");
    expect(guessKind(dev("c", "Akıllı Anahtar", ent("switch.akilli_anahtar", "Akıllı Anahtar", { device_class: "outlet" })))).toBe("light");
  });
  it("outlet ya da adı priz olan anahtar priz sayılır", () => {
    expect(guessKind(dev("d", "TV Sehpası", ent("switch.tv", "TV Sehpası", { device_class: "outlet" })))).toBe("outlet");
    expect(guessKind(dev("e", "Giriş Priz", ent("switch.giris_priz", "Giriş Priz")))).toBe("outlet");
  });
  it("süpürge, kamera ve tanımsız anahtar hiçbir sayfaya girmez", () => {
    expect(guessKind(dev("f", "Roborock", ent("vacuum.roborock", "Roborock")))).toBeNull();
    expect(guessKind(dev("g", "Bilgisayar", ent("switch.bilgisayar", "Bilgisayar")))).toBeNull();
  });
  it("elle seçim tahmini ezer", () => {
    const d = dev("h", "Akıllı Röle 1", ent("switch.role", "Akıllı Röle 1", { device_class: "outlet" }));
    expect(kindOf(d, {})).toBe("outlet");
    expect(kindOf(d, { h: "light" })).toBe("light");
    expect(kindOf(d, { h: "none" })).toBeNull();
  });
});

describe("çok kanallı anahtar", () => {
  it("numaralı iki switch ayrı kart olur: Salon Lambası 1.1 / 1.2", async () => {
    const { splitChannels } = await import("../devices");
    const a = ent("switch.s1_1", "Salon Lambası 1 Anahtar (1)");
    const b = ent("switch.s1_2", "Salon Lambası 1 Anahtar (2)");
    const parts = splitChannels({ key: "dev", name: "Salon Lambası 1", area: "Salon", areaId: "salon", deviceId: "dev", entities: [a, b], primary: a });
    expect(parts.map((p) => [p.key, p.name, p.primary.entity_id])).toEqual([
      ["dev#1", "Salon Lambası 1.1", "switch.s1_1"],
      ["dev#2", "Salon Lambası 1.2", "switch.s1_2"],
    ]);
    expect(guessKind(parts[0])).toBe("light");
  });
  it("adı değiştirilmiş kanallar özgün numarayla bölünür ve kendi adını taşır", async () => {
    const { splitChannels } = await import("../devices");
    const a = ent("switch.lamba", "Yatak Odası Lambası");
    const b = ent("switch.tus", "Yatak Odası Başlık Tuşu");
    const parts = splitChannels({ key: "dev", name: "Yatak Odası", area: "Yatak", areaId: "y", deviceId: "dev", entities: [a, b], primary: a, chan: { "switch.lamba": "1", "switch.tus": "2" } });
    expect(parts.map((p) => [p.key, p.name])).toEqual([
      ["dev#1", "Yatak Odası Lambası"],
      ["dev#2", "Yatak Odası Başlık Tuşu"],
    ]);
  });
  it("tek kanallı cihaz bölünmez; adı düğme olan ne ışık ne priz", async () => {
    const { splitChannels } = await import("../devices");
    const a = ent("switch.x", "Abajur");
    expect(splitChannels(dev("x", "Abajur", a))).toHaveLength(1);
    expect(guessKind(dev("y", "Akıllı Düğme 3.1", ent("switch.d", "Akıllı Düğme 3 Anahtar (1)", { device_class: "outlet" })))).toBeNull();
  });
});
