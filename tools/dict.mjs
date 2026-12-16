// source CSV git blob 0e527e22e0e0d22f012b0ed251a8dddd5891773b
import fs from 'node:fs'
import { parse } from 'csv-parse'
const books = { gk: [], cet4: [], cet6: [] }
// Entries with no grammatical prefix in this ECDICT snapshot.
const extraTags = {
  AM: 'v.',
  are: 'v.',
  antisocial: 'adj.',
  attent: 'adj.',
  cance: 'n.',
  crippling: 'adj.',
  download: 'v.',
  founding: 'n.',
  funding: 'n.',
  grants: 'n.',
  internet: 'n.',
  mm: 'abbr.',
  organiser: 'n.',
  rainforest: 'n.',
  reflexion: 'n.',
  skipping: 'n.',
  TV: 'n.',
  vcd: 'abbr.',
}
const rows = fs
  .createReadStream('work/ecdict.csv')
  .pipe(parse({ columns: true }))
for await (const { word, phonetic, translation, tag } of rows) {
  if (!tag || !/^[A-Za-z][a-zA-Z'-]+$/.test(word)) continue
  const lines = translation.split('\\n').filter((s) => !s.startsWith('['))
  const senses = []
  const groups = {}
  for (const l of lines.length ? lines : translation.split('\\n')) {
    const prefix = l.match(/^(?:[a-z]+\.)+/i)?.[0]
    const part =
      prefix === 'a.'
        ? 'adj.'
        : prefix || extraTags[word] || (/过去式|过去分词/.test(l) ? 'v.' : '')
    const meanings = l
      .replace(/\[[^\]]+\]|（[^）]*）|\([^)]*\)/g, '')
      .replace(/^[a-z. &]+\. */i, '')
      .split(/[,，、；;。]/)
      .map((s) => s.trim())
      .filter((s) => /[\u4e00-\u9fa5]/.test(s) && s.length <= 18)
    for (const sense of meanings) {
      if (!senses.includes(sense)) senses.push(sense)
      const indices = (groups[part] ??= [])
      const index = senses.indexOf(sense)
      if (!indices.includes(index)) indices.push(index)
    }
  }
  if (!senses.length) continue
  for (const k in books)
    if (tag.split(' ').includes(k))
      books[k].push([
        word,
        phonetic.replaceAll('ә', 'ə').replaceAll("'", 'ˈ'),
        senses,
        groups,
      ])
}
for (const [k, words] of Object.entries(books)) {
  const clean = [...new Map(words.map((w) => [w[0].toLowerCase(), w])).values()]
  // Begin each book on an example with a clear translation. Freeze this order in Git.
  const first = clean.findIndex(
    (w) => w[0] === { gk: 'breathe', cet4: 'maintain', cet6: 'embrace' }[k],
  )
  if (first > 0) clean.unshift(...clean.splice(first, 1))
  console.log(k, clean.length, clean[0])
  if (clean.length < 2000) throw Error('Incomplete dictionary')
  fs.writeFileSync('public/' + k + '.json', JSON.stringify(clean))
}
