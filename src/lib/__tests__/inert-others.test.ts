// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest'
import { inertOthers } from '@/lib/inert-others'

// jsdom doesn't implement inert, so `inert` is a plain property here: what's
// under test is which elements get it, and that release undoes only those.

afterEach(() => { document.body.replaceChildren() })

function setup() {
  document.body.innerHTML = `
    <a id="skip" href="#main">Skip</a>
    <main id="main">
      <nav id="nav"><a href="/">Home</a></nav>
      <div id="layer"><div id="dialog"><button id="inside">Close</button></div><p id="beside"></p></div>
    </main>
    <footer id="footer"></footer>`
  return (id: string) => document.getElementById(id) as HTMLElement
}

// MutationObserver callbacks run as microtasks.
const flushMutations = () => new Promise((resolve) => setTimeout(resolve))

describe('inertOthers', () => {
  it('makes every other element on the way up to <body> inert, and nothing on the path', () => {
    const $ = setup()
    inertOthers($('dialog'))
    for (const id of ['skip', 'nav', 'beside', 'footer']) expect($(id).inert).toBe(true)
    for (const id of ['dialog', 'inside', 'layer', 'main']) expect($(id).inert).toBeFalsy()
  })

  it('makes elements that mount beside the path later inert, but never the path itself', async () => {
    const $ = setup()
    inertOthers($('dialog'))
    const late = $('main').appendChild(document.createElement('button'))
    const portal = document.body.appendChild(document.createElement('div'))
    // Moving the dialog's own container re-adds it: it must stay interactive.
    $('main').prepend($('layer'))
    await flushMutations()
    expect(late.inert).toBe(true)
    expect(portal.inert).toBe(true)
    expect($('layer').inert).toBeFalsy()
  })

  it('undoes only its own changes on release, can be called twice, and stops watching', async () => {
    const $ = setup()
    $('footer').inert = true // inert before: must stay inert
    const release = inertOthers($('dialog'))
    release()
    release()
    for (const id of ['skip', 'nav', 'beside']) expect($(id).inert).toBe(false)
    expect($('footer').inert).toBe(true)
    const late = $('main').appendChild(document.createElement('button'))
    await flushMutations()
    expect(late.inert).toBeFalsy()
  })
})
