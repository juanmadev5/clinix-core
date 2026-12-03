import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Tabs } from './Tabs'

type ExampleTab = 'notes' | 'prescriptions' | 'attachments'

const TAB_ITEMS = [
  { value: 'notes', label: 'Notes' },
  { value: 'prescriptions', label: 'Prescriptions' },
  { value: 'attachments', label: 'Attachments' },
] as const

function TabsHarness() {
  const [activeTab, setActiveTab] = useState<ExampleTab>('notes')
  return (
    <Tabs label="Clinical record" idPrefix="example" items={TAB_ITEMS} activeValue={activeTab} onActiveValueChange={setActiveTab}>
      <p>{`panel:${activeTab}`}</p>
    </Tabs>
  )
}

describe('Tabs', () => {
  describe('given the tabs render', () => {
    it('then only the active tab is in the Tab order and the panel is labelled by it', () => {
      // When
      render(<TabsHarness />)

      // Then
      expect(screen.getByRole('tablist', { name: 'Clinical record' })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: 'Notes' })).toHaveAttribute('tabindex', '0')
      expect(screen.getByRole('tab', { name: 'Prescriptions' })).toHaveAttribute('tabindex', '-1')
      expect(screen.getByRole('tabpanel', { name: 'Notes' })).toHaveTextContent('panel:notes')
    })
  })

  describe('given focus is on the active tab', () => {
    describe('when ArrowRight is pressed', () => {
      it('then focus moves to the next tab without activating it', async () => {
        // Given
        render(<TabsHarness />)
        const user = userEvent.setup()
        screen.getByRole('tab', { name: 'Notes' }).focus()

        // When
        await user.keyboard('{ArrowRight}')

        // Then
        expect(screen.getByRole('tab', { name: 'Prescriptions' })).toHaveFocus()
        expect(screen.getByRole('tab', { name: 'Notes' })).toHaveAttribute('aria-selected', 'true')
        expect(screen.getByRole('tabpanel')).toHaveTextContent('panel:notes')
      })
    })

    describe('when ArrowLeft is pressed on the first tab', () => {
      it('then focus wraps around to the last tab', async () => {
        // Given
        render(<TabsHarness />)
        const user = userEvent.setup()
        screen.getByRole('tab', { name: 'Notes' }).focus()

        // When
        await user.keyboard('{ArrowLeft}')

        // Then
        expect(screen.getByRole('tab', { name: 'Attachments' })).toHaveFocus()
      })
    })

    describe('when End and then Home are pressed', () => {
      it('then focus jumps to the last tab and back to the first', async () => {
        // Given
        render(<TabsHarness />)
        const user = userEvent.setup()
        screen.getByRole('tab', { name: 'Notes' }).focus()

        // When / Then
        await user.keyboard('{End}')
        expect(screen.getByRole('tab', { name: 'Attachments' })).toHaveFocus()
        await user.keyboard('{Home}')
        expect(screen.getByRole('tab', { name: 'Notes' })).toHaveFocus()
      })
    })
  })

  describe('given focus was moved to another tab', () => {
    describe('when Enter is pressed', () => {
      it('then that tab becomes active, selected and the only one in the Tab order', async () => {
        // Given
        render(<TabsHarness />)
        const user = userEvent.setup()
        screen.getByRole('tab', { name: 'Notes' }).focus()
        await user.keyboard('{ArrowRight}')

        // When
        await user.keyboard('{Enter}')

        // Then
        const prescriptionsTab = screen.getByRole('tab', { name: 'Prescriptions' })
        expect(prescriptionsTab).toHaveAttribute('aria-selected', 'true')
        expect(prescriptionsTab).toHaveAttribute('tabindex', '0')
        expect(screen.getByRole('tab', { name: 'Notes' })).toHaveAttribute('tabindex', '-1')
        expect(screen.getByRole('tabpanel', { name: 'Prescriptions' })).toHaveTextContent('panel:prescriptions')
      })
    })
  })
})
