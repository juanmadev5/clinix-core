import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import i18n, { changeLanguage, DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY } from './i18n'
import { LanguageSwitcher } from './LanguageSwitcher'

describe('LanguageSwitcher', () => {
  afterEach(() => {
    changeLanguage(DEFAULT_LANGUAGE)
    localStorage.removeItem(LANGUAGE_STORAGE_KEY)
  })

  describe('given the default language is active', () => {
    it('then its option is marked pressed and the other one is not', () => {
      // When
      render(<LanguageSwitcher />)

      // Then
      expect(screen.getByRole('button', { name: 'Español' })).toHaveAttribute('aria-pressed', 'true')
      expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'false')
    })
  })

  describe('when English is chosen', () => {
    it('then the UI switches language, remembers the choice, and updates the document language', async () => {
      // Given
      render(<LanguageSwitcher />)
      const user = userEvent.setup()

      // When
      await user.click(screen.getByRole('button', { name: 'English' }))

      // Then
      expect(i18n.language).toBe('en')
      expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
      expect(document.documentElement).toHaveAttribute('lang', 'en')
      expect(screen.getByRole('group', { name: 'Language' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true')
    })
  })
})
