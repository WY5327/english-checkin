import assert from 'node:assert/strict'
import test from 'node:test'
import { lessons } from '../src/textbook.ts'
import { makeQuiz, matches, count } from '../src/quiz.ts'

const sections = [
  [30, 9, 6, 'navigate', 'Fremont'],
  [36, 11, 0, 'parasite', 'have sth. under your belt'],
  [28, 8, 2, 'clarify', 'Samuel Dupont'],
  [35, 14, 1, 'parkway', 'Walt Whitman'],
  [25, 7, 4, 'cheek', 'Lille'],
  [42, 8, 1, 'hospitality', 'Confucius'],
  [34, 7, 2, 'technical', 'World Wide Web'],
  [46, 4, 4, 'digital', "Emperor Qinshihuang's Mausoleum Site Museum"],
  [34, 8, 3, 'tender', 'Cleveland State University'],
  [26, 8, 0, 'athlete', 'be well on the / your way to (doing) sth.'],
]

test('课本小节顺序、分类和词性', () => {
  assert.equal(lessons.length, sections.length)
  lessons.forEach(({ key, categories, words }, i) => {
    const [n, p, proper, first, last] = sections[i]
    assert.equal(key, 'ix' + (Math.floor(i / 2) + 1) + (i % 2 + 1))
    assert.equal(words[0][0], first)
    assert.equal(words.at(-1)[0], last)
    assert.deepEqual(categories, [
      ...Array(n).fill('生词'), ...Array(p).fill('短语与表达'), ...Array(proper).fill('专有名词'),
    ])
    assert.equal(new Set(words.map(([w]) => w)).size, n + p + proper)
    for (const word of words) {
      const [term, , senses, groups] = word
      assert(term && senses.length && Object.keys(groups).every(Boolean))
      assert.deepEqual([...new Set(Object.values(groups).flat())], [...senses.keys()])
      assert.equal(new Set(senses).size, senses.length)
      for (const sense of senses) assert(matches(word, sense), term + ' ' + sense)
    }
  })
})

test('课本检测题与选项均来自指定小节，释义不冲突', () => {
  for (const { words, key } of lessons) {
    for (const lo of [1, words.length - 9]) {
      const q = makeQuiz(words, key, lo, words.length)
      assert.equal(count(q), lo === 1 ? 20 : 10)
      assert.equal(q.items.length, 20)
      q.items.forEach(({ index, choices }, i) => {
        assert(index >= lo - 1 && index < words.length)
        assert.equal(new Set(choices).size, i < 10 ? 4 : 0)
        if (i < 10) assert(choices.includes(index))
        for (const other of choices) {
          if (other !== index)
            assert(!words[other][2].some((sense) => words[index][2].includes(sense)))
        }
      })
    }
  }
})
