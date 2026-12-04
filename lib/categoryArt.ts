/**
 * One Australian animal per visa category (3D illustrations from thiings.co).
 * Keyed by category slug; unknown slugs fall back to the kookaburra.
 */
const ART: Record<string, { src: string; animal: string }> = {
  visitor: { src: "/thiings/quokka.webp", animal: "Quokka" },
  study: { src: "/thiings/koala.webp", animal: "Koala" },
  work: { src: "/thiings/kangaroo.webp", animal: "Kangaroo" },
  family: { src: "/thiings/wombat.webp", animal: "Wombat" },
  other: { src: "/thiings/kookaburra.webp", animal: "Kookaburra" },
};

export function categoryArt(slug: string) {
  return ART[slug] ?? ART.other;
}
