/**
 * Folding for text typed on an Arabic keyboard.
 *
 * Arabic-Indic (٠١٢) and Persian (۰۱۲) digits are different characters from
 * 0-9, so `\D` treats them as non-digits: a phone number typed on a phone with
 * an Arabic keyboard has "no digits" and is refused or fails to match. Folding
 * to ASCII first makes the same number mean the same thing however it was typed.
 */
export function foldDigits(value: string): string {
  return value
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/**
 * Make two spellings of the same Arabic word compare equal.
 *
 * Removes short-vowel marks and tatweel, and merges the letter forms people use
 * interchangeably when typing quickly: the alef variants, final yaa/alef maqsura
 * and taa marbuta/haa. This is for *searching* only. It is never applied to what
 * is stored or shown, so a name still appears exactly as it was entered.
 */
export function foldArabicLetters(value: string): string {
  return value
    .replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
    .replace(/\u0649/g, "\u064a")
    .replace(/\u0629/g, "\u0647");
}
