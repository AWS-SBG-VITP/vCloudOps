import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'

const outputDir = join(process.cwd(), 'artifacts/mars-crew')
mkdirSync(outputDir, { recursive: true })
const profile = mkdtempSync(join(tmpdir(), 'mars-crew-chrome-'))
const chrome = 'C:/Users/srush/AppData/Local/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe'
const child = spawn(chrome, [
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-sandbox',
  '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank',
], { stdio: 'ignore', windowsHide: true })

const checks = []
const check = (condition, message) => {
  checks.push({ pass: Boolean(condition), message })
  if (!condition) throw new Error(message)
}

let ws
try {
  const activeFile = join(profile, 'DevToolsActivePort')
  for (let i = 0; i < 100 && !await import('node:fs').then(({ existsSync }) => existsSync(activeFile)); i += 1) await wait(100)
  const { readFileSync, existsSync } = await import('node:fs')
  if (!existsSync(activeFile)) throw new Error('Chrome DevTools endpoint did not start')
  const [port, endpoint] = readFileSync(activeFile, 'utf8').trim().split(/\r?\n/)
  ws = new WebSocket(`ws://127.0.0.1:${port}${endpoint}`)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', reject, { once: true })
  })

  const jobs = new Map()
  const errors = []
  let sequence = 0
  ws.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const job = jobs.get(message.id)
      jobs.delete(message.id)
      if (message.error) job?.reject(new Error(JSON.stringify(message.error)))
      else job?.resolve(message.result)
    } else if (message.method === 'Runtime.exceptionThrown') {
      errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text)
    }
  })
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++sequence
    jobs.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params, sessionId }))
  })
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const call = (method, params) => send(method, params, sessionId)
  await call('Page.enable')
  await call('Runtime.enable')
  await call('Network.enable')

  const evaluate = async (expression) => {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
    return result.result.value
  }
  const poll = async (expression, label) => {
    for (let i = 0; i < 150; i += 1) {
      try { if (await evaluate(expression)) return } catch {}
      await wait(100)
    }
    throw new Error(`Timed out waiting for ${label}`)
  }
  const navigateTeam = async (width, height, mobile, reduce = false) => {
    await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile })
    await call('Emulation.setTouchEmulationEnabled', { enabled: mobile })
    await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }] })
    await call('Page.navigate', { url: 'http://127.0.0.1:3001/team' })
    await poll("!!document.querySelector('.mars-crew') && !!document.querySelector('.crew-chapter--core')", 'Mars crew content')
    await wait(500)
  }
  const chapterMeasure = (id) => evaluate(`(()=>{const e=document.querySelector('[data-chapter="${id}"]');const r=e.getBoundingClientRect();const h=e.querySelector('h2')?.getBoundingClientRect();const i=e.querySelector('.crew-intro')?.getBoundingClientRect();return {top:r.top+scrollY,height:e.offsetHeight,viewport:innerHeight,width:innerWidth,scrollWidth:document.documentElement.scrollWidth,heading:e.querySelector('h2')?.innerText,headingRect:h&&[Math.round(h.x),Math.round(h.y),Math.round(h.width),Math.round(h.height)],introRect:i&&[Math.round(i.x),Math.round(i.y),Math.round(i.width),Math.round(i.height)],people:[...e.querySelectorAll('[data-member]')].map(p=>({id:p.dataset.member,opacity:getComputedStyle(p).opacity,rect:(()=>{const b=p.getBoundingClientRect();return [Math.round(b.x),Math.round(b.y),Math.round(b.width),Math.round(b.height)]})()})),images:[...e.querySelectorAll('img')].map(i=>({ok:i.complete&&i.naturalWidth>0,alt:i.alt}))}})()`)
  const scrollToChapter = async (id, progress) => {
    const info = await chapterMeasure(id)
    const distance = Math.max(0, info.height - info.viewport)
    await evaluate(`window.scrollTo({top:${info.top + distance * progress},behavior:'instant'})`)
    await wait(1000)
    return chapterMeasure(id)
  }
  const screenshot = async (name) => {
    const { data } = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    writeFileSync(join(outputDir, `${name}.png`), Buffer.from(data, 'base64'))
  }
  const transitionMeasure = () => evaluate(`(()=>{const track=document.querySelector('.mars-track');const rocket=document.querySelector('[data-scene="rocket"]');const door=document.querySelector('[data-scene="door"]');const cabin=document.querySelector('[data-scene="cabin"]');const stage=document.querySelector('.mars-stage');const rect=track?.getBoundingClientRect();return {track:!!track,rocket:!!rocket,doorTransform:door?.style.transform,cabinOpacity:cabin?getComputedStyle(cabin).opacity:null,exteriorOpacity:getComputedStyle(document.querySelector('[data-scene="exterior"]')).opacity,scrollY,trackTop:rect?.top+scrollY,trackHeight:track?.offsetHeight,viewport:innerHeight,terrain:[...document.querySelectorAll('[data-terrain]')].map(x=>x.complete&&x.naturalWidth>0),siteTransform:document.querySelector('[data-scene="site-camera"]')?.style.transform,stage:!!stage}})()`)

  for (const [viewport, width, height, mobile] of [['reference', 1918, 904, false], ['desktop', 1440, 900, false], ['tablet', 768, 1024, false], ['mobile', 390, 844, true]]) {
    await navigateTeam(width, height, mobile)
    if (viewport !== 'tablet') {
      const transitionStates = []
      const points = [['landing', 0], ['airlock', 0.58], ['approach', 0.78], ['handoff', 0.95]]
      for (const [label, progress] of points) {
        const initial = await transitionMeasure()
        const distance = Math.max(0, initial.trackHeight - initial.viewport)
        await evaluate(`window.scrollTo({top:${initial.trackTop + distance * progress},behavior:'instant'})`)
        await wait(700)
        const state = await transitionMeasure()
        await screenshot(`transition-${viewport}-${label}`)
        transitionStates.push({ label, ...state })
        check(state.track && state.rocket && state.doorTransform, `${viewport} ${label}: rocket gateway elements present`)
        check(state.terrain.every(Boolean), `${viewport} ${label}: terrain assets loaded`)
      }
      check(transitionStates[0].cabinOpacity === '0', `${viewport}: landing begins outside the cabin`)
      check(transitionStates[1].doorTransform !== transitionStates[0].doorTransform, `${viewport}: airlock door animates during approach`)
      check(transitionStates[3].cabinOpacity !== '0', `${viewport}: cabin handoff appears after the airlock`) 
      check(transitionStates[3].exteriorOpacity !== '1', `${viewport}: exterior hands off to cabin at gateway end`)
      console.log(`${viewport} transition`, JSON.stringify(transitionStates))
    }
    for (const id of ['core', 'cloud', 'app']) {
      if (viewport === 'mobile') {
        await scrollToChapter(id, 0.08)
        await screenshot(`${id}-mobile-entry`)
      }
      const state = await scrollToChapter(id, 0.84)
      await screenshot(`${id}-${viewport}`)
      console.log(viewport, id, JSON.stringify(state))
      check(state.scrollWidth <= state.width, `${viewport} ${id}: no horizontal overflow`)
      check(state.people.length === (id === 'core' ? 6 : 3), `${viewport} ${id}: expected member count`)
      check(state.images.every((image) => image.ok), `${viewport} ${id}: all portrait images loaded`)
      check(state.people.every((person) => Number(person.opacity) > .96), `${viewport} ${id}: completed composition visible`)
    }
    const reveal = await scrollToChapter('core', 0.4)
    const president = reveal.people.find((person) => person.id === 'aditya-katare')
    const vice = reveal.people.find((person) => person.id === 'aryan-khade')
    const supporting = reveal.people.filter((person) => !['aditya-katare', 'aryan-khade'].includes(person.id))
    check(Number(president.opacity) >= Number(vice.opacity), `${viewport}: President leads Core reveal`)
    check(supporting.some((person) => Number(person.opacity) < .8), `${viewport}: Core reveal remains staggered`)
    await scrollToChapter('core', 0.9)
    const reverse = await scrollToChapter('core', 0.4)
    check(reverse.scrollWidth <= reverse.width, `${viewport}: reverse scroll remains within viewport`)
  }

  await navigateTeam(390, 844, true, true)
  const reduced = await chapterMeasure('core')
  check(reduced.people.every((person) => Number(person.opacity) === 1), 'Reduced motion shows all Core members')
  await screenshot('core-mobile-reduced-motion')
  check(errors.length === 0, `No browser runtime errors (${errors.length})`)
  writeFileSync(join(outputDir, 'visual-check-results.json'), JSON.stringify({ checks, runtimeErrors: errors }, null, 2))
  console.log(JSON.stringify({ checks, runtimeErrors: errors, outputDir }, null, 2))
} finally {
  ws?.close()
  child.kill()
}
