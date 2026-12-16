import test from 'node:test'
import assert from 'node:assert/strict'
import { dailyStats, mistakes } from '../src/personal.ts'

function attempt(id, right, created_at = '2026-12-15T16:00:00Z', book = 'cet6') {
  return {
    id,
    book,
    created_at,
    items: Array.from({ length: 20 }, (_, index) => ({
      index,
      correct: index < right,
    })),
  }
}

test('daily accuracy and mean score use Beijing dates, distinguishing zero and missing days', () => {
  const records = [
    attempt('a', 20),
    attempt('b', 11),
    attempt('c', 0, '2026-12-15T15:59:59Z'),
  ]
  const week = dailyStats(records, '2026-12-16', '2026-12-16')
  assert.equal(week[6].average, 77.5)
  assert.equal(week[6].accuracy, 77.5)
  assert.equal(week[6].total, 40)
  assert.equal(week[5].accuracy, 0)
  assert.equal(week[4].average, null)
  assert.equal(week[4].accuracy, null)
  assert.equal(
    dailyStats(records, '2026-12-08', '2026-12-16')[6].date,
    '2026-12-09',
  )
})

test('later correct answers do not remove mistakes, only manual mastery does', () => {
  const wrong = attempt('a', 19)
  wrong.items[0] = { ...wrong.items[19] }
  const other = attempt('b', 19, undefined, 'cet4')
  const records = [attempt('c', 20), other, wrong]
  assert.deepEqual(
    mistakes(records, {}).map((x) => x.key),
    ['cet4.19', 'cet6.19'],
  )
  const mastered = { 'cet6.19': 'a' }
  assert.deepEqual(
    mistakes(records, mastered).map((x) => x.key),
    ['cet4.19'],
  )
  const again = mistakes([attempt('d', 19), ...records], mastered)
  assert.equal(again[0].id, 'd')
  assert.equal(again.length, 2)
})
