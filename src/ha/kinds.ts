// Cihazları "Işıklar" ve "Prizler" sayfalarına ayırır.
// HA'da birçok lamba anahtarı akıllı priz/röle olarak (device_class: outlet) kayıtlı olduğundan
// yalnızca domain'e bakmak yetmez; ada da bakılır. Kullanıcı cihaz ayrıntısından türü elle değiştirebilir.
import { domainOf, type DeviceItem } from "./devices";

export type Kind = "light" | "outlet";
/** Kullanıcının elle seçtiği tür; "none" = iki sayfada da gösterme */
export type KindChoice = Kind | "none";

const LIGHT_WORDS = /lamba|ışık|isik|abajur|avize|aydınlatma|aydinlatma|spot|\bled\b|anahtar|light|lamp|bulb/i;
const OUTLET_WORDS = /priz|plug|outlet|socket/i;
/** Düğme olarak kullanılan anahtarlar ne ışık ne priz */
const BUTTON_WORDS = /düğme|dugme|button/i;

/** Ada ve türe bakarak tahmin; uymayan cihazlar için null. */
export function guessKind(d: DeviceItem): Kind | null {
  const p = d.primary;
  const domain = domainOf(p.entity_id);
  if (domain === "light") return "light";
  if (domain !== "switch") return null;
  const text = `${d.name} ${(p.attributes.friendly_name as string) ?? ""}`.toLocaleLowerCase("tr");
  if (BUTTON_WORDS.test(text)) return null;
  if (LIGHT_WORDS.test(text)) return "light";
  if (OUTLET_WORDS.test(text) || p.attributes.device_class === "outlet") return "outlet";
  return null;
}

export function kindOf(d: DeviceItem, choices: Record<string, KindChoice>): Kind | null {
  const c = choices[d.key];
  if (c === "none") return null;
  return c ?? guessKind(d);
}
