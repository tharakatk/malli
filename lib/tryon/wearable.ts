// Cheap client-side heuristic: does this product look wearable?
// Drives the "✨ Try on" affordance on product cards.

const WEARABLE =
  /\b(saree|sari|osariya|lehenga|shirt|t-?shirt|tee|dress|frock|blouse|kurta|kurti|sarong|skirt|trousers?|pants|jeans|denim|jacket|hoodie|sweater|cardigan|top|gown|necklace|pendant|earrings?|bangles?|bracelet|jewell?ery|chain|ring|watch|sunglass(es)?|spectacles?|hat|cap|scarf|shawl|tie|saree jacket)\b/i;

export function isWearable(text: string): boolean {
  return WEARABLE.test(text);
}
