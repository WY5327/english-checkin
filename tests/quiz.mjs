import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import { makeQuiz, score, count, day, matches } from '../src/quiz.ts'
for (const k of ['gk', 'cet4', 'cet6']) {
  const w = JSON.parse(fs.readFileSync('public/' + k + '.json'))
  test(k + ' 每个词都有词性，分组覆盖全部义项', () => {
    for (const [word, , senses, groups] of w) {
      assert(Object.keys(groups).some(Boolean), word)
      const indexes = Object.values(groups).flat()
      assert.deepEqual(
        [...new Set(indexes)].sort((a, b) => a - b),
        Object.keys(senses).map(Number),
        word,
      )
    }
  })
  test(k + ' 题目数量、边界、去重及干扰项', () => {
    assert.equal(w.length, new Set(w.map((x) => x[0].toLowerCase())).size)
    for (const [lo, hi] of [
      [1, 10],
      [5, 18],
      [1, 20],
      [1, w.length],
      [w.length - 19, w.length],
    ]) {
      const q = makeQuiz(w, k, lo, hi)
      assert.equal(q.items.length, 20)
      assert.equal(count(q), Math.min(hi - lo + 1, 20))
      for (const start of [0, 10])
        assert.equal(
          new Set(q.items.slice(start, start + 10).map((x) => x.index)).size,
          10,
        )
      for (const [i, x] of q.items.entries()) {
        assert(x.index >= lo - 1 && x.index < hi)
        assert.equal(new Set(x.choices).size, i < 10 ? 4 : 0)
        if (i < 10) assert(x.choices.includes(x.index))
        for (const id of x.choices)
          if (id !== x.index)
            assert(!w[id][2].some((s) => w[x.index][2].includes(s)))
        x.correct = i < 17
      }
      assert.equal(score(q), 85)
    }
    for (const [lo, hi] of [
      [0, 10],
      [10, 18],
      [10, 1],
      [2, w.length + 1],
    ])
      assert.throws(() => makeQuiz(w, k, lo, hi))
  })
}
test('完整义项和北京时间', () => {
  const w = ['maintain', '', ['保持', '维持']]
  for (const a of [' 保 持。', 'vt.维持', '保留，保持']) assert(matches(w, a))
  for (const a of ['保', '维持的', '保留', '']) assert(!matches(w, a))
  assert.equal(day(Date.parse('2026-12-15T16:00:00Z')), '2026-12-16')
})
