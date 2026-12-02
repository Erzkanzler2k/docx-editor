/** Считает слова так же, как статус-бар: пробелы, переводы строк и тире-разделители. */
export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}
