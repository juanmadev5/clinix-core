import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { UserListFilters } from './UserListFilters'

describe('UserListFilters', () => {
  describe('given the signed-in role has no meaningful role-filter options (e.g. medic)', () => {
    it('then it hides the role filter but still shows the status filter', () => {
      // Given / When
      render(
        <UserListFilters
          roleOptions={[]}
          roleValue={undefined}
          onRoleChange={vi.fn()}
          isActiveValue={undefined}
          onIsActiveChange={vi.fn()}
        />,
      )

      // Then
      expect(screen.queryByLabelText(/filtrar por rol/i)).not.toBeInTheDocument()
      expect(screen.getByLabelText(/filtrar por estado/i)).toBeInTheDocument()
    })
  })

  describe('given the signed-in role has meaningful role-filter options (e.g. admin)', () => {
    it('then it offers exactly those roles', () => {
      // Given / When
      render(
        <UserListFilters
          roleOptions={['Admin', 'Medic']}
          roleValue={undefined}
          onRoleChange={vi.fn()}
          isActiveValue={undefined}
          onIsActiveChange={vi.fn()}
        />,
      )

      // Then
      const roleSelect = screen.getByLabelText(/filtrar por rol/i)
      const options = Array.from(roleSelect.querySelectorAll('option')).filter((option) => option.value !== '')
      expect(options.map((option) => option.getAttribute('value'))).toEqual(['Admin', 'Medic'])
    })
  })

  describe('given the acting user picks a role in the filter', () => {
    it('then it reports the selected role', async () => {
      // Given
      const onRoleChange = vi.fn()
      render(
        <UserListFilters
          roleOptions={['Admin', 'Medic']}
          roleValue={undefined}
          onRoleChange={onRoleChange}
          isActiveValue={undefined}
          onIsActiveChange={vi.fn()}
        />,
      )
      const user = userEvent.setup()

      // When
      await user.selectOptions(screen.getByLabelText(/filtrar por rol/i), 'Medic')

      // Then
      expect(onRoleChange).toHaveBeenCalledWith('Medic')
    })
  })

  describe('given the acting user picks the "inactive" status filter', () => {
    it('then it reports isActive as false', async () => {
      // Given
      const onIsActiveChange = vi.fn()
      render(
        <UserListFilters
          roleOptions={[]}
          roleValue={undefined}
          onRoleChange={vi.fn()}
          isActiveValue={undefined}
          onIsActiveChange={onIsActiveChange}
        />,
      )
      const user = userEvent.setup()

      // When
      await user.selectOptions(screen.getByLabelText(/filtrar por estado/i), 'inactive')

      // Then
      expect(onIsActiveChange).toHaveBeenCalledWith(false)
    })
  })
})
