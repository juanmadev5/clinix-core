import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import '../shared/i18n/i18n'

// globals: false (see vite.config.ts) means Testing Library's automatic per-test cleanup never
// registers on its own - without this, DOM nodes from one test's render() leak into the next.
afterEach(cleanup)

// jsdom implements the <dialog> element but not its showModal()/close() methods. These stand-ins
// cover exactly what the app relies on - the `open` attribute and the `close` event - not the
// browser's focus trap or top-layer rendering, which tests can't observe anyway. Skipped in the
// few Node-environment test files, which have no DOM at all.
function polyfillDialogElement(dialogPrototype: HTMLDialogElement) {
  if (typeof dialogPrototype.showModal !== 'function') {
    dialogPrototype.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '')
    }
  }
  if (typeof dialogPrototype.close !== 'function') {
    dialogPrototype.close = function close(this: HTMLDialogElement) {
      if (!this.hasAttribute('open')) {
        return
      }
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    }
  }
}

if (typeof HTMLDialogElement !== 'undefined') {
  polyfillDialogElement(HTMLDialogElement.prototype)
}
