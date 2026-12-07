// Load the research atlas only when its project reaches the viewport, and keep
// the study in the portfolio's natural scroll flow on desktop and mobile.
const frame = document.querySelector('[data-switch-study]')
if (frame) {
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== frame.contentWindow) return
    if (event.data?.type !== 'switch-study-height' || !Number.isFinite(event.data.height)) return
    frame.style.height = `${Math.max(600, Math.min(4000, Math.ceil(event.data.height) + 2))}px`
  })
  const load = () => { frame.src = frame.dataset.src }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      load()
      observer.disconnect()
    })
    observer.observe(frame)
  } else load()
}
