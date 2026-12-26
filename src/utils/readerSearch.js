// src/utils/readerSearch.js
// English fuzzy search against Kannada reader content.

const VOWELS = {
  ಅ: "a",
  ಆ: "a",
  ಇ: "i",
  ಈ: "i",
  ಉ: "u",
  ಊ: "u",
  ಋ: "ru",
  ೠ: "ru",
  ಌ: "lu",
  ೡ: "lu",
  ಎ: "e",
  ಏ: "e",
  ಐ: "ai",
  ಒ: "o",
  ಓ: "o",
  ಔ: "au",
};

const VOWEL_SIGNS = {
  "ಾ": "a",
  "ಿ": "i",
  "ೀ": "i",
  "ು": "u",
  "ೂ": "u",
  "ೃ": "ru",
  "ೄ": "ru",
  "ೆ": "e",
  "ೇ": "e",
  "ೈ": "ai",
  "ೊ": "o",
  "ೋ": "o",
  "ೌ": "au",
  "ೢ": "lu",
  "ೣ": "lu",
};

const CONSONANTS = {
  ಕ: "k",
  ಖ: "kh",
  ಗ: "g",
  ಘ: "gh",
  ಙ: "ng",
  ಚ: "ch",
  ಛ: "chh",
  ಜ: "j",
  ಝ: "jh",
  ಞ: "ny",
  ಟ: "t",
  ಠ: "th",
  ಡ: "d",
  ಢ: "dh",
  ಣ: "n",
  ತ: "t",
  ಥ: "th",
  ದ: "d",
  ಧ: "dh",
  ನ: "n",
  ಪ: "p",
  ಫ: "ph",
  ಬ: "b",
  ಭ: "bh",
  ಮ: "m",
  ಯ: "y",
  ರ: "r",
  ಱ: "r",
  ಲ: "l",
  ಳ: "l",
  ವ: "v",
  ಶ: "sh",
  ಷ: "sh",
  ಸ: "s",
  ಹ: "h",
};

const VIRAMA = "್";
const ANUSVARA = "ಂ";
const VISARGA = "ಃ";
const ZERO_WIDTH = new Set(["\u200c", "\u200d"]);
const KANNADA_RANGE = /[\u0c80-\u0cff]/;

/**
 * Transliterate Kannada text to Latin letters.
 * Non-Kannada marks (for example Devanagari Vedic marks in the data)
 * are ignored, and whitespace is kept as a word separator.
 */
export const transliterateKannada = (text) => {
  if (!text) return "";
  const chars = Array.from(String(text).normalize("NFC"));
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (CONSONANTS[ch]) {
      out += CONSONANTS[ch];
      const next = chars[i + 1];
      if (next === VIRAMA) {
        i++;
        while (i + 1 < chars.length && ZERO_WIDTH.has(chars[i + 1])) i++;
      } else if (VOWEL_SIGNS[next]) {
        out += VOWEL_SIGNS[next];
        i++;
      } else if (!VOWEL_SIGNS[next] && !ZERO_WIDTH.has(next)) {
        out += "a";
      } else if (ZERO_WIDTH.has(next)) {
        i++;
      }
    } else if (VOWELS[ch]) {
      out += VOWELS[ch];
    } else if (VOWEL_SIGNS[ch]) {
      out += VOWEL_SIGNS[ch];
    } else if (ch === ANUSVARA) {
      out += "m";
    } else if (ch === VISARGA) {
      out += "h";
    } else if (/[A-Za-z]/.test(ch)) {
      out += ch.toLowerCase();
    } else if (/\s/.test(ch)) {
      out += " ";
    }
  }
  return out.replace(/\s+/g, " ").trim();
};

/**
 * Make a spelling-tolerant key for comparison.
 * Both the English query and the transliterated Kannada text go through this,
 * so common English spellings (th/t, sh/s, ch/c, ph/p) match the same way.
 */
