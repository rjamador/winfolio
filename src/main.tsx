import './styles/index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing the root element for Winfolio')

// The same localized HTML is available as a reading view with JavaScript on.
const reading = new URLSearchParams(window.location.search).get('view') === 'read'
if (!reading || !root.querySelector(':scope > .reader')) {
  try {
    const { mountDesktop } = await import('./desktop')
    mountDesktop(root)
  } catch (error) {
    delete document.documentElement.dataset.winfolioView
    throw error
  }
}
