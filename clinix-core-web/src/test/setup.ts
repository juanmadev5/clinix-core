import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import '../shared/i18n/i18n'

// globals: false (see vite.config.ts) means Testing Library's automatic per-test cleanup never
// registers on its own - without this, DOM nodes from one test's render() leak into the next.
afterEach(cleanup)
