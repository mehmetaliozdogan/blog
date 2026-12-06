// Site override of toha v4.17.0 assets/scripts/sections/projects.js.
//
// The theme lays out the project cards with Filterizr's "sameWidth" layout, which puts card i
// in column i % columns. The cards have different heights, so one column ends far below the
// others and leaves a large gap under the short ones. This version keeps the theme's markup
// and filter buttons, and places every visible card in the column that is currently shortest
// (masonry). It re-lays out whenever a card changes size (web font or logo loaded, window
// resized), so cards never overlap.
import { insertScript } from '../core'

const DURATION = 400 // ms
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const matchesFilter = (item, filter) =>
  filter === 'all' ||
  (item.dataset.category || '')
    .split(',')
    .map((c) => c.trim())
    .includes(filter)

const setupProjectGrid = (container) => {
  const sectionId = container.getAttribute('data-section')
  const holder = document.getElementById(`project-card-holder-${sectionId}`)
  if (!holder || holder.children.length === 0) return

  const items = Array.from(holder.querySelectorAll('.filtr-item'))
  const buttons = Array.from(
    document.querySelectorAll(`.project-filtr-control[data-section="${sectionId}"]`)
  )
  let filter = 'all'
  let animate = false // no animation for the first placement
  let frame = 0

  holder.style.position = 'relative'
  items.forEach((item) => {
    item.style.position = 'absolute'
    item.style.top = '0'
    item.style.left = '0'
  })

  const layout = () => {
    frame = 0
    const visible = items.filter((item) => matchesFilter(item, filter))
    const width = holder.clientWidth
    const itemWidth = (visible[0] || items[0]).offsetWidth || width
    const columns = Math.max(1, Math.round(width / itemWidth))
    const columnWidth = width / columns
    const heights = new Array(columns).fill(0)

    items.forEach((item) => {
      const shown = visible.includes(item)
      let transform = item.dataset.lastTransform || 'translate(0px, 0px)'
      if (shown) {
        const col = heights.indexOf(Math.min(...heights))
        transform = `translate(${col * columnWidth}px, ${heights[col]}px)`
        heights[col] += item.offsetHeight
        item.dataset.lastTransform = transform
      }
      const duration = animate && !reduceMotion ? DURATION : 0
      item.style.transition =
        `transform ${duration}ms ease-out, opacity ${duration}ms ease-out, ` +
        `visibility 0s linear ${shown ? 0 : duration}ms`
      item.style.transform = shown ? transform : `${transform} scale(0.5)`
      item.style.opacity = shown ? '1' : '0'
      item.style.visibility = shown ? 'visible' : 'hidden'
      item.setAttribute('aria-hidden', shown ? 'false' : 'true')
    })
    holder.style.height = `${Math.max(...heights)}px`
  }

  const scheduleLayout = () => {
    if (!frame) frame = window.requestAnimationFrame(layout)
  }

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      filter = button.getAttribute('data-filter') || 'all'
      buttons.forEach((b) => {
        b.classList.toggle('active', b === button)
        b.setAttribute('aria-pressed', b === button ? 'true' : 'false')
      })
      animate = true
      layout()
    })
  })
  buttons.forEach((b) => {
    const active = (b.getAttribute('data-filter') || 'all') === filter
    b.classList.toggle('active', active)
    b.setAttribute('aria-pressed', active ? 'true' : 'false')
  })

  layout()
  // Card heights change when the web font and logos arrive and when the width changes.
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(scheduleLayout)
    items.forEach((item) => observer.observe(item))
  }
  window.addEventListener('resize', scheduleLayout)
  window.addEventListener('load', scheduleLayout)
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleLayout)
  // Animate filtering only, not the cards settling in while the page loads.
  window.addEventListener('load', () => {
    animate = true
  })
}

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.filtr-projects').forEach(setupProjectGrid)

  // GitHub star buttons, only when a project links a repository.
  if (document.querySelector('.github-button')) {
    insertScript('github-buttons', 'https://buttons.github.io/buttons.js')
  }
})
