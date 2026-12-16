import { day, score, type Attempt } from './quiz.ts'

export function dailyStats(
  records: Attempt[],
  selected: string,
  today = day(),
) {
  const daysAgo = (Date.parse(today) - Date.parse(selected)) / 86400000
  const end = Date.parse(today) - Math.floor(daysAgo / 7) * 7 * 86400000
  return Array.from({ length: 7 }, (_, i) => {
    const date = day(end - (6 - i) * 86400000)
    const attempts = records.filter(
      (q) => day(Date.parse(q.created_at!)) === date,
    )
    const correct = attempts.reduce(
      (sum, q) => sum + q.items.filter((x) => x.correct).length,
      0,
    )
    const total = attempts.reduce((sum, q) => sum + q.items.length, 0)
    return {
      date,
      correct,
      total,
      count: attempts.length,
      accuracy: total ? (100 * correct) / total : null,
      average: attempts.length
        ? attempts.reduce((sum, q) => sum + score(q), 0) / attempts.length
        : null,
    }
  })
}

// Both local and cloud records are newest first. A new mistake reopens a mastered word.
export function mistakes(records: Attempt[], mastered: Record<string, string>) {
  const seen = new Set<string>()
  const result = []
  for (const q of records) {
    for (const item of q.items) {
      if (item.correct !== false) continue
      const key = q.book + '.' + item.index
      if (seen.has(key)) continue
      seen.add(key)
      if (mastered[key] !== q.id)
        result.push({
          key,
          id: q.id,
          book: q.book,
          date: day(Date.parse(q.created_at!)),
          index: item.index,
          answer: item.answer,
        })
    }
  }
  return result
}

// Only the small, square JPEG is kept in the current browser.
export async function avatarFrom(file: File) {
  const image = new Image()
  image.src = URL.createObjectURL(file)
  try {
    await image.decode()
    const size = Math.min(image.naturalWidth, image.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, 256, 256)
    ctx.drawImage(
      image,
      (image.naturalWidth - size) / 2,
      (image.naturalHeight - size) / 2,
      size,
      size,
      0,
      0,
      256,
      256,
    )
    return canvas.toDataURL('image/jpeg', 0.88)
  } finally {
    URL.revokeObjectURL(image.src)
  }
}
