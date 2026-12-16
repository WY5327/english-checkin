import './style.css'
import './cherry.css'
import './personal.css'
import './assistant.css'
import './textbook.css'
import { lessons } from './textbook'
import { askAI, assistantAvatar, assistantChat, assistantName, clearAI, updateAIDraft } from './assistant'
import { createAssistantDrag } from './assistant-drag'
import { avatarFrom, dailyStats, mistakes } from './personal'
import {
  createIcons,
  MessageCircle,
  Plus,
  Camera,
  Pencil,
  BookMarked,
  ScanLine,
  CalendarDays,
  Palette,
  UserRound,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Heart,
  Search,
  ArrowLeft,
  LogOut,
  RefreshCw,
  Play,
  SkipForward,
  SkipBack,
  BookOpen,
} from 'lucide'
import {
  makeQuiz,
  score,
  count,
  matches,
  day,
  type Word,
  type Attempt,
} from './quiz'
import { db, readCloud, check, submit } from './cloud'

const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
const app = $('#app')
const icons = {
  MessageCircle,
  Plus,
  Camera,
  Pencil,
  BookMarked,
  ScanLine,
  CalendarDays,
  Palette,
  UserRound,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Heart,
  Search,
  ArrowLeft,
  LogOut,
  RefreshCw,
  Play,
  SkipForward,
  SkipBack,
  BookOpen,
}
const icon = (name: string) => `<i data-lucide="${name}"></i>`
const draw = () => createIcons({ icons })
const esc = (v: unknown) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const btn = (action: string, text: string, cls = '', title = '') =>
  `<button type="button" data-go="${action}" class="${cls}" ${title ? 'aria-label="' + title + '" title="' + title + '"' : ''}>${text}</button>`
const ib = (action: string, name: string, title: string, cls = '') =>
  btn(action, icon(name), 'circle ' + cls, title)
const pad = (n: number) => String(n).padStart(2, '0')
let notice = 0
function say(message: string) {
  const el = $('#toast')
  el.textContent = message
  el.className = 'on'
  clearTimeout(notice)
  notice = window.setTimeout(() => (el.className = ''), 3400)
}
const labels: Record<string, string> = {
  cet4: '大学英语四级',
  cet6: '大学英语六级',
}
const titles: Record<string, string> = {
  cet4: 'CET-4',
  cet6: 'CET-6',
}
const examBooks = Object.keys(labels)
const data: Record<string, Word[]> = {}
const lessonByKey = new Map(lessons.map((l) => [l.key, l]))
for (const lesson of lessons) {
  data[lesson.key] = lesson.words
  labels[lesson.key] = titles[lesson.key] = lesson.label
}
const books = [...lessonByKey.keys(), ...examBooks]
const units = [...new Set(lessons.map((l) => l.unit))]
const textbookSize = lessons.reduce((sum, l) => sum + l.words.length, 0)
const textbookDone = () => lessons.reduce((sum, l) => sum + completedWords(l.key).size, 0)
const currentLesson = () => lessonByKey.get(book)
const lastLesson = () => lessonByKey.get(localStorage.getItem(key() + '-lesson') || '') ?? lessons[0]
const slides = () => [(currentLesson() ?? lastLesson()).key, ...examBooks]
const nav = [
  ['home', 'book-open', '背词'],
  ['test', 'scan-line', '检测'],
  ['assistant', 'message-circle', 'AI'],
  ['me', 'user-round', '我的'],
]
let page = 'home',
  book = lessons[0].key,
  pos: Record<string, number> = {},
  selected = day(),
  week = 0
let cloud: Awaited<ReturnType<typeof readCloud>> = {
  kind: '',
  records: [],
  replies: [],
  positions: [],
  likes: [],
}
const learner = () => cloud.kind === 'learner'
const reader = () => cloud.kind === 'reader'
const key = () => 'wordmark-v1-' + (cloud.kind || 'guest')
let profile = { name: '', photo: '' }
type SavedWord = {
  key: string
  book: string
  index: number
  term: string
  meaning: string
  date: string
}
type Notebook = { manual: SavedWord[]; mastered: Record<string, string> }
let notebook: Notebook
let journalDate = day()
let metric: 'accuracy' | 'average' = 'accuracy'
let reviewBook = ''
const words = () => data[book],
  at = () => pos[book] || 0
let quiz: Attempt | null = null,
  detail: Attempt | null = null,
  busy = false
const localLog = 'wordmark-checkins-v1'
type Progress = { book: string; position: number; studied_on: string }
const pendingKey = () => key() + '-pending-days'
function pendingDays(): Progress[] {
  return JSON.parse(localStorage.getItem(pendingKey()) || '[]')
}
function positionsOn(date: string): Record<string, number> {
  if (!cloud.kind)
    return JSON.parse(localStorage.getItem(key() + '-' + date) || '{}')
  const positions: Record<string, number> = {}
  for (const row of cloud.positions)
    if (row.studied_on === date) positions[row.book] = row.position
  return positions
}
function mergePositions(rows: Progress[]) {
  for (const row of rows) {
    const previous = cloud.positions.find(
      (p) => p.book === row.book && p.studied_on === row.studied_on,
    )
    if (previous) previous.position = row.position
    else cloud.positions.push(row)
  }
  cloud.positions.sort((a, b) => a.studied_on.localeCompare(b.studied_on))
  for (const row of cloud.positions) pos[row.book] = row.position
}
function loadState() {
  profile = JSON.parse(
    localStorage.getItem(key() + '-profile') || '{"name":"","photo":""}',
  )
  const saved = localStorage.getItem(key() + '-notebook')
  notebook = saved
    ? JSON.parse(saved)
    : {
        manual: [],
        mastered: JSON.parse(localStorage.getItem(key() + '-mastered') || '{}'),
      }
  if (!cloud.kind)
    cloud.records = (JSON.parse(localStorage.getItem(localLog) || '[]') as Attempt[])
      .filter((q) => books.includes(q.book))
  const local = JSON.parse(localStorage.getItem(key()) || '{}')
  pos = local.pos || {}
  if (cloud.kind) mergePositions(learner() ? pendingDays() : [])
  book = books.includes(local.book) ? local.book : lastLesson().key
  quiz = JSON.parse(sessionStorage.getItem(key() + '-draft') || 'null')
  if (quiz && !books.includes(quiz.book)) quiz = null
  notebook.manual = notebook.manual.filter((x) => books.includes(x.book))
}
function saveQuiz() {
  if (quiz) sessionStorage.setItem(key() + '-draft', JSON.stringify(quiz))
  else sessionStorage.removeItem(key() + '-draft')
}
let syncTimer = 0
function savePosition() {
  localStorage.setItem(key(), JSON.stringify({ book, pos }))
  const today = day()
  if (!cloud.kind) {
    localStorage.setItem(
      key() + '-' + today,
      JSON.stringify({ ...positionsOn(today), [book]: at() }),
    )
    return
  }
  if (!learner()) return
  const row = { book, position: at(), studied_on: today }
  mergePositions([row])
  const pending = pendingDays().filter(
    (p) => p.book !== book || p.studied_on !== today,
  )
  localStorage.setItem(pendingKey(), JSON.stringify([...pending, row]))
  clearTimeout(syncTimer)
  syncTimer = window.setTimeout(syncPosition, 500)
}
async function syncPosition() {
  const pending = pendingKey()
  const row = localStorage.getItem(pending)
  if (!learner() || !row) return
  try {
    await check(await db!.from('progress').upsert(JSON.parse(row)))
    if (row === localStorage.getItem(pending)) localStorage.removeItem(pending)
  } catch {
    say('位置已保存在本机，联网后重试')
  }
}
const dateOf = (q: Attempt) => day(Date.parse(q.created_at!))

