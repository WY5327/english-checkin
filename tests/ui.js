import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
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
  await page.goto(process.argv[2] || 'http://localhost:5188/english-checkin/')
  await page.waitForSelector('.feature')
  await shot('pc')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('phone')
  for (const [key, title] of [
    ['cet4', 'CET-4'],
    ['cet6', 'CET-6'],
    ['gk', 'Gaokao'],
  ]) {
    await go('openBook:' + key)
    assert.equal(await page.locator('.album h2').innerText(), title)
    await page.locator('.tabs .picked[data-go="switch:' + key + '"]').waitFor()
    await page.locator('#list .line').first().waitFor()
    await shot('library-' + key)
    if (key !== 'gk') await go('home')
  }
  await go('study:gk')
  assert.match(await page.locator('.front .parts').innerText(), /vi\. · vt\./)
  await shot('word')
  await go('flip')
  await shot('flip')
  await go('next')
  await go('library')
  assert.match(await page.locator('.album button').innerText(), /第 2 词/)
  await page.fill('#search', 'abandon')
  await page.locator('.line').first().click()
  await go('flip')
  assert.match(await page.locator('.sense').first().textContent(), /^vt\.放弃/)
  assert.match(await page.locator('.sense').last().textContent(), /^n\.放任/)
  await shot('abandon')
  await go('test')
  await page.fill('[name="lo"]', '1')
  await page.fill('[name="hi"]', '14')
  await page.locator('#start button').click()
  for (let i = 0; i < 20; i++) {
    if (i === 0) await shot('test')
    if (i < 10) await page.locator('.option').first().click()
    else {
      await page.fill('[name=answer]', '错')
      await page.locator('#answer button').click()
    }
    if (i === 3) {
      await page.reload()
      await go('test')
    }
    if (i === 11) await shot('answer')
    await go('advance')
  }
  await shot('score')
  assert.match(await page.locator('main').innerText(), /14 词/)
  await page.fill('#note', '本机记录测试 <b>原文</b>')
  await go('submit')
  await page.waitForSelector('.detail')
  await page.reload()
  await go('records')
  await shot('records')
  await page.locator('.entry').first().click()
  assert.match(await page.locator('.wrap').innerText(), /本机记录测试 <b>原文/)
  await go('home')
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 860 })
    await shot('screen' + width)
  }
  console.log('full UI pass')
} finally {
  await browser.close()
}
