import { base44 } from "@/api/base44Client";

/** Permission-gated delete via backend function (audit + featured fallback included). */
export async function deleteTradingCardRecord(cardOrId) {
  const cardId = typeof cardOrId === "string" ? cardOrId : cardOrId?.id;
  if (!cardId) throw new Error("Missing trading card id.");

  const res = await base44.functions.invoke("deleteTradingCard", { card_id: cardId });
  if (res?.data?.error) {
    throw new Error(res.data.error);
  }
  if (res?.data && res.data.ok === false) {
    throw new Error(res.data.error || "Could not delete trading card.");
  }
  return res?.data || { ok: true, deleted_id: cardId };
}