const dates = () => new Set(cloud.records.map(dateOf))
const offset = (n: number) => day(Date.now() + n * 86400000)
function streak() {
  const set = dates()
  let n = 0,
    start = set.has(day()) ? 0 : 1
  while (set.has(offset(-n - start))) n++
  return n
}
function weekStrip() {
  const set = dates(),
    mon = (new Date(day()).getUTCDay() + 6) % 7
  return `<div class="week">${Array.from('一二三四五六日', (d, i) => {
    const date = offset(i - mon + week * 7)
    return btn(
      'date:' + date,
      `<small>${d}</small><strong>${date.slice(-2)}</strong><i class="${set.has(date) ? 'dot' : Object.keys(positionsOn(date)).length ? 'studied' : ''}"></i>`,
      date === selected ? 'picked' : '',
      date,
    )
  }).join('')}</div>`
}
function calendar() {
  return `<div class="row"><h3>${selected.slice(0, 4)} 年 ${+selected.slice(5, 7)} 月 ${+selected.slice(-2)} 日</h3><div>${ib('prevWeek', 'chevron-left', '上周')}${ib('nextWeek', 'chevron-right', '下周')}</div></div>${weekStrip()}`
}
function timeLine(list: Attempt[], includeDate = false) {
  return list
    .map((q) => {
      const time = new Date(Date.parse(q.created_at!) + 28800000)
        .toISOString()
        .slice(11, 16)
      return btn(
        'detail:' + q.id,
        `<span><b>${titles[q.book]} · ${score(q)} 分</b><small>${includeDate ? dateOf(q) + '　' : ''}${time}　${count(q)} 词</small></span>${icon('chevron-right')}`,
        'entry',
      )
    })
    .join('')
}
function wave() {
  return `<svg viewBox="0 0 600 280" preserveAspectRatio="none" class="wave" aria-hidden="true">${Array.from({ length: 48 }, (_, i) => `<path d="M-50 ${185 + i * 2} C 165 ${310 - i * 5} 242 ${220 + i * 5} 365 ${145 + i * 1.9} S 465 ${-65 + i * 6} 690 ${155 + i * 2}" />`).join('')}</svg>`
}
function cover(k: string) {
  const n = examBooks.indexOf(k) + 1
  return `<svg class="cover c${n}" viewBox="0 0 80 80" aria-hidden="true">${Array.from({ length: 23 }, (_, i) => (n === 0 ? `<ellipse cx="40" cy="40" rx="30" ry="13" transform="rotate(${i * 8} 40 40)"/>` : n === 1 ? `<path d="M-8 ${21 + i * 2} Q 17 ${-20 + i * 4} 40 ${34 + i} T 88 ${31 + i * 2}"/>` : `<circle cx="${25 + i * 0.8}" cy="${25 + i * 0.8}" r="${5 + i * 1.4}"/>`)).join('')}</svg>`
}
function bookList() {
  return slides().map((k) => {
    const lesson = lessonByKey.has(k)
    const done = lesson ? textbookDone() : completedWords(k).size
    const total = lesson ? textbookSize : data[k].length
    return btn(
      lesson ? 'textbook' : 'openBook:' + k,
      `${cover(k)}<span><b>${lesson ? '课本词汇' : labels[k]}</b><small>已背 ${done} / ${total} 词</small></span><span class="last">${lesson ? units.length + ' 个单元' : pos[k] === undefined ? '' : '第 ' + (pos[k] + 1) + ' 词'}</span>${icon('chevron-right')}`,
      lesson ? 'bookrow textbook-link' : 'bookrow',
    )
  }).join('')
}
function textbook() {
  return `${heading('课本词汇')}${units.map((unit) => {
    const pair = lessons.filter((l) => l.unit === unit)
    const total = pair.reduce((sum, l) => sum + l.words.length, 0)
    const done = pair.reduce((sum, l) => sum + completedWords(l.key).size, 0)
    return `<section class="unit">
      <div class="row"><h3>Unit ${unit}</h3><small>已背 ${done} / ${total} 词</small></div>
      <div class="lessons">${pair.map(({ key: k, part, words }) => {
        const count = completedWords(k).size
        return btn('openBook:' + k, `<span class="row"><b>iExplore ${part}</b>${icon('chevron-right')}</span>
          <span class="preview">${esc(words[pos[k] ?? 0][0])}</span>
          <small>${pos[k] === undefined ? '共 ' + words.length + ' 词' : '上次到第 ' + (pos[k] + 1) + ' 词'}</small>
          <progress value="${count}" max="${words.length}" aria-label="已背 ${count} 词"></progress>`, 'lesson-link')
      }).join('')}</div></section>`
  }).join('')}`
}
const backButton = () => ib('back', 'arrow-left', '返回上一级', 'back-button')
const heading = (title: string) =>
  `<div class="page-heading">${backButton()}<h1>${title}</h1></div>`
