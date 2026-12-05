/**
 * Shared client-side search matcher supporting trimmed queries,
 * multi-word token AND matching across fields, and digit-normalized phone matching.
 */
export function matchesSearchQuery(query, fields = []) {
  const trimmed = String(query ?? '').trim().toLowerCase();
  if (!trimmed) return true;

  const normalizedFields = fields
    .filter((value) => value !== null && value !== undefined)
    .map((value) => String(value).trim().toLowerCase())
    .filter(Boolean);

  if (normalizedFields.length === 0) return false;

  const combinedText = normalizedFields.join(' ');
  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.every((token) => combinedText.includes(token))) {
    return true;
  }

  const digitsQuery = trimmed.replace(/\D/g, '');
  if (digitsQuery.length >= 3) {
    return normalizedFields.some((field) => field.replace(/\D/g, '').includes(digitsQuery));
  }

  return false;
}
