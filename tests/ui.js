import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
mkdirSync('work', { recursive: true })
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1376, height: 900 } })
  page.setDefaultTimeout(18000)
  page.on('pageerror', (e) => console.log('Error', e))
  const go = (a) =>
    page
      .locator('[data-go="' + a + '"]:visible')
      .first()
      .click()
  const shot = async (name) => {
    await page.waitForTimeout(500)
    await page.screenshot({ path: 'work/' + name + '.png' })
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
  }
  await page.clock.setFixedTime(new Date('2026-12-15T15:59:00Z'))
  await page.goto(process.argv[2] || 'http://localhost:5188/english-checkin/')
  await page.waitForSelector('.feature')
  assert.equal(
    await page.locator('meta[name="theme-color"]').getAttribute('content'),
    '#ffebf2',
  )
  assert.deepEqual(await page.locator('nav button').allInnerTexts(), [
    '背词',
    '检测',
    'AI',
    '我的',
  ])
  await go('assistant')
  assert.equal(await page.locator('nav .active').innerText(), 'AI')
  assert.equal(await page.locator('main h1').innerText(), 'AI 助手')
  await go('back')
  await page.waitForSelector('.feature')
  assert.equal(await page.locator('aside, .week, .entry').count(), 0)
  assert.deepEqual(await page.locator('.shelf .bookrow b').allTextContents(), [
    '课本词汇', '大学英语四级', '大学英语六级',
  ])
  assert.equal(await page.locator('.shelf .bookrow').first().locator('.c0 ellipse').count(), 23)
  assert.equal(await page.locator('.dots button').count(), 3)
  assert.equal(await page.innerText('.feature h2'), 'navigate')
  const homeCount = (key) =>
    page.locator('[data-go="openBook:' + key + '"] small').innerText()
  assert.equal(await page.innerText('.textbook-link small'), '已背 0 / 443 词')
  const wallpaper = () =>
    page.evaluate(
      () => getComputedStyle(document.body, '::before').backgroundImage,
    )
  assert.match(await wallpaper(), /cherry.*\.jpg/)
  await shot('pc')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('phone')
  const themeButton = page.getByRole('button', { name: '切换页面主题' })
  assert.equal(await themeButton.innerText(), '')
  assert.equal(await themeButton.locator('svg').count(), 1)
  await themeButton.click()
  assert.equal(
    await page.locator('.swatches [aria-pressed=true]').innerText(),
    '樱花粉',
  )
  assert.equal(await page.locator('.swatches button').count(), 8)
  await shot('palette')
  await go('closePalette')
  await go('me')
  await page.waitForSelector('main.me')
  assert.equal(await page.locator('nav .active').innerText(), '我的')
  await shot('me-empty')
  await go('edit')
  await page.fill('[name=nickname]', '小满')
  await page.setInputFiles('#photo', 'src/cherry.jpg')
  await page.locator('#editor .avatar').waitFor()
  await page.locator('#profile .pill').click()
  await page.locator('.identity .avatar').waitFor()
  assert.equal(await page.locator('nav .avatar').count(), 0)
  assert.equal(await page.locator('nav .active svg').count(), 1)
  await page.fill('#reflection', '复习 <b>abandon</b>')
  await go('journal:2026-12-14')
  assert.equal(await page.inputValue('#reflection'), '')
  await page.fill('#reflection', '昨天')
  await go('journal:2026-12-15')
  assert.equal(await page.inputValue('#reflection'), '复习 <b>abandon</b>')
  await page.fill('#reflection', '修改后')
  await go('back')
  assert.equal(await page.locator('header h1').innerText(), 'Today')
  assert.equal(await page.locator('nav .avatar').count(), 0)
  assert.equal(await page.locator('.home-title .avatar').count(), 0)
  await page.reload()
  await page.locator('.home-actions .avatar').click()
  assert.equal(await page.inputValue('#reflection'), '修改后')
  assert.equal(await page.locator('.identity b').innerText(), '小满')
  await go('back')
  assert.equal(await page.locator('[data-go="back"]').count(), 0)
  await go('study:ix11')
  assert.equal(await page.locator('[data-go="back"]').count(), 1)
  assert.equal(await page.locator('[data-go="flip"]').count(), 1)
  await go('back')
  await page.waitForSelector('.feature')
  await go('test')
  await go('home')
  await go('back')
  await page.waitForSelector('#start')
  await go('back')
  for (const [key, title] of [
    ['cet6', 'CET-6'],
    ['cet4', 'CET-4'],
  ]) {
    await go('openBook:' + key)
    assert.equal(await page.locator('[data-go="palette"]').count(), 0)
    assert.equal(await page.locator('.album h2').innerText(), title)
    await page.locator('.tabs .picked[data-go="switch:' + key + '"]').waitFor()
    await page.locator('#list .line').first().waitFor()
    assert.equal(await page.locator('#list .line .parts').count(), 50)
    await shot('library-' + key)
    if (key !== 'cet4') await go('back')
  }
  const box = (i) => page.locator('.completion input[value="' + i + '"]')
  assert.equal(
    await page.locator('.line .parts').nth(1).innerText(),
    'vt. · n.',
  )
  await box(0).check()
  await page.fill('#search', 'ability')
  assert.equal(await page.locator('.line .parts').first().innerText(), 'n.')
  await box(2).check()
  assert.equal(await page.locator('#completed').textContent(), '2')
  assert.equal(await page.inputValue('#search'), 'ability')
  await go('switch:cet6')
  assert.equal(await page.locator('#completed').textContent(), '0')
  await box(0).check()
  await go('switch:cet4')
  assert.equal(await box(0).isChecked(), true)
  await go('home')
  assert.equal(await homeCount('cet4'), '已背 2 / 3846 词')
  assert.match(await homeCount('cet6'), /^已背 1 /)
  assert.match(await page.innerText('.textbook-link small'), /^已背 0 /)
  await go('palette')
  await go('theme:1')
  assert.equal(await wallpaper(), 'none')
  await page.reload()
  await go('openBook:cet4')
  await page.waitForFunction(
    () => getComputedStyle(document.body).backgroundColor === 'rgb(227, 245, 238)',
  )
  assert(await box(0).isChecked())
  assert(await box(2).isChecked())
  await page.mouse.move(0, 0)
  await shot('mint')
  await page.setViewportSize({ width: 320, height: 760 })
  await shot('small-library')
  await box(0).uncheck()
  assert.equal(await page.locator('#completed').textContent(), '1')
  await go('home')
  await go('palette')
  await go('theme:3')
  await go('openBook:cet4')
  await page.setViewportSize({ width: 1376, height: 900 })
  await shot('lilac')
  await page.setViewportSize({ width: 390, height: 844 })
  await go('home')
  await go('palette')
  await go('theme:0')
  await page.reload()
  await page.waitForSelector('.feature')
  assert.equal(
    await page.locator('meta[name="theme-color"]').getAttribute('content'),
    '#ffffff',
  )
  await go('palette')
  await go('theme:4')
  assert.match(await wallpaper(), /cherry.*\.jpg/)
  await go('openBook:cet4')
  await go('study:cet4')
  assert.match(await page.locator('.front .parts').innerText(), /^vt\.$/)
  await shot('word')
  await go('flip')
  await shot('flip')
  await go('next')
  await go('back')
  assert.match(await page.locator('.album button').innerText(), /第 2 词/)
  await page.fill('#search', 'abandon')
  await page.locator('.line').first().click()
  await go('flip')
  assert.match(await page.locator('.sense').first().textContent(), /^vt\.放弃/)
  assert.match(await page.locator('.sense').last().textContent(), /^n\.放任/)
  await shot('abandon')
  await go('back')
  assert.equal(await page.inputValue('#search'), 'abandon')
  await page.fill('#search', '')
  await page.locator('.line').nth(29).scrollIntoViewIfNeeded()
  const scroll = await page.evaluate(() => scrollY)
  await page.locator('.line').nth(29).click()
  assert.equal(await page.locator('.study .row small').innerText(), '第 30 词')
  await go('back')
  assert.equal(await page.evaluate(() => scrollY), scroll)
  assert.equal(await page.locator('#completed').textContent(), '1')
  await go('word:1')
  await go('me')
  await go('records')
  assert.equal(await page.locator('.daily').count(), 2)
  assert.match(await page.locator('[data-go="resume:ix11"]').innerText(), /navigate/)
  assert.match(
    await page.locator('[data-go="resume:cet4"]').innerText(),
    /第 2 词[\s\S]*abandon/,
  )
  await go('home')
  await go('openBook:cet6')
  await go('study:cet6')
  await page.clock.setFixedTime(new Date('2026-12-15T16:01:00Z'))
  await go('next')
  await page.reload()
  await go('me')
  await go('records')
  assert.equal(await page.locator('.daily').count(), 1)
  assert.match(await page.locator('.daily').innerText(), /六级 · 第 2 词/)
  await go('date:2026-12-15')
  assert.equal(await page.locator('.daily').count(), 3)
  assert.match(
    await page.locator('[data-go="resume:cet6"]').innerText(),
    /第 1 词/,
  )
  assert.equal(await page.locator('.summary b').last().innerText(), '0')
  await shot('daily')
  await go('resume:cet4')
  assert.equal(await page.locator('.front strong').innerText(), 'abandon')
  await go('next')
  await go('back')
  assert.equal(
    await page.locator('.week .picked').getAttribute('data-go'),
    'date:2026-12-15',
  )
  await go('me')
  await go('records')
  assert.match(
    await page.locator('[data-go="resume:cet4"]').innerText(),
    /第 3 词/,
  )
  await go('date:2026-12-15')
  assert.match(
    await page.locator('[data-go="resume:cet4"]').innerText(),
    /第 2 词/,
  )
  await go('test')
  await shot('start')
  await page.fill('[name="lo"]', '1')
  await page.fill('[name="hi"]', '14')
  await go('me')
  await go('records')
  await go('back')
  await page.waitForSelector('main.me')
  await go('back')
  assert.equal(await page.inputValue('[name="hi"]'), '14')
  await page.locator('#start button').click()
  const dictionary = new Map(
    JSON.parse(readFileSync('public/cet4.json', 'utf8')).map(
      ([word, , meanings]) => [word, meanings.join('，')],
    ),
  )
  for (let i = 0; i < 20; i++) {
    if (i === 0) await shot('test')
    if (i < 10) {
      assert.equal(await page.locator('.option .meaning').count(), 0)
      await page.locator('.option').first().click()
      const options = await page.locator('.revealed b').allTextContents()
      assert.equal(options.length, 4)
      assert.deepEqual(
        await page.locator('.revealed .meaning').allTextContents(),
        options.map((word) => dictionary.get(word)),
      )
      assert.equal(await page.locator('.revealed.picked').count(), 1)
      if (i === 0) await shot('explanations')
    } else {
      await page.fill('[name=answer]', '错')
      if (i === 10) {
        await go('back')
        await go('continueQuiz')
        assert.equal(await page.inputValue('[name=answer]'), '错')
      }
      await page.locator('#answer button').click()
      if (i === 10) {
        await go('me')
        await go('errors')
        assert((await page.locator('.mistake').count()) >= 1)
        await go('test')
        await page.waitForSelector('.feedback')
      }
    }
    if (i === 3) {
      await page.reload()
      await go('test')
    }
    if (i === 5) {
      await go('back')
      await go('continueQuiz')
      await page.waitForSelector('.feedback')
    }
    if (i === 11) await shot('answer')
    await go('advance')
  }
  await shot('score')
  assert.match(await page.locator('main').innerText(), /14 词/)
  await page.fill('#note', '本机记录测试 <b>原文</b>')
  await go('back')
  await go('continueQuiz')
  assert.equal(await page.inputValue('#note'), '本机记录测试 <b>原文</b>')
  await go('submit')
  await page.waitForSelector('.records')
  assert.equal(await page.locator('.entry').count(), 1)
  assert.equal(await page.locator('nav .active').innerText(), '我的')
  await go('back')
  await page.waitForSelector('main.me')
  await page.reload()
  await go('me')
  await go('records')
  await shot('records')
  await go('date:2026-12-15')
  assert.equal(await page.locator('.entry').count(), 1)
  await page.locator('.history summary').click()
  await page.locator('.entry').first().click()
  assert.match(await page.locator('.wrap').innerText(), /本机记录测试 <b>原文/)
  await go('back')
  assert.equal(await page.locator('.history[open]').count(), 1)
  await go('me')
  await shot('me')
  assert.match(await page.locator('.stat strong').innerText(), /%/)
  await go('metric:average')
  assert.match(await page.locator('.stat strong').innerText(), /分/)
  await go('errors')
  const missed = await page.locator('.mistake').count()
  assert(missed >= 10)
  await page.locator('.mistake summary').first().click()
  await shot('mistakes')
  await page.locator('.mistake .pill').first().click()
  assert.equal(await page.locator('.mistake').count(), missed - 1)
  await page.reload()
  await go('me')
  await go('errors')
  assert.equal(await page.locator('.mistake').count(), missed - 1)
  await go('reviewBook:cet4')
  await go('editWord')
  await page.fill('#term', 'ability')
  assert.match(await page.inputValue('#meaning'), /能力/)
  await shot('add-word')
  await page.fill('#term', 'wordmark-test')
  assert.equal(await page.inputValue('#meaning'), '')
  await page.fill('#meaning', '测试词')
  const saveWord = () => page.locator('#saveWord .pill').click()
  await saveWord()
  const manual = page.locator('.mistake').filter({ hasText: 'wordmark-test' })
  await manual.locator('summary').click()
  await manual.locator('.sub').click()
  await page.fill('#meaning', '改写 <b>释义</b>')
  await saveWord()
  await go('editWord')
  await page.fill('#term', 'Wordmark-Test')
  await page.fill('#meaning', '重复')
  await saveWord()
  assert.match(await page.locator('#word-editor small').innerText(), /已收录/)
  await go('cancelWord')
  await page.reload()
  await go('me')
  await go('errors')
  await manual.locator('summary').click()
  assert.equal(await manual.locator('p').innerText(), '改写 <b>释义</b>')
  await manual.locator('.pill').click()
  assert.equal(await manual.count(), 0)
  await go('home')
  assert.equal(await homeCount('cet4'), '已背 1 / 3846 词')
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 860 })
    await shot('screen' + width)
    const palette = await themeButton.boundingBox()
    const photo = await page.locator('.home-actions .avatar').boundingBox()
    assert(photo.x >= palette.x + palette.width)
    assert.equal(photo.width, palette.width)
    assert.equal(photo.height, palette.height)
    assert.equal(photo.y, palette.y)
  }
  console.log('full UI pass')
} finally {
  await browser.close()
}
