/**
 * Word-level Roman (phonetic) Urdu → Urdu script conversion, for bulk
 * "convert this text" use: an admin types "assalam o alaikum" and gets
 * "اسلام العلیکم".
 *
 * Best effort by design. Roman Urdu is ambiguous (the same letters cover
 * several Urdu sounds), so this maps the common patterns — aspirated and
 * retroflex consonants, long-vowel matras — and leaves short vowels
 * unwritten the way Urdu orthography does. A small phrase list covers
 * words that map badly letter-by-letter. For live, character-by-character
 * typing use the phonetic engine in `./phonetic` instead.
 */

/** Whole-word overrides, applied before letter mapping (lowercase, no punctuation). Keys are typed in Roman; values are final Urdu. */
const WORDS: Record<string, string> = {
  hai: 'ہے',
  hain: 'ہیں',
  tha: 'تھا',
  thi: 'تھی',
  thay: 'تھے',
  nahi: 'نہیں',
  haii: 'ہی',
  shukriya: 'شکریہ',
  assalam: 'اسلام',
  alaikum: 'علیکم',
  allah: 'اللہ',
  pak: 'پاک',
  school: 'سکول',
  schools: 'سکولز',
  teacher: 'استاد',
  teachers: 'استاد',
  student: 'طلبہ',
  students: 'طلبہ',
  bachi: 'بچی',
  bacha: 'بچہ',
  bachay: 'بچے',
  bache: 'بچے',
  madam: 'میڈم',
  master: 'ماسٹر',
  meri: 'میری',
  mera: 'میرا',
  hamara: 'ہمارا',
  humara: 'ہمارا',
  humein: 'ہمیں',
  hum: 'ہم',
  aap: 'آپ',
  apna: 'اپنا',
  namaz: 'نماز',
  din: 'دن',
  raat: 'رات',
  subah: 'صبح',
  sham: 'شام',
  ghar: 'گھر',
  paani: 'پانی',
  pyar: 'پیار',
  pyaar: 'پیار',
  class: 'کلاس',
  karo: 'کرو',
  karna: 'کرنا',
  accha: 'اچھا',
  acha: 'اچھا',
}

/** Consonants and consonant clusters, longest match first. Retroflex and aspirated pairs use the conventions Pakistani romanisation usually means ("t"→ت unless typed "T"/"tt"→ٹ, "dh"→دھ etc.). */
const CONS: [string, string][] = [
  ['nn', 'ں'], // noon ghunna
  ['ny', 'ں'],
  ['bh', 'بھ'],
  ['ph', 'پھ'],
  ['th', 'تھ'],
  ['dh', 'دھ'],
  ['ch', 'چ'],
  ['kh', 'خ'],
  ['gh', 'غ'],
  ['sh', 'ش'],
  ['zh', 'ز'],
  ['jh', 'جھ'],
  ['ai', 'ائے'],
  ['au', 'او'],
  ['ee', 'ی'],
  ['oo', 'و'],
  ['b', 'ب'],
  ['p', 'پ'],
  ['t', 'ت'],
  ['s', 'س'],
  ['c', 'ک'],
  ['j', 'ج'],
  ['z', 'ز'],
  ['r', 'ر'],
  ['l', 'ل'],
  ['m', 'م'],
  ['n', 'ن'],
  ['f', 'ف'],
  ['q', 'ق'],
  ['k', 'ک'],
  ['g', 'گ'],
  ['d', 'د'],
  ['h', 'ہ'],
  ['w', 'و'],
  ['v', 'و'],
  ['y', 'ی'],
  ["'", 'ء'],
  ['"', 'ء'],
]

/** Single vowels that are written as letters (long vowels and final -a). Short vowels (i, u, e between consonants) stay unwritten, as in Urdu. */
function vowelAt(word: string, i: number): string {
  const ch = word[i]
  const last = i === word.length - 1
  switch (ch) {
    case 'a':
      return last ? 'ا' : ''
    case 'e':
      return last ? 'ے' : ''
    case 'o':
      return last ? 'و' : ''
    default:
      return ''
  }
}

/** Transliterate one Roman-Urdu word. */
function word(input: string): string {
  const w = input.toLowerCase()
  if (WORDS[w] !== undefined && WORDS[w] !== '') return WORDS[w]
  // "hai?" — a known word with trailing punctuation keeps the punctuation.
  const bare = w.replace(/[^a-z]+$/, '')
  const tail = w.slice(bare.length)
  if (bare !== w && WORDS[bare] !== undefined && WORDS[bare] !== '') {
    return WORDS[bare] + tail
  }
  let out = ''
  let i = 0
  let consonantSeen = false
  while (i < w.length) {
    const rest = w.slice(i)
    // Long "aa": alif at the start of a word (آ), else a plain alif (کام).
    if (rest.startsWith('aa')) {
      out += i === 0 ? 'آ' : 'ا'
      consonantSeen = true
      i += 2
      continue
    }
    const hit = CONS.find(([k]) => rest.startsWith(k))
    if (hit) {
      out += hit[1]
      consonantSeen = true
      i += hit[0].length
      continue
    }
    const v = vowelAt(w, i)
    // Word-initial bare "a" is written as alif; elsewhere short vowels drop.
    if (v) out += v
    else if (!consonantSeen && (w[i] === 'a' || w[i] === 'i' || w[i] === 'u')) {
      out += w[i] === 'i' ? 'اِ' : w[i] === 'u' ? 'اُ' : 'ا'
    } else if (!/[a-z]/.test(w[i])) {
      out += w[i] // punctuation and digits survive
    }
    i += 1
  }
  return out
}

/** Roman Urdu → Urdu script, word by word, punctuation and spaces kept. */
export function toUrdu(roman: string): string {
  return roman
    .split(/(\s+)/)
    .map((part) => (/^\s+$/.test(part) || !/[A-Za-z]/.test(part) ? part : word(part)))
    .join('')
}