// Data contract for characters (cast.json). Shared by the browser engine and the Node validator.
import { z } from "zod";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "expected a #rrggbb colour");
export const HAIR_STYLES = ["sidePart", "bob", "long", "ponytail", "tufts", "bun", "curly", "spikyTop", "bald", "beanie", "rainHat", "cap",
  // kit 2026-12-08 (owner's avatar references): messy swept spikes, fluffy layered fringe, chunky wavy top, high messy bun, long straight with a blunt fringe
  "messy", "fluffy", "wavy", "messyBun", "longFringe"] as const;

const torso = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("plain"), color: hex }).strict(),
  z.object({ kind: z.literal("varsity"), color: hex, strip: hex, trim: hex.optional() }).strict(),
  z.object({ kind: z.literal("stripes"), color: hex, color2: hex, bands: z.number().int().min(2).max(12).optional() }).strict(),
  z.object({ kind: z.literal("plaid"), color: hex, color2: hex }).strict(),
  z.object({ kind: z.literal("coat"), color: hex, trim: hex }).strict(),
  // kit 2026-12-08
  z.object({ kind: z.literal("hoodie"), color: hex, strings: hex.optional() }).strict(),            // hood at the neck, drawstrings, front pocket
  z.object({ kind: z.literal("jacket"), color: hex, shirt: hex, shirt2: hex.optional(), bands: z.number().int().min(2).max(12).optional() }).strict(), // open jacket with collar over a tee (shirt2 = stripes)
  z.object({ kind: z.literal("blazer"), color: hex, shirt: hex, tie: hex }).strict(),               // school blazer, shirt collar, loose tie
  z.object({ kind: z.literal("laced"), color: hex, lace: hex }).strict(),                           // fitted top with a laced front and a collar line
]);

/** signature accessories: glasses (round frames), headphones (band + cups), scarf (wrap + tail), backpack (pack + straps),
 *  apron (bib apron, color2 = pocket and ties), badge (name badge on the chest, color2 = its stripe) */
export const EXTRA_KINDS = ["glasses", "headphones", "scarf", "backpack", "apron", "badge",
  // kit 2026-12-08: pendant on a cord (color2 = the stone), thin chain with a small pendant, headband with a bow (color2),
  // a bow on the side of the head, a knotted neck bandana, a bag on a strap across the body (color2 = strap)
  "pendant", "chain", "headband", "bow", "bandana", "crossbag"] as const;
const extra = z.object({ kind: z.enum(EXTRA_KINDS), color: hex, color2: hex.optional() }).strict();

export const characterDef = z.object({
  skin: hex,
  hair: z.object({ style: z.enum(HAIR_STYLES), color: hex }).strict(),
  outfit: z.object({
    torso,
    sleeves: z.object({ color: hex, length: z.number().min(0).max(1).optional(), cuff: hex.optional() }).strict().optional(),
    // wash = faded-denim highlight down the front; sole = a two-tone sneaker sole; boots = tall boots (bootTop = a fluffy cuff)
    legs: z.object({ color: hex, length: z.number().min(0).max(1).optional(), shoes: hex.optional(), wash: hex.optional(),
                     sole: hex.optional(), boots: hex.optional(), bootTop: hex.optional() }).strict(),
  }).strict(),
  extras: z.array(extra).optional(),
}).strict();

export const castFile = z.record(z.string().regex(/^[a-z][a-zA-Z0-9_]*$/), characterDef);
export type CharacterDef = z.infer<typeof characterDef>;
export type CastFile = z.infer<typeof castFile>;
