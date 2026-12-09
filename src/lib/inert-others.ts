// Hide-others for modal layers: makes everything outside `keep` inert, so Tab,
// the pointer and screen readers only reach what's inside it (aria-modal alone
// is unevenly supported). It walks from `keep` up to <body> and marks every
// other child at each level. Elements that mount beside that path later, such
// as BackToTop appearing on scroll, are marked as they arrive.
//
// Returns a release function that undoes only what this call changed, so an
// element that was already inert stays inert. Calling it twice is safe.
// Release before moving focus back to the page: a browser ignores focus() on
// an inert element.
export function inertOthers(keep: Element): () => void {
  const changed: HTMLElement[] = []
  const markInert = (node: Node) => {
    // contains(): an ancestor of `keep` that React moves is re-added here,
    // and must stay interactive.
    if (!(node instanceof HTMLElement) || node.inert || node.contains(keep)) return
    node.inert = true
    changed.push(node)
  }

  const observer = new MutationObserver((records) => {
    for (const record of records) record.addedNodes.forEach(markInert)
  })
  let node: Element = keep
  let parent = node.parentElement
  while (parent && node !== document.body) {
    for (const sibling of parent.children) {
      if (sibling !== node) markInert(sibling)
    }
    observer.observe(parent, { childList: true })
    node = parent
    parent = node.parentElement
  }

  return () => {
    observer.disconnect()
    for (const el of changed.splice(0)) el.inert = false
  }
}