function home() {
  const [w, p, , groups] = words()[at()]
  const date = new Date(day()).toLocaleDateString('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
    timeZone: 'UTC',
  })
  return `<header class="row"><div class="home-title">${trail.length ? backButton() : ''}<div><small>${date}</small><h1>Today</h1></div></div>
    <div class="home-actions">
      <button type="button" class="circle" data-go="palette" aria-label="切换页面主题" aria-haspopup="dialog" aria-controls="palette">${icon('palette')}</button>
      ${btn('me', avatar(), 'circle', '查看个人资料')}
    </div>
  </header>
  ${palette()}
  <div class="desk">
    <div class="stack"><div class="feature" id="swipe">${wave()}
    <div class="row"><b>${icon('book-open')} ${labels[book]}</b><span>第 ${at() + 1} 词</span></div>
    <h2 class="${w.length > 16 ? 'long-term' : ''}">${esc(w)}</h2><div class="ipa">${p ? '/' + esc(p) + '/' : ''} ${parts(groups)}</div>
    <div class="row">${btn('study:' + book, (pos[book] === undefined ? '开始背词' : '继续背词') + icon('arrow-right'), 'pill white')}<div class="dots">${slides().map((k) => btn('switch:' + k, '', k === book ? 'active' : '', labels[k])).join('')}</div></div>
    </div></div>
    <section class="shelf"><h3>我的词库</h3>${bookList()}</section>
  </div>`
}
function tabs() {
  const lesson = currentLesson()
  const options = examBooks.map((k) => btn('switch:' + k, labels[k].replace('大学英语', ''), k === book ? 'picked' : ''))
  if (page === 'test') options.unshift(btn('switch:' + (lesson ?? lastLesson()).key, '课本', lesson ? 'picked' : ''))
  return `<div class="tabs book-tabs">${options.join('')}</div>` + (lesson ?
    `<select id="lesson" aria-label="选择课本小节">${lessons.map((l) => `<option value="${l.key}" ${l.key === book ? 'selected' : ''}>${l.label} · ${l.words.length} 词</option>`).join('')}</select>` : '')
}
const themes = [
  ['经典白', '#ffffff', '#1e1f21'],
  ['薄荷绿', '#e3f5ee', '#165e50'],
  ['晴空蓝', '#e5f1ff', '#204f87'],
  ['丁香紫', '#f0ebff', '#584187'],
  ['樱花粉', '#ffebf2', '#923f62'],
  ['蜜桃橙', '#ffede1', '#924726'],
  ['奶油黄', '#fff5cf', '#74500f'],
  ['鼠尾草', '#edf3df', '#435f2f'],
] as const
const themeKey = 'wordmark-theme'
const defaultTheme = 4 // 樱花粉
let activeTheme = defaultTheme
function applyTheme(index: number) {
  activeTheme = themes[index] ? index : defaultTheme
  const [, canvas, ink] = themes[activeTheme]
  const root = document.documentElement
  root.style.setProperty('--canvas', canvas)
  root.style.setProperty('--ink', ink)
  root.classList.toggle('tinted', canvas !== '#ffffff')
  root.classList.toggle('cherry', activeTheme === 4)
  $('meta[name="theme-color"]').setAttribute('content', canvas)
  document.querySelectorAll('[data-go^="theme:"]').forEach((el) => {
    el.setAttribute(
      'aria-pressed',
      String(el.getAttribute('data-go') === 'theme:' + activeTheme),
    )
  })
}
function palette() {
  return `<dialog id="palette" aria-labelledby="palette-title">
    <div class="row"><h3 id="palette-title">页面主题</h3>${ib('closePalette', 'x', '关闭')}</div>
    <div class="swatches">${themes
      .map(
        ([name, bg, ink], i) =>
          `<button type="button" data-go="theme:${i}" style="--sample:${bg};--tone:${ink}" aria-pressed="${i === activeTheme}">
        <span>${icon('check')}</span>${name}
      </button>`,
      )
      .join('')}</div>
  </dialog>`
}
const completionKey = (k: string) => key() + '-done-' + k
function completedWords(k = book): Set<number> {
  return new Set(JSON.parse(localStorage.getItem(completionKey(k)) || '[]'))
}
function changeCompletion(input: HTMLInputElement) {
  const completed = completedWords()
  const index = Number(input.value)
  if (input.checked) completed.add(index)
  else completed.delete(index)
  try {
    localStorage.setItem(completionKey(book), JSON.stringify([...completed]))
    $('#completed').textContent = String(completed.size)
  } catch {
    input.checked = !input.checked
    say('无法保存完成状态，请检查浏览器存储空间')
  }
}
function library() {
  const lesson = currentLesson()
  return `${heading(lesson ? '课本词汇' : '单词库')}
    ${lesson ? '' : tabs()}
    <div class="row album">${cover(book)}<div>
      ${lesson ? `<b>Unit ${lesson.unit}</b><h2>iExplore ${lesson.part}</h2>` : `<h2>${titles[book]}</h2>`}
      <small aria-live="polite">已背 <b id="completed">${completedWords().size}</b> / ${words().length} 词</small>
      ${btn('study:' + book, icon('play') + ' 从第 ' + (at() + 1) + ' 词开始', 'pill')}
    </div></div>
    <label class="search">${icon('search')}<input id="search" placeholder="搜索单词、中文或序号" autocomplete="off"></label><div id="list"></div>`
}
let limit = 50
function results() {
  const lesson = currentLesson()
  const text = ($<HTMLInputElement>('#search').value || '').toLowerCase().trim()
  const completed = completedWords()
  const hits = words()
    .map((w, i) => ({ w, i }))
    .filter(
      ({ w, i }) =>
        !text ||
        String(i + 1) === text ||
        w[0].toLowerCase().includes(text) ||
        w[2].some((x) => x.includes(text)),
    )
  $('#list').innerHTML =
    hits
      .slice(0, lesson ? hits.length : limit)
      .map(
        ({ w, i }, row) => {
          const category = lesson?.categories[i]
          const header = category && (!row || category !== lesson.categories[hits[row - 1].i])
            ? `<h3 class="category">${category}<small>${hits.filter((x) => lesson.categories[x.i] === category).length} 词</small></h3>`
            : ''
          return `${header}<div class="word-row">${btn(
            'word:' + i,
            `<small>${i + 1}</small><span class="term"><b>${esc(w[0])}</b>${parts(w[3])}</span><span class="gloss">${esc(w[2].slice(0, 2).join('，'))}</span>`,
            'line',
          )}<label class="completion"><input type="checkbox" value="${i}" aria-label="${esc(w[0])} 已完成" ${completed.has(i) ? 'checked' : ''}></label></div>`
        },
      )
      .join('') +
      (!lesson && hits.length > limit ? btn('more', '显示更多', 'pill') : '') ||
    '<p>没有匹配的单词</p>'
}
function parts(groups: Word[3]) {
  return (
    '<span class="parts">' +
    Object.keys(groups).filter(Boolean).map(esc).join(' · ') +
    '</span>'
  )
}
function study() {
  const [word, ipa, meanings, groups] = words()[at()]
  const definitions = Object.entries(groups)
    .map(
      ([part, indices]) =>
        `<span class="sense"><b>${esc(part || '其他')}</b><span>${esc(indices.map((i) => meanings[i]).join('，'))}</span></span>`,
    )
    .join('')
  const lesson = currentLesson()
  return `<div class="row">${backButton()}<b>${labels[book]}${lesson ? `<small>${lesson.categories[at()]}</small>` : ''}</b><small>第 ${at() + 1} 词</small></div>
 <div class="flip ${word.length > 16 ? 'long-term' : ''}" id="swipe">${btn('flip', `<span class="face front">${wave()}<strong>${esc(word)}</strong>${ipa ? '<span>/' + esc(ipa) + '/</span>' : ''}${parts(groups)}<small>轻触查看释义</small></span><span class="face back"><strong>${esc(word)}</strong><span class="definitions">${definitions}</span></span>`, 'card')}</div>
 <input type="range" aria-label="跳转到单词" id="range" min="1" max="${words().length}" value="${at() + 1}">
 <div class="controls">${ib('prev', 'skip-back', '上一个')}<small>${reader() ? '' : '已记录今日进度'}</small>${ib('next', 'skip-forward', '下一个')}</div>
`
}
let paused = false
let answerDraft = ''
function testPage() {
  if (quiz && paused) {
    const done = quiz.items.filter((item) => item.answer !== undefined).length
    return `${heading('背诵检测')}<h3>${labels[quiz.book]} · 第 ${quiz.lo} – ${quiz.hi} 词</h3>
      <p>已答 ${done} / 20 题</p>
      ${btn('continueQuiz', done === 20 && !quiz.items[19].pending ? '查看成绩' : '继续检测', 'pill wide')}
      ${btn('discard', '结束本次检测', 'sub wide')}`
  }
  if (!quiz) {
    const range = currentLesson() ? [1, words().length] : [0, 49].map((offset) =>
      Math.min(words().length - 49, Math.max(1, at() - 48)) + offset,
    )
    return `${heading('背诵检测')}${tabs()}<p class="format">形近词选择 10 题 · 中文释义 10 题</p>
 <form id="start"><h3>检测范围</h3><small>共 ${words().length} 词，至少选择 10 词</small><div class="fields">${['lo', 'hi'].map((n, i) => `<label>${i ? '结束序号' : '起始序号'}<input type="number" required min="1" max="${words().length}" name="${n}" value="${range[i]}"></label>`).join('')}</div>
 <button class="pill wide">开始检测 ${icon('arrow-right')}</button><p>${learner() ? '交卷后自动打卡，陪伴者可查看成绩、错题和心得。' : db ? '当前为试做模式，成绩仅本次可见，不计入打卡。' : '检测结束可选择本机打卡，记录仅保存在当前浏览器。'}</p></form>`
  }
  const q = quiz,
    idx = q.items.findIndex((a) => a.pending || a.answer === undefined),
    i = idx < 0 ? 19 : idx
  const current = q.items[i],
    bank = data[q.book],
    w = bank[current.index],
    mc = i < 10
  if (idx < 0) return finish(q)
  const done = current.answer !== undefined
  return `<div class="row">${backButton()}<b>${titles[q.book]}　${mc ? '形近词选择' : '填写中文释义'}</b>${ib('discard', 'x', '结束检测')}</div><p>${pad(i + 1)} / 20</p><div class="ticks">${q.items.map((x, j) => `<i class="${j <= i ? 'ink' : ''}"></i>`).join('')}</div>
 <h2 class="question">${esc(mc ? w[2].slice(0, 2).join('，') : w[0])}</h2>
 ${
   mc
     ? current.choices
         .map((id, k) => {
           const [word, , meanings] = bank[id]
           const label = `<small>${'ABCD'[k]}</small>`
           if (!done) return btn('choose:' + id, label + esc(word), 'option')
           const correct = id === current.index
           const state = correct
             ? 'picked'
             : current.answer === word
               ? 'wrong'
               : ''
           return `<div class="option revealed ${state}">${label}
             <span><b>${esc(word)}</b><span class="meaning">${esc(meanings.join('，'))}</span></span>
             ${correct ? icon('check') : ''}</div>`
         })
         .join('')
     : `<form id="answer"><input name="answer" aria-label="中文释义" autocomplete="off" required maxlength="100" placeholder="写出一个中文义项" ${done ? 'disabled' : ''} value="${esc(current.answer ?? answerDraft)}">${done ? '' : '<button class="pill wide">确认答案</button>'}</form>`
 }
 ${done ? `<div class="feedback ${current.correct ? '' : 'shake'}"><b>${icon(current.correct ? 'check' : 'x')} ${current.correct ? '回答正确' : '回答错误'}</b>${mc ? '' : `<p>${esc(w[0])}　${esc(w[2].join('，'))}</p>`}${btn('advance', i === 19 ? '查看成绩' : '下一题', 'pill wide')}</div>` : ''}`
}
function finish(q: Attempt) {
  return `${heading('检测完成')}${report(q)}${learner() || !db ? `<textarea id="note" placeholder="今天的心得（选填）" maxlength="500">${esc(q.note)}</textarea>${!db ? '<p>仅保存在这台设备的当前浏览器，其他使用此浏览器的人也可看到。清除网站数据会丢失记录。</p>' : ''}${btn('submit', db ? '交卷并打卡' : '保存本机打卡', 'pill wide')}${!db ? btn('trial', '结束试做，不保存', 'sub wide') : ''}` : btn('submit', '结束试做', 'pill wide')}`
}
function report(q: Attempt) {
  const n = score(q),
    first = q.items.slice(0, 10).filter((x) => x.correct).length
  return `<div class="dial" style="--n:${n}"><strong data-score="${n}">${n}</strong><small>总分 100</small></div>
 <div class="center"><b>${titles[q.book]}　${q.lo} – ${q.hi}　·　${count(q)} 词</b><p>形近词 ${first} / 10　　中文释义 ${n / 5 - first} / 10</p></div>
 ${
   n < 100
     ? `<details><summary>回顾错题（${20 - n / 5}）</summary>${q.items
         .filter((x) => !x.correct)
         .map((x) => {
           const w = data[q.book][x.index]
           return `<p><b>${esc(w[0])}</b>　${esc(w[2].join('，'))}<br>你的答案　${esc(x.answer)}</p>`
         })
         .join('')}</details>`
     : ''
 }`
}
function dailyProgress() {
  const positions = positionsOn(selected)
  const rows = books
    .filter((k) => data[k][positions[k]])
    .map((k) => {
      const i = positions[k]
      return btn(
        'resume:' + k,
        `${cover(k)}<span><small>${labels[k]} · 第 ${i + 1} 词</small><b>${esc(data[k][i][0])}</b></span><span class="last">${selected === day() ? '继续背词' : '从这里复习'}</span>${icon('chevron-right')}`,
        'bookrow daily',
      )
    })
  return `<section class="progress"><h3>背词进度</h3>${rows.join('') || '<p>这一天还没有背词记录。</p>'}</section>`
}
function records() {
  const attempts = cloud.records.filter((q) => dateOf(q) === selected)
  const history = cloud.records.filter((q) => dateOf(q) !== selected)
  const recent = cloud.records.slice(0, 14).reverse()
  return `<div class="row">${heading(reader() ? '学习动态' : cloud.kind ? '我的打卡' : '本机打卡')}${cloud.kind ? ib('refresh', 'refresh-cw', '刷新记录') : ''}</div>
  <div class="journal">
    <section>${calendar()}<div class="summary"><span><b>${streak()}</b> 连续打卡天数</span><span><b>${dates().size}</b> 累计打卡天数</span></div></section>
    <div>${dailyProgress()}<h3>当天检测</h3>${timeLine(attempts) || '<p>当天没有检测记录。</p>'}</div>
  </div>
  ${history.length ? `<details class="history"><summary>其他日期的成绩</summary>${timeLine(history, true)}</details>` : ''}
  ${recent.length > 1 ? `<section class="trend"><h3>最近 ${recent.length} 次成绩趋势</h3><div class="bars">${recent.map((q) => `<span class="bar" title="${dateOf(q)} · ${score(q)} 分"><i style="height:${score(q)}px"></i>${score(q)}</span>`).join('')}</div></section>` : ''}`
}
function info() {
  const q = detail!,
    liked = cloud.likes.includes(q.id)
  return `<div class="row">${backButton()}<b>${dateOf(q)}　已打卡</b>${cloud.kind ? btn(reader() ? 'like' : '', icon('heart'), 'circle ' + (liked ? 'liked' : ''), '点赞') : '本机'}</div>${report(q)}
 <h3>学习心得</h3><p class="wrap">${esc(q.note) || '暂未填写'}</p>
 ${
   !cloud.kind
     ? ''
     : `<h3>留言</h3>${
         cloud.replies
           .filter((x) => x.entry === q.id)
           .map((x) => `<p class="wrap">${esc(x.body)}</p>`)
           .join('') || '<p>暂无留言</p>'
       }`
 }
 ${reader() ? '<form id="comment"><textarea required maxlength="500" name="body" placeholder="给她留言"></textarea><button class="pill wide">发送留言</button></form>' : ''}`
}

function avatar(photo = profile.photo) {
  return photo
    ? `<img class="avatar" src="${esc(photo)}" alt="">`
    : icon('user-round')
}
function editProfile() {
  return `<dialog id="editor" aria-labelledby="edit-title">
    <form id="profile">
    <div class="row"><h3 id="edit-title">编辑资料</h3>${ib('cancelEdit', 'x', '取消')}</div>
    <button type="button" class="portrait" data-go="upload" aria-label="选择头像">${avatar()}<span>${icon('camera')}</span></button>
    <input type="file" hidden id="photo" accept="image/*">
    <label>昵称<input name="nickname" maxlength="16" placeholder="输入昵称" value="${esc(profile.name)}"></label>
    <small>点头像选择图片。资料仅保存在当前浏览器。</small>
    <button class="pill wide">保存资料</button></form>
  </dialog>`
}
function performanceChart() {
  const days = dailyStats(cloud.records, journalDate)
  const current = days.find((d) => d.date === journalDate)!
  const unit = metric === 'accuracy' ? '%' : ' 分'
  const value = (n: number | null) =>
    n === null ? '—' : Number(n.toFixed(1)) + unit
  const lines = days
    .map((d, i) => {
      const prev = days[i - 1]?.[metric]
      const v = d[metric]
      if (prev == null || v == null) return ''
      return `<line x1="${i * 40 - 20}" x2="${i * 40 + 20}" y1="${100 - prev}" y2="${100 - v}" vector-effect="non-scaling-stroke"/>`
    })
    .join('')
  return `<section class="panel">
    <div class="row"><h3>每日检测</h3><div class="metrics">
    <button data-go="metric:accuracy" aria-pressed="${metric === 'accuracy'}">正确率</button>
    <button data-go="metric:average" aria-pressed="${metric === 'average'}">平均分</button></div></div>
    <div class="stat"><strong>${value(current[metric])}</strong><small>${current.date.slice(5).replace('-', '/')} · ${current.count ? `检测 ${current.count} 次，答对 ${current.correct} / ${current.total} 题` : '未检测'}</small></div>
    <div class="plot">
      ${days.some((d) => d.count) ? '<div class="axis" aria-hidden="true"><span>100</span><span>50</span><span>0</span></div>' : '<small class="empty-plot">这七天还没有检测记录</small>'}
      <svg viewBox="0 0 280 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>
      ${days
        .map(
          (
            d,
          ) => `<button data-go="journal:${d.date}" aria-pressed="${d === current}" aria-label="${d.date} ${d.count ? value(d[metric]) : '未检测'}">
        ${d[metric] !== null ? `<i style="bottom:${d[metric]}%"></i>` : ''}<span>${d.date.slice(5).replace('-', '/')}</span></button>`,
        )
        .join('')}
    </div>
  </section>`
}
const reflectionKey = () => key() + '-reflection-' + journalDate
function me() {
  const name =
    profile.name || (learner() ? '学习者' : reader() ? '陪伴者' : '访客')
  const total = books.reduce((sum, k) => sum + completedWords(k).size, 0)
  const errors = reviewList()
  return `${heading('我的')}
    <button class="identity" data-go="edit" aria-label="编辑个人资料">
      <span class="portrait">${avatar()}</span>
      <span><b>${esc(name)}</b><small>${reader() ? '陪伴者' : `已背 ${total} 词`} · 检测 ${cloud.records.length} 次</small></span>${icon('pencil')}
    </button>${editProfile()}
    <div class="personal-links">
      ${btn('records', icon('calendar-days') + '<span><b>打卡</b><small>累计 ' + dates().size + ' 天</small></span>' + icon('chevron-right'), 'panel')}
      ${btn('errors', icon('book-marked') + '<span><b>错词本</b><small>' + errors.length + ' 词待复习</small></span>' + icon('chevron-right'), 'panel')}
    </div>
    <div class="personal">
      <section class="panel reflection">
        <div class="row"><h3>每日自我总结</h3><input type="date" aria-label="总结日期" value="${journalDate}" max="${day()}" id="journal-date"></div>
        <textarea id="reflection" aria-label="每日自我总结" maxlength="2000" placeholder="今天记住了哪些词？明天想复习什么？">${esc(localStorage.getItem(reflectionKey()))}</textarea>
        <div class="row"><small role="status" id="saved">自动保存在本机</small>${journalDate !== day() ? btn('journal:' + day(), '回到今天', 'sub') : ''}</div>
      </section>
      ${performanceChart()}
    </div>
    <details class="account" ${db && !cloud.kind ? 'open' : ''}><summary>账号与数据</summary>${account()}</details>`
}