export const normalizeText = (value) => {
  let text = String(value || "")
    .toLowerCase()
    .replace(/q/g, "k")
    .replace(/x/g, "ks")
    .replace(/w/g, "v")
    .replace(/z/g, "j")
    .replace(/f/g, "p")
    .replace(/kh/g, "k")
    .replace(/gh/g, "g")
    .replace(/chh/g, "c")
    .replace(/ch/g, "c")
    .replace(/jh/g, "j")
    .replace(/th/g, "t")
    .replace(/dh/g, "d")
    .replace(/ph/g, "p")
    .replace(/bh/g, "b")
    .replace(/sh/g, "s");
  text = text.replace(/[^a-z]/g, "");
  text = text.replace(/(.)\1+/g, "$1");
  return text;
};

const tokenKey = (token) =>
  normalizeText(
    KANNADA_RANGE.test(token) ? transliterateKannada(token) : token,
  );

const editDistance = (a, b) => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + cost,
      );
    }
    previous = current;
  }
  return previous[b.length];
};

const bestTokenScore = (token, words) => {
  if (!token) return 0;
  let best = 0;
  for (const word of words) {
    if (word === token) return 1;
    const minLen = Math.min(token.length, word.length);
    if (minLen >= 3) {
      if (word.startsWith(token) || token.startsWith(word)) {
        best = Math.max(best, minLen === token.length ? 0.85 : 0.8);
      } else if (word.includes(token)) {
        best = Math.max(best, 0.75);
      }
    }
    if (minLen >= 4) {
      const distance = editDistance(token, word);
      const maxDistance = minLen >= 9 ? 2 : 1;
      if (distance <= maxDistance) {
        best = Math.max(best, 0.7 - (distance - 1) * 0.15);
      }
      // Fuzzy match inside long compounds (for example "upanishat"
      // against "narayanopanishat").
      if (word.length > token.length && token.length >= 4) {
        for (let start = 0; start < word.length; start++) {
          let found = false;
          for (let extra = -1; extra <= 1; extra++) {
            const end = start + token.length + extra;
            if (end <= start || end > word.length) continue;
            const partDistance = editDistance(token, word.slice(start, end));
            if (partDistance <= (token.length >= 8 ? 2 : 1)) {
              best = Math.max(best, 0.6);
              found = true;
              break;
            }
          }
          if (found) break;
        }
      }
    }
  }
  return best;
};

/**
 * Build a search index from reader content blocks.
 * Uses the displayed lines for the selected language.
 */
export const buildSearchIndex = (content, language = "kn") => {
  if (!Array.isArray(content)) return [];
  return content.map((block, blockIndex) => {
    let lines;
    if (block?.type === "subheading") {
      lines = [block.title || ""];
    } else {
      const translated =
        language !== "kn" ? block?.transliterations?.[language]?.text : null;
      lines =
        Array.isArray(translated) && translated.length > 0
          ? translated
          : block?.text || block?.lines || [];
    }
    return {
      blockIndex,
      type: block?.type || "paragraph",
      lines: lines.map((raw, lineIndex) => {
        const roman = transliterateKannada(raw);
        return {
          lineIndex,
          words: roman.split(" ").map(normalizeText).filter(Boolean),
        };
      }),
    };
  });
};

/**
 * Search the index with an English (or Kannada) query.
 * All query words must match the line.
 * Returns matches in reading order with block and line positions.
 */
export const searchIndex = (index, query) => {
  if (!Array.isArray(index) || !query) return [];
  const tokens = String(query)
    .trim()
    .split(/\s+/)
    .map(tokenKey)
    .filter(Boolean);
  if (!tokens.length) return [];

  const matches = [];
  for (const block of index) {
    for (const line of block.lines) {
      if (!line.words.length) continue;
      let total = 0;
      let allMatched = true;
      for (const token of tokens) {
        const score = bestTokenScore(token, line.words);
        if (!score) {
          allMatched = false;
          break;
        }
        total += score;
      }
      if (allMatched) {
        matches.push({
          blockIndex: block.blockIndex,
          lineIndex: line.lineIndex,
          score: total / tokens.length,
        });
      }
    }
  }
  return matches;
};
