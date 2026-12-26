export function normalise(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x0966))
    // 92,000 and 1,50,000 are single numbers.
    .replace(/(\d),(?=(?:\d{2},)*\d{3}(?!\d))/g, "$1")
    .replace(/(\d)\.(?=\d)/g, "$1·")
    .replace(/[^\p{L}\p{M}\p{N}·]+/gu, " ")
    .replace(/·/g, ".")
    .trim();
}

export function containsPhrase(text: string, phrase: string): boolean {
  const needle = normalise(phrase);
  return needle !== "" && ` ${normalise(text)} `.includes(` ${needle} `);
}

const DEVANAGARI_CONSONANTS: Record<string, string> = {
  क: "k", ख: "k", ग: "g", घ: "g", ङ: "n", च: "c", छ: "c", ज: "j", झ: "j",
  ञ: "n", ट: "t", ठ: "t", ड: "d", ढ: "d", ण: "n", त: "t", थ: "t", द: "d",
  ध: "d", न: "n", प: "p", फ: "f", ब: "b", भ: "b", म: "m", र: "r", ल: "l",
  व: "v", श: "s", ष: "s", स: "s", "ं": "n", "ँ": "n",
};

/**
 * Reduces a name to its rough consonant sounds, so "Dolo" and "डोलो" can be
 * compared. Only good enough to spot a clearly different name.
 */
export function soundSkeleton(text: string): string {
  return normalise(text)
    .normalize("NFD")
    .replace(/ज़/g, "j")
    .replace(/[\u0900-\u097F]/g, (char) => DEVANAGARI_CONSONANTS[char] ?? "")
    .replace(/ph/g, "f")
    .replace(/sh/g, "s")
    // Marked first, so "chi" keeps its sound while "ci" becomes "si".
    .replace(/ch/g, "q")
    .replace(/th/g, "t")
    .replace(/x/g, "ks")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/[cq]/g, "k")
    .replace(/z/g, "j")
    .replace(/w/g, "v")
    .replace(/m(?=[bp])/g, "n")
    .replace(/[^bdfgjklmnprstv]/g, "")
    .replace(/(.)\1+/g, "$1");
}

export function hasDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}
