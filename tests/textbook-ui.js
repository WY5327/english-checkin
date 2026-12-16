import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { lessons } from '../src/textbook.ts'
import { mkdirSync } from 'node:fs'

mkdirSync('work', { recursive: true })
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const go = (a) => page.locator('[data-go="' + a + '"]').first().click()
  const shot = async (name) => {
    await page.screenshot({ path: 'work/ix-' + name + '.png' })
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name)
  }
  await page.goto(process.argv[2] || 'http://localhost:5194/english-checkin/')
  await page.locator('.textbook-link').waitFor()
  assert.deepEqual(await page.locator('.shelf b').allTextContents(), ['课本词汇', '大学英语四级', '大学英语六级'])
  assert.equal(await page.locator('.textbook-link .c0 ellipse').count(), 23)
  await shot('home')
  await go('textbook')
  await shot('units')
  assert.equal(await page.locator('.unit').count(), 5)
  for (const { key, words } of lessons) {
    await go('openBook:' + key)
    assert.deepEqual(await page.locator('.term b').allTextContents(), words.map((w) => w[0]))
    if (key === 'ix11') await shot('words')
    await go('back')
  }
  await page.setViewportSize({ width: 320, height: 660 })
  await go('openBook:ix42')
  await page.fill('#search', '博物院')
  await page.check('.completion input')
  await go('word:53')
  await shot('long')
  await go('flip')
  await shot('flip')
  await go('back')
  assert.equal(await page.inputValue('#search'), '博物院')
  await go('back')
  await go('openBook:ix52')
  assert.equal(await page.textContent('#completed'), '0')
  await go('word:1')
  await page.reload()
  await page.locator('.textbook-link').waitFor()
  assert.equal(await page.innerText('.feature h2'), 'compete')
  assert.match(await page.innerText('.textbook-link'), /1 \/ 443/)
  await shot('small')
  await go('test')
  assert.deepEqual(await page.locator('.book-tabs button').allTextContents(), ['课本', '四级', '六级'])
  await shot('test')
  for (const l of lessons) {
    await page.selectOption('#lesson', l.key)
    assert.equal(await page.inputValue('[name=lo]'), '1')
    assert.equal(await page.inputValue('[name=hi]'), String(l.words.length))
  }
  await page.locator('#start button').click()
  for (let i = 0; i < 20; i++) {
    if (i < 10) {
      await page.locator('button.option').first().click()
      assert.equal(await page.locator('.revealed .meaning').count(), 4)
    } else {
      await page.fill('[name=answer]', '错')
      await page.locator('#answer button').click()
    }
    await go('advance')
  }
  await go('submit')
  assert.match(await page.innerText('.entry'), /Unit 5 · iExplore 2/)
  assert.equal(await page.locator('.daily').count(), 2)
  await go('me')
  await go('errors')
  assert.deepEqual(await page.locator('.errors .tabs button').allTextContents(), ['全部', '课本', '四级', '六级'])
  await go('reviewBook:textbook')
  assert(await page.locator('.mistake').count() >= 10)
  await shot('errors')
  await go('home')
  await go('textbook')
  await page.setViewportSize({ width: 1280, height: 900 })
  await shot('desktop')
  await go('openBook:ix42')
  assert.equal(await page.innerText('#completed'), '1')
  assert.match(await page.innerText('.album'), /第 54 词/)
  assert.deepEqual(errors, [])
  console.log('Textbook UI passed', page.url())
} finally {
  await browser.close()
}
