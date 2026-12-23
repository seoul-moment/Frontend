const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

// Run npm.cmd run standalone before this test.
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } })
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    await p.goto(pathToFileURL(path.resolve('moment-seoul.html')).href)
    await p.locator('.postrow').first().waitFor()
    const trigger = p.getByRole('button', { name: 'MY 메뉴', exact: true })
    const drawer = p.getByRole('dialog', { name: 'MY', exact: true })
    const close = () => drawer.getByRole('button', { name: '닫기', exact: true }).click()
    const origin = p.url()

    await trigger.click()
    await drawer.waitFor()
    assert.equal(p.url(), origin, 'Opening MY must preserve the current page')
    assert.equal(await p.locator('main').getAttribute('inert'), '')
    for(const name of ['우리 동네','프로필 변경','닉네임 변경','비밀번호 변경','내가 쓴 글']){
      await drawer.getByRole('link', { name: new RegExp(name) }).waitFor()
    }
    await drawer.getByRole('button', { name: '로그아웃', exact: true }).waitFor()
    for(const width of [320,390,430,768]){
      await p.setViewportSize({ width, height: 844 })
      const box=await drawer.boundingBox()
      // The opening animation can add a tiny rounding error to the measured width.
      assert(box.width<390.5&&box.width<width)
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
    }
    await p.setViewportSize({width:390,height:844})
    await p.keyboard.press('Escape')
    await drawer.waitFor({state:'hidden'})
    assert.equal(p.url(),origin)
    assert.equal(await p.locator('main').getAttribute('inert'),null)

    await trigger.click()
    await drawer.waitFor()
    await drawer.getByRole('link',{name:'프로필 변경'}).click()
    await drawer.waitFor({state:'hidden'})
    await p.locator('.profile-photo-block').waitFor()
    assert(p.url().includes('/me/profile'))
    await p.locator('input[type=file]').setInputFiles('public/icon.png')
    await p.locator('.mast-profile img').waitFor()
    const avatar=await p.locator('.mast-profile img').getAttribute('src')
    assert(avatar)
    await trigger.click()
    await drawer.waitFor()
    assert.equal(await drawer.locator('.profileline img').getAttribute('src'),avatar)
    await close()
    await drawer.waitFor({state:'hidden'})
    assert(p.url().includes('/me/profile'))

    await trigger.click()
    await drawer.getByRole('button',{name:'로그아웃',exact:true}).click()
    const confirm=p.getByRole('dialog',{name:'로그아웃 확인',exact:true})
    await confirm.waitFor()
    await confirm.getByRole('button',{name:'취소',exact:true}).click()
    await confirm.waitFor({state:'hidden'})
    await drawer.getByRole('button',{name:'로그아웃',exact:true}).click()
    await confirm.getByRole('button',{name:'로그아웃',exact:true}).click()
    await p.locator('input[type=email]').waitFor()
    await drawer.waitFor({state:'hidden'})
    assert.equal(await p.locator('.mast-profile img').count(),0)
    assert.deepEqual(errors,[])
    console.log('MY drawer: preserved screen, responsive layout, menu navigation, profile avatar, close, and logout passed')
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exit(1)})
