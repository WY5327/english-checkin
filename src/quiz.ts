export type Word = [string, string, string[], Record<string, number[]>]
export type Question = {
  index: number
  choices: number[]
  pending?: boolean
  answer?: string
  correct?: boolean
}
export type Attempt = {
  id: string
  book: string
  lo: number
  hi: number
  items: Question[]
  created_at?: string
  note: string
}
export const score = (q: Attempt) => q.items.filter((x) => x.correct).length * 5
export const count = (q: Attempt) => new Set(q.items.map((x) => x.index)).size
export const day = (t = Date.now()) =>
  new Date(t + 28800000).toISOString().slice(0, 10)

function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const normalize = (s: string) =>
  s
    .normalize('NFKC')
    .trim()
    .replace(/^(?:n|v|vt|vi|adj|adv|prep|pron|conj|int)\.\s*/i, '')
    .replace(/[\s.。!！?？]/g, '')
export function matches(word: Word, answer: string) {
  const valid = word[2].map(normalize)
  return answer
    .split(/[,，;；、]/)
    .some((s) => !!normalize(s) && valid.includes(normalize(s)))
}
// Levenshtein distance, with common initial and final letters used as tie breakers.
function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const old = row[j]
      row[j] = Math.min(
        old + 1,
        row[j - 1] + 1,
        prev + Number(a[i - 1] !== b[j - 1]),
      )
      prev = old
    }
  }
  return (
    row[b.length] -
    0.25 * Number(a[0] === b[0]) -
    0.2 * Number(a.at(-1) === b.at(-1))
  )
}
export function makeQuiz(
  words: Word[],
  book: string,
  lo: number,
  hi: number,
): Attempt {
  if (
    !Number.isInteger(lo) ||
    !Number.isInteger(hi) ||
    lo < 1 ||
    hi > words.length ||
    hi - lo < 9
  )
    throw Error('请在词库范围内至少选 10 个词')
  const pool = shuffle(
    Array.from({ length: hi - lo + 1 }, (_, i) => lo - 1 + i),
  )
  const ids = pool.slice(0, 20)
  if (ids.length < 20)
    ids.push(...shuffle(pool.slice(0, 10)).slice(0, 20 - ids.length))
  const used = new Set(ids)
  const items = ids.map((index, k) => {
    if (k >= 10) return { index, choices: [] }
    const [word, , senses] = words[index]
    const candidates = words
      .map(([w, , other], i) => {
        if (used.has(i) || other.some((x) => senses.includes(x)))
          return { i, d: Infinity }
        return {
          i,
          d:
            distance(word.toLowerCase(), w.toLowerCase()) +
            Math.random() * 0.15,
        }
      })
      .sort((a, b) => a.d - b.d)
    return {
      index,
      choices: shuffle([index, ...candidates.slice(0, 3).map((c) => c.i)]),
    }
  })
  return { id: crypto.randomUUID(), book, lo, hi, items, note: '' }
}
