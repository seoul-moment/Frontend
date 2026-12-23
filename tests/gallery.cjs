const { chromium } = require('playwright')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')

// Run npm.cmd run standalone before this test.
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    const p = await context.newPage()
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    const url = pathToFileURL(path.resolve('moment-seoul.html')).href
    await p.goto(url)
    await p.locator('.postrow').first().waitFor()

    // Single-image posts still display the original full-sized image.
    await p.locator('.postrow a').first().click()
    await p.locator('.gallery-image').waitFor()
    assert.equal(await p.locator('.gallery-count').innerText(), '1 / 1')
    assert.equal(await p.locator('.gallery-track').count(), 0)
    await p.getByRole('button', { name: '뒤로 가기' }).click()

    // Create a post with three photos in demo mode, without touching the API.
    await p.getByRole('link', { name: '글쓰기' }).click()
    await p.locator('.editor-body').fill('갤러리 스와이프 테스트')
    await p.locator('input[type=file]').setInputFiles([
      'public/icon.png',
      'public/icon512.png',
      'src/demo/0.webp',
    ])
    await p.waitForFunction(() => document.querySelectorAll('.upload-image img').length === 3)
    await p.locator('.editor-footer .primary').click()
    await p.getByText('갤러리 스와이프 테스트', { exact: true }).click()
    const gallery = p.locator('.gallery-track')
    await gallery.waitFor()
    assert.equal(await gallery.locator('img').count(), 3)
    assert.equal(await p.getByRole('button', { name: '이전 사진' }).count(), 0)
    assert.equal(await p.getByRole('button', { name: '다음 사진' }).count(), 1)
    await gallery.scrollIntoViewIfNeeded()
    const rect = await gallery.boundingBox()
    const pageNumber = async n => {
      await p.waitForFunction(n => {
        const el = document.querySelector('.gallery-track')
        return document.querySelector('.gallery-count')?.textContent.trim() === n + ' / 3'
          && Math.abs(el.scrollLeft - (n - 1) * el.clientWidth) < 2
      }, n)
    }

    // Real browser mobile touch events; check snap, direction and end bounds.
    const cdp = await context.newCDPSession(p)
    const swipe = async (from, to) => {
      const y = rect.y + rect.height / 2
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from, y }] })
      for (let i = 1; i <= 10; i++) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: from + (to - from) * i / 10, y }],
        })
        await p.waitForTimeout(22)
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }
    const left = rect.x + rect.width * .2, right = rect.x + rect.width * .8
    await pageNumber(1)
    await p.getByRole('button', { name: '다음 사진' }).click()
    await pageNumber(2)
    await p.getByRole('button', { name: '이전 사진' }).click()
    await pageNumber(1)
    await swipe(right, left); await pageNumber(2)
    await swipe(right, left); await pageNumber(3)
    assert.equal(await p.getByRole('button', { name: '다음 사진' }).count(), 0)
    await swipe(right, left); await pageNumber(3)
    await swipe(left, right); await pageNumber(2)

    // Desktop mouse dragging and keyboard remain available.
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
    await gallery.focus()
    await p.keyboard.press('ArrowLeft')
    await pageNumber(1)
    await p.mouse.move(right, rect.y + rect.height / 2)
    await p.mouse.down()
    await p.mouse.move(left, rect.y + rect.height / 2, { steps: 8 })
    await p.mouse.up()
    await pageNumber(2)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390)
    assert.deepEqual(errors, [])
    console.log('Image gallery: touch swipe, snap, end bounds, mouse drag, keyboard, and single image passed')
  } finally {
    await browser.close()
  }
})().catch(e => { console.error(e); process.exit(1) })
