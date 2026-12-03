import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Field } from './Field'
import { TextInput } from './TextInput'

describe('Field', () => {
  describe('given a label only', () => {
    it('then the control is named by the label and carries no error or description wiring', () => {
      // When
      render(
        <Field label="Email">
          <TextInput type="email" />
        </Field>,
      )

      // Then
      const input = screen.getByLabelText('Email')
      expect(input).not.toHaveAttribute('aria-invalid')
      expect(input).not.toHaveAttribute('aria-describedby')
      expect(input).not.toHaveAttribute('aria-required')
    })
  })

  describe('given a hint and the required flag', () => {
    it('then the control is described by the hint and marked required, while its name stays the bare label', () => {
      // When
      render(
        <Field label="Document id" hint="As printed on the ID card." isRequired>
          <TextInput type="text" />
        </Field>,
      )

      // Then
      const input = screen.getByRole('textbox', { name: 'Document id' })
      expect(input).toHaveAccessibleDescription('As printed on the ID card.')
      expect(input).toHaveAttribute('aria-required', 'true')
    })
  })

  describe('given an error', () => {
    it('then the control is invalid, described by the error, and the error is announced', () => {
      // When
      render(
        <Field label="Phone" hint="Optional." error="Enter a valid phone number.">
          <TextInput type="tel" />
        </Field>,
      )

      // Then
      const input = screen.getByLabelText('Phone')
      expect(input).toHaveAttribute('aria-invalid', 'true')
      expect(input).toHaveAccessibleDescription('Optional. Enter a valid phone number.')
      expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid phone number.')
    })
  })
})