function reviewList() {
  const records = quiz
    ? [{ ...quiz, created_at: new Date().toISOString() }, ...cloud.records]
    : cloud.records
  const errors = mistakes(records, notebook.mastered)
  const byKey = new Map(errors.map((x) => [x.key, x]))
  const manual = notebook.manual.map((word) => {
    const wrong = byKey.get(word.key)
    byKey.delete(word.key)
    return {
      ...word,
      id: wrong?.id,
      answer: wrong?.answer,
      date: wrong?.date ?? word.date,
    }
  })
  return [
    ...manual,
    ...Array.from(byKey.values(), (x) => {
      const [term, , meanings] = data[x.book][x.index]
      return { ...x, term, meaning: meanings.join('，') }
    }),
  ]
}
function saveNotebook(next: Notebook) {
  try {
    localStorage.setItem(key() + '-notebook', JSON.stringify(next))
    notebook = next
    return true
  } catch {
    return false
  }
}
const normalizeTerm = (word: string) => word.trim().toLowerCase()
function openWordEditor(id: string) {
  const entry = id ? reviewList().find((x) => x.key === id) : undefined
  const dialog = $<HTMLDialogElement>('#word-editor')
  const selectedBook = entry?.book || (reviewBook === 'textbook' ? lastLesson().key : reviewBook || book)
  dialog.innerHTML = `<form id="saveWord">
    <div class="row"><h3 id="word-title">${entry ? '编辑单词' : '添加单词'}</h3>${ib('cancelWord', 'x', '取消')}</div>
    <input type="hidden" name="original" value="${esc(id)}">
    <label>所属词库<select id="word-book" ${entry?.id ? 'disabled' : ''}>${books.map((k) => `<option value="${k}" ${selectedBook === k ? 'selected' : ''}>${labels[k]}</option>`).join('')}</select></label>
    <label>英文单词<input id="term" placeholder="输入单词或选择匹配项" value="${esc(entry?.term)}" list="suggestions" maxlength="100" required autocomplete="off" autocapitalize="none" ${entry?.id ? 'readonly' : ''}></label>
    <datalist id="suggestions"></datalist>
    <label>中文释义<textarea id="meaning" data-auto="${esc(entry && data[entry.book][entry.index]?.[2].join('，'))}" placeholder="匹配词库后自动填写，也可手动编辑" maxlength="2000" required>${esc(entry?.meaning)}</textarea></label>
    <small role="status">仅保存到本机错词本，不影响词库和检测答案。</small>
    <button class="pill wide">${entry ? '保存修改' : '加入错词本'}</button></form>`
  draw()
  dialog.showModal()
}
function suggestWord() {
  const bank = data[$<HTMLSelectElement>('#word-book').value]
  const text = normalizeTerm($<HTMLInputElement>('#term').value)
  const matches = text
    ? bank.filter((w) => normalizeTerm(w[0]).startsWith(text))
    : []
  $('#suggestions').innerHTML = matches
    .slice(0, 8)
    .map((w) => `<option value="${esc(w[0])}">${esc(w[2][0])}</option>`)
    .join('')
  const exact = matches.find((w) => normalizeTerm(w[0]) === text)
  const field = $<HTMLTextAreaElement>('#meaning')
  if (!field.value || field.value === field.dataset.auto) {
    field.value = field.dataset.auto = exact?.[2].join('，') || ''
  }
}
function saveWord(original: string) {
  const k = $<HTMLSelectElement>('#word-book').value
  const term = $<HTMLInputElement>('#term').value.trim()
  const meaning = $<HTMLTextAreaElement>('#meaning').value.trim()
  const hint = $('#word-editor small')
  if (!term || !meaning) {
    hint.textContent = '请填写英文单词和中文释义。'
    return
  }
  const duplicate = reviewList().some(
    (x) =>
      x.key !== original &&
      x.book === k &&
      normalizeTerm(x.term) === normalizeTerm(term),
  )
  if (duplicate) {
    hint.textContent = '该词已收录，展开原词条即可编辑。'
    return
  }
  const index = data[k].findIndex(
    (w) => normalizeTerm(w[0]) === normalizeTerm(term),
  )
  const word = {
    key: k + '.' + (index < 0 ? crypto.randomUUID() : index),
    book: k,
    index,
    term,
    meaning,
    date: day(),
  }
  if (
    !saveNotebook({
      ...notebook,
      manual: [word, ...notebook.manual.filter((x) => x.key !== original)],
    })
  ) {
    hint.textContent = '无法保存，请检查浏览器存储空间。'
    return
  }
  if (reviewBook) reviewBook = lessonByKey.has(k) ? 'textbook' : k
  render()
  say(original ? '已保存修改' : '已加入错词本')
}
function errorBook() {
  const list = reviewList().filter((x) => !reviewBook || x.book === reviewBook ||
    (reviewBook === 'textbook' && lessonByKey.has(x.book)))
  return `<div class="row error-heading">${heading('错词本')}${ib('editWord', 'plus', '添加单词', 'add-word')}</div>
    <dialog id="word-editor" aria-labelledby="word-title"></dialog>
    <div class="tabs">${['', 'textbook', ...examBooks].map((k) => btn('reviewBook:' + k, k === 'textbook' ? '课本' : k ? labels[k].replace('大学英语', '') : '全部', k === reviewBook ? 'picked' : '')).join('')}</div>
    <p>${list.length ? '展开单词查看释义，标记已掌握后移出。' : '点击右上角的 ＋ 添加单词，检测错词也会自动收录。'}</p>
    ${list
      .map((x) => {
        const groups = data[x.book][x.index]?.[3]
        const source = !x.id
          ? '手动添加'
          : x.id === quiz?.id
            ? '本次检测（未交卷）'
            : '检测错词'
        return `<details class="mistake"><summary><b>${esc(x.term)}</b> ${groups ? parts(groups) : ''}<small>${labels[x.book]} · ${source} · ${x.date}</small></summary>
        <p class="wrap">${esc(x.meaning)}</p>
        ${x.answer ? `<small class="wrap">上次错答　${esc(x.answer)}</small>` : ''}
        <div class="row">${btn('editWord:' + x.key, icon('pencil') + '编辑', 'sub')}
        ${btn('master:' + x.key, icon('check') + '已掌握', 'pill')}</div></details>`
      })
      .join('')}`
}
function account() {
  return `${cloud.kind ? `<h2>${learner() ? '学习者' : '陪伴者'}</h2>${btn('logout', icon('log-out') + '退出登录', 'pill')}` : db ? `<form id="login"><label>用户名<input required name="user" autocomplete="username"></label><label>密码<input required type="password" name="password" autocomplete="current-password"></label><button class="pill wide">登录</button><p>仅限已开通的学习者和陪伴者。</p></form>` : '<h3>访客模式</h3><p>云端账号尚未开通。学习位置与本机打卡仅保存在当前浏览器，不能跨设备查看。</p>'}
 <p class="section">Wordmark　·　<a href="./ECDICT-LICENSE.txt">ECDICT 词库授权</a></p>`
}
const chatMarkup = () => assistantChat(esc, avatar())
const launcherDrag = createAssistantDrag()
const dialogDrag = createAssistantDrag()
window.addEventListener('resize', () => {
  const launcher = $('.ai-launcher')
  const dialog = $('#ai-dialog')
  if (launcher) launcherDrag.place(launcher)
  if (dialog) dialogDrag.place(dialog)
})
function refreshChat(animateLatest = false) {
  for (const panel of app.querySelectorAll('.assistant-panel'))
    panel.outerHTML = chatMarkup()
  draw()
  for (const log of app.querySelectorAll('.chat-log')) {
    if (animateLatest)
      log.lastElementChild?.querySelector('.chat-bubble')?.classList.add('chat-bubble-enter')
    log.scrollTop = log.scrollHeight
  }
}
function render(scroll = true) {
  const pages: Record<string, () => string> = {
    home,
    textbook,
    study,
    library,
    test: testPage,
    records,
    detail: info,
    me,
    assistant: () => heading('AI 助手') + chatMarkup(),
    errors: errorBook,
  }
  const active =
    page === 'test'
      ? 'test'
      : page === 'assistant'
        ? 'assistant'
      : ['me', 'errors', 'records', 'detail'].includes(page)
        ? 'me'
        : 'home'
  const navHtml = nav
    .map(([id, ic, label]) =>
      btn(
        id,
        icon(ic) + '<span>' + label + '</span>',
        active === id ? 'active' : '',
        label,
      ),
    )
    .join('')
  app.innerHTML = `<div class="layout"><nav><span class="brand"><img src="./mark.svg" alt="">Wordmark</span><div>${navHtml}</div></nav>
  <main class="${page}">${pages[page]()}</main></div>
  <button type="button" class="pill ai-launcher" data-go="openAI"
    aria-haspopup="dialog" aria-controls="ai-dialog" aria-label="打开 AI 聊天小窗"
    title="打开 AI 聊天小窗">${icon('message-circle')}</button>
  <dialog id="ai-dialog" aria-labelledby="ai-dialog-title">
    <header class="row ai-dialog-header">${assistantAvatar}<h3 id="ai-dialog-title">${assistantName}</h3>${ib('closeAI', 'x', '关闭 AI 聊天小窗')}</header>
    <div class="ai-popup-content"></div>
  </dialog>`
  const launcher = $('.ai-launcher')
  const dialog = $<HTMLDialogElement>('#ai-dialog')
  launcherDrag.attach(launcher, launcher)
  dialogDrag.attach(dialog, $('.ai-dialog-header'))
  dialog.onclose = () => {
    $('.ai-popup-content').replaceChildren()
    if (page === 'assistant') refreshChat()
    launcher.focus({ preventScroll: true })
  }
  if (page === 'library') results()
  draw()
  if (page === 'me') {
    $<HTMLDialogElement>('#editor').onclose = () => render(false)
  }
  if (scroll) window.scrollTo(0, 0)
  const gauge = $('[data-score]')
  if (gauge && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / 720))
      gauge.textContent = String(Math.round(Number(gauge.dataset.score) * p))
      if (p < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
}
function currentView() {
  return {
    page,
    book,
    selected,
    week,
    limit,
    paused,
    scroll: window.scrollY,
    search: $<HTMLInputElement>('#search')?.value,
    expanded: !!$('.history[open]'),
    turned: !!$('.card.turned'),
    detailId: page === 'detail' ? detail?.id : undefined,
    lo: $<HTMLInputElement>('[name="lo"]')?.value,
    hi: $<HTMLInputElement>('[name="hi"]')?.value,
  }
}
const trail: ReturnType<typeof currentView>[] = []
function go(p: string) {
  if (p !== page) {
    trail.push(currentView())
    paused = false
  }
  page = p
  render()
}
function back() {
  if (page === 'test' && quiz && !paused) {
    paused = true
    render()
    return
  }
  const view = trail.pop()
  page = view?.page ?? (page === 'records' ? 'me' : 'home')
  if (view) {
    if (page !== 'home') book = view.book
    selected = view.selected
    week = view.week
    limit = view.limit
    paused = view.paused && !!quiz
    if (view.detailId)
      detail = cloud.records.find((q) => q.id === view.detailId) ?? null
    if (page === 'detail' && !detail) page = 'records'
  }
  render(false)
  if (page === 'library' && view?.search) {
    $<HTMLInputElement>('#search').value = view.search
    results()
  }
  if (
    page === 'test' &&
    !quiz &&
    view?.lo !== undefined &&
    view.hi !== undefined
  ) {
    $<HTMLInputElement>('[name="lo"]').value = view.lo
    $<HTMLInputElement>('[name="hi"]').value = view.hi
  }
  if (view?.expanded) $('.history')?.setAttribute('open', '')
  if (view?.turned) $('.card')?.classList.add('turned')
  window.scrollTo(0, view?.scroll ?? 0)
}
function jump(i: number) {
  if (i < 0 || i >= words().length) {
    say(i < 0 ? '已是第一个单词' : '本词库已背到末尾')
    return
  }
  pos[book] = i
  savePosition()
  go('study')
}
function respond(answer: string) {
  const x = quiz!.items.find((item) => item.answer === undefined)
  if (!x || !answer.trim() || quiz!.items.some((x) => x.pending)) return
  const w = data[quiz!.book][x.index]
  answerDraft = ''
  x.answer = answer.trim()
  x.correct = x.choices.length ? answer === w[0] : matches(w, answer)
  x.pending = true
  saveQuiz()
  render(false)
  $('.feedback').scrollIntoView({ block: 'nearest' })
}
async function refresh() {
  cloud = await readCloud()
  cloud.records = cloud.records.filter((q) => books.includes(q.book))
  mergePositions(learner() ? pendingDays() : [])
}
async function action(a: string, v: string, form?: FormData) {
  const n = Number(v)
  if (nav.some((x) => x[0] === a) || a === 'records') {
    if (a === 'me') journalDate = day()
    if (a === 'records') {
      selected = day()
      week = 0
    }
    if ((a === 'records' || a === 'home' || a === 'me') && cloud.kind)
      await refresh()
    if (a === 'me' && ['errors', 'records', 'detail'].includes(page)) {
      if (page === 'detail') trail.pop()
      if (trail.at(-1)?.page === 'me') trail.pop()
      page = 'me'
    }
    go(a)
    return
  }
  switch (a) {
    case 'openAI': {
      $('.ai-popup-content').innerHTML = chatMarkup()
      const dialog = $<HTMLDialogElement>('#ai-dialog')
      dialog.showModal()
      dialogDrag.place(dialog)
      draw()
      const log = $('#ai-dialog .chat-log')
      log.scrollTop = log.scrollHeight
      break
    }
    case 'closeAI':
      $<HTMLDialogElement>('#ai-dialog').close()
      break
    case 'clearAI':
      clearAI()
      refreshChat()
      $(`${$('#ai-dialog[open]') ? '#ai-dialog' : 'main.assistant'} .chat-input textarea`).focus()
      break
    case 'edit':
      $<HTMLDialogElement>('#editor').showModal()
      break
    case 'cancelEdit':
      $<HTMLDialogElement>('#editor').close()
      break
    case 'upload':
      $('#photo').click()
      break
    case 'profile': {
      const draft = {
        name: String(form!.get('nickname')).trim(),
        photo: $<HTMLImageElement>('#editor .avatar')?.src || '',
      }
      try {
        localStorage.setItem(key() + '-profile', JSON.stringify(draft))
        profile = draft
        $<HTMLDialogElement>('#editor').close()
      } catch {
        $('#editor small').textContent = '保存失败，请检查浏览器存储空间'
      }
      break
    }
    case 'metric':
      metric = v === 'accuracy' ? 'accuracy' : 'average'
      render(false)
      break
    case 'journal':
      if (v && v <= day()) journalDate = v
      render(false)
      break
    case 'errors':
      reviewBook = ''
      go('errors')
      break
    case 'reviewBook':
      reviewBook = v
      render(false)
      break
    case 'editWord':
      openWordEditor(v)
      break
    case 'cancelWord':
      $<HTMLDialogElement>('#word-editor').close()
      break
    case 'saveWord':
      saveWord(String(form!.get('original')))
      break
    case 'master': {
      const entry = reviewList().find((x) => x.key === v)
      if (!entry) return
      const manual = notebook.manual.filter((x) => x.key !== v)
      const mastered = entry.id
        ? { ...notebook.mastered, [v]: entry.id }
        : notebook.mastered
      if (!saveNotebook({ manual, mastered })) {
        say('无法保存掌握状态，请检查浏览器存储空间')
        return
      }
      render(false)
      say('已从错词本移出')
      break
    }
    case 'back':
      back()
      break
    case 'textbook':
      go('textbook')
      break
    case 'continueQuiz':
      paused = false
      render()
      break
    case 'palette':
      $<HTMLDialogElement>('#palette').showModal()
      break
    case 'closePalette':
      $<HTMLDialogElement>('#palette').close()
      break
    case 'theme':
      applyTheme(n)
      $<HTMLDialogElement>('#palette').close()
      try {
        localStorage.setItem(themeKey, v)
      } catch {
        say('主题仅在本次打开时生效')
      }
      break
    case 'openBook':
    case 'switch':
      book = v
      if (currentLesson()) localStorage.setItem(key() + '-lesson', book)
      localStorage.setItem(key(), JSON.stringify({ book, pos }))
      if (a === 'openBook') go('library')
      else render(false)
      break
    case 'resume':
      book = v
      jump(positionsOn(selected)[book])
      break
    case 'study':
      book = v
      jump(at())
      break
    case 'word':
      jump(n)
      break
    case 'more':
      limit += 50
      results()
      break
    case 'flip':
      if (!reader() && positionsOn(day())[book] !== at()) savePosition()
      $('.card').classList.toggle('turned')
      break
    case 'prev':
      jump(at() - 1)
      break
    case 'next':
      jump(at() + 1)
      break
    case 'start':
      try {
        quiz = makeQuiz(
          words(),
          book,
          Number(form!.get('lo')),
          Number(form!.get('hi')),
        )
      } catch {
        say('请在词库范围内至少选 10 个词')
        return
      }
      saveQuiz()
      go('test')
      break
    case 'discard':
      if (confirm('结束本次检测？未交卷的答案将被清除。')) {
        answerDraft = ''
        paused = false
        quiz = null
        saveQuiz()
        render()
      }
      break
    case 'choose':
      respond(data[quiz!.book][n][0])
      break
    case 'answer':
      respond(String(form!.get('answer')))
      break
    case 'advance':
      quiz!.items.forEach((x) => delete x.pending)
      saveQuiz()
      render()
      break
    case 'trial':
    case 'submit':
      if (a === 'trial' || (db && !learner())) {
        quiz = null
        saveQuiz()
        go('test')
        return
      }
      quiz!.note = $<HTMLTextAreaElement>('#note').value
      saveQuiz()
      try {
        if (!db) {
          detail = { ...quiz!, created_at: new Date().toISOString() }
          localStorage.setItem(
            localLog,
            JSON.stringify([detail, ...cloud.records]),
          )
        } else detail = await submit(quiz!)
      } catch {
        say(
          db
            ? '打卡未确认，已保留本次答案，请联网后重新交卷'
            : '本机保存失败，请检查浏览器存储空间',
        )
        return
      }
      cloud.records = [
        detail,
        ...cloud.records.filter((x) => x.id !== detail!.id),
      ]
      quiz = null
      saveQuiz()
      selected = day()
      week = 0
      journalDate = day()
      trail.push({ ...currentView(), page: 'me', scroll: 0 })
      page = 'records'
      render()
      say(db ? '打卡成功' : '已保存到本机')
      break
    case 'detail':
      detail = cloud.records.find((x) => x.id === v)!
      go('detail')
      break
    case 'date':
      selected = v
      go('records')
      break
    case 'prevWeek':
    case 'nextWeek':
      week += a === 'prevWeek' ? -1 : 1
      selected = offset(week * 7)
      render(false)
      break
    case 'like':
      if (!reader()) return
      if (cloud.likes.includes(detail!.id)) {
        await check(await db!.from('likes').delete().eq('entry', detail!.id))
        cloud.likes = cloud.likes.filter((x) => x !== detail!.id)
      } else {
        await check(await db!.from('likes').insert({ entry: detail!.id }))
        cloud.likes.push(detail!.id)
      }
      render(false)
      break
    case 'comment': {
      const body = String(form!.get('body')).trim()
      if (!body) return
      const reply = await check(
        await db!
          .from('replies')
          .insert({ body, entry: detail!.id })
          .select()
          .single(),
      )
      cloud.replies.push(reply!)
      render(false)
      say('已留言')
      break
    }
    case 'refresh':
      await refresh()
      render(false)
      say('已刷新')
      break
    case 'login': {
      const user = String(form!.get('user')).trim().toLowerCase()
      if (!['learner', 'reader'].includes(user)) {
        say('用户名或密码错误')
        return
      }
      const { error } = await db!.auth.signInWithPassword({
        email: user + '@wordmark.example.com',
        password: String(form!.get('password')),
      })
      if (error) {
        say('登录失败，请检查账号和网络')
        return
      }
      await refresh()
      loadState()
      trail.length = 0
      paused = false
      answerDraft = ''
      page = reader() ? 'records' : 'home'
      render()
      break
    }
    case 'logout':
      await db!.auth.signOut({ scope: 'local' })
      sessionStorage.removeItem(key() + '-draft')
      location.reload()
  }
}
async function run(a: string, v = '', form?: FormData) {
  if (busy || !a) return
  busy = true
  try {
    await action(a, v, form)
  } catch {
    say('同步失败，请检查网络或重新登录')
  } finally {
    busy = false
  }
}
let touchX = 0,
  touchY = 0,
  suppress = 0
