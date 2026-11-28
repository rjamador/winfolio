import './styles/index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing the root element for Winfolio')

// The same localized HTML is available as a reading view with JavaScript on.
const reading = new URLSearchParams(window.location.search).get('view') === 'read'
const documentPage = root.querySelector('.portfolio-document')
if (reading && documentPage) {
  for (const link of documentPage.querySelectorAll<HTMLAnchorElement>(
    'a[href^="/"]:not([data-open-desktop])',
  )) {
    const url = new URL(link.href)
    url.searchParams.set('view', 'read')
    link.href = url.href
  }
} else {
  const { mountDesktop } = await import('./desktop')
  mountDesktop(root)
}