app.addEventListener(
  'touchstart',
  (e) => {
    touchX = e.touches[0].clientX
    touchY = e.touches[0].clientY
  },
  { passive: true },
)
app.addEventListener(
  'touchmove',
  (e) => {
    const card = (e.target as Element).closest<HTMLElement>('#swipe')
    if (!card) return
    const dx = e.touches[0].clientX - touchX
    if (Math.abs(dx) > Math.abs(e.touches[0].clientY - touchY)) {
      card.style.transition = 'none'
      card.style.transform =
        'translateX(' +
        Math.max(-70, Math.min(70, dx * 0.48)) +
        'px) rotate(' +
        Math.max(-4, Math.min(4, dx * 0.025)) +
        'deg)'
    }
  },
  { passive: true },
)
app.addEventListener('touchcancel', () => $('#swipe')?.removeAttribute('style'))
app.addEventListener(
  'touchend',
  (e) => {
    const card = (e.target as Element).closest<HTMLElement>('#swipe')
    if (!card) return
    card.style.transition = 'transform .28s ease-out'
    card.style.transform = ''
    const dx = e.changedTouches[0].clientX - touchX,
      dy = e.changedTouches[0].clientY - touchY
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      suppress = Date.now() + 350
      if (page === 'study') run(dx < 0 ? 'next' : 'prev')
      else {
        const deck = slides()
        run('switch', deck[(deck.indexOf(book) + (dx < 0 ? 1 : -1) + deck.length) % deck.length])
      }
    }
  },
  { passive: true },
)
app.onclick = (e) => {
  if (Date.now() < suppress) return
  const command = (e.target as HTMLElement).closest<HTMLElement>('[data-go]')
    ?.dataset.go
  if (command) {
    const [a, v] = command.split(':')
    run(a, v)
  }
}
app.onsubmit = (e) => {
  e.preventDefault()
  const form = e.target as HTMLFormElement
  if (form.matches('.ask-ai')) {
    const prompt = String(new FormData(form).get('prompt') || '').trim()
    void askAI(prompt, refreshChat)
    return
  }
  run(form.id, '', new FormData(form))
}
app.oninput = (e) => {
  const target = e.target as HTMLInputElement
  if (target.closest('.ask-ai')) updateAIDraft(target.value)
  if (target.id === 'term' || target.id === 'word-book') suggestWord()
  if (target.id === 'reflection') {
    try {
      localStorage.setItem(reflectionKey(), target.value)
      $('#saved').textContent = '已保存到本机'
    } catch {
      $('#saved').textContent = '保存失败，请复制文字后再离开'
    }
  }
  if (target.id === 'search') {
    limit = 50
    results()
  }
  if (target.name === 'answer') answerDraft = target.value
  if (target.id === 'note' && quiz) {
    quiz.note = target.value
    saveQuiz()
  }
}
app.onchange = async (e) => {
  const input = e.target as HTMLInputElement
  if (input.id === 'journal-date') run('journal', input.value)
  if (input.id === 'lesson') run('switch', input.value)
  if (input.id === 'photo' && input.files?.length) {
    const portrait = $<HTMLButtonElement>('#editor .portrait')
    const save = $<HTMLButtonElement>('#editor .pill')
    const hint = $('#editor small')
    portrait.disabled = save.disabled = true
    try {
      const src = await avatarFrom(input.files[0])
      portrait.firstElementChild!.outerHTML = avatar(src)
      hint.textContent = '保存后，头像会显示在首页和个人资料里。'
    } catch {
      hint.textContent = '无法读取图片，请更换一张图片。'
    } finally {
      portrait.disabled = save.disabled = false
      input.value = ''
    }
  }
  if (input.type === 'checkbox') changeCompletion(input)
  if (input.id === 'range') jump(Number(input.value) - 1)
}
document.onkeydown = (e) => {
  if (
    $('#ai-dialog[open]') ||
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLTextAreaElement ||
    e.repeat
  )
    return
  if (page === 'study') {
    const a = (
      { ArrowLeft: 'prev', ArrowRight: 'next', ' ': 'flip' } as Record<
        string,
        string
      >
    )[e.key]
    if (a) {
      e.preventDefault()
      run(a)
    }
  }
  if (
    page === 'test' &&
    e.key === 'Enter' &&
    $('.feedback') &&
    !e.isComposing
  ) {
    e.preventDefault()
    run('advance')
  }
}
window.addEventListener('online', syncPosition)
async function init() {
  applyTheme(Number(localStorage.getItem(themeKey) ?? defaultTheme))
  app.innerHTML = '<div class="loading">Wordmark</div>'
  try {
    await Promise.all(
      examBooks.map(async (k) => {
        data[k] = await (await fetch('./' + k + '.json?v=2')).json()
      }),
    )
  } catch {
    app.innerHTML = '<div class="loading">词库加载失败，请刷新重试</div>'
    return
  }
  if (db)
    try {
      if ((await db.auth.getSession()).data.session) await refresh()
    } catch {
      say('云端连接失败，当前为访客模式')
    }
  loadState()
  if (reader()) page = 'records'
  if (learner()) syncPosition()
  render()
}
init()
