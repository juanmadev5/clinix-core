import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MedicConfigurationPage } from './MedicConfigurationPage'

const {
  useAuthMock,
  useMedicOptionsMock,
  useMedicScheduleMock,
  useMedicSpecialtyEnablementsMock,
  useAvailableSpecialtiesMock,
  useMedicConsultingRoomNumberMock,
} = vi.hoisted(() => ({
  useMedicConsultingRoomNumberMock: vi.fn(),
  useAuthMock: vi.fn(),
  useMedicOptionsMock: vi.fn(),
  useMedicScheduleMock: vi.fn(),
  useMedicSpecialtyEnablementsMock: vi.fn(),
  useAvailableSpecialtiesMock: vi.fn(),
}))

vi.mock('../../auth/hooks/useAuth', () => ({ useAuth: useAuthMock }))
vi.mock('../hooks/useMedicOptions', () => ({ useMedicOptions: useMedicOptionsMock }))
vi.mock('../hooks/useMedicSchedule', () => ({ useMedicSchedule: useMedicScheduleMock }))
vi.mock('../hooks/useMedicSpecialtyEnablements', () => ({
  useMedicSpecialtyEnablements: useMedicSpecialtyEnablementsMock,
}))
vi.mock('../hooks/useAvailableSpecialties', () => ({ useAvailableSpecialties: useAvailableSpecialtiesMock }))
vi.mock('../hooks/useMedicConsultingRoomNumber', () => ({
  useMedicConsultingRoomNumber: useMedicConsultingRoomNumberMock,
}))

function mockDependentHooks() {
  useMedicOptionsMock.mockReturnValue({
    medics: [{ id: 'medic-1', firstName: 'Ada', lastName: 'Lovelace' }],
    isLoading: false,
    loadError: null,
  })
  useMedicScheduleMock.mockReturnValue({
    blocks: [],
    isLoading: false,
    loadError: null,
    saveSchedule: vi.fn(),
    isSaving: false,
    saveError: null,
  })
  useMedicSpecialtyEnablementsMock.mockReturnValue({
    enablements: [],
    isLoading: false,
    loadError: null,
    saveEnablements: vi.fn(),
    isSaving: false,
    saveError: null,
  })
  useAvailableSpecialtiesMock.mockReturnValue({ specialties: [], isLoading: false, loadError: null })
  useMedicConsultingRoomNumberMock.mockReturnValue({
    consultingRoomNumber: 12,
    isLoading: false,
    loadError: null,
    saveConsultingRoomNumber: vi.fn(),
    isSaving: false,
    saveError: null,
  })
}

describe('MedicConfigurationPage', () => {
  beforeEach(() => {
    useAuthMock.mockReset()
    useMedicOptionsMock.mockReset()
    useMedicScheduleMock.mockReset()
    useMedicSpecialtyEnablementsMock.mockReset()
    useAvailableSpecialtiesMock.mockReset()
    useMedicConsultingRoomNumberMock.mockReset()
    mockDependentHooks()
  })

  describe('given the signed-in user is an admin', () => {
    it('then it shows the médico picker, and the editors stay hidden until a médico is picked', () => {
      // Given
      useAuthMock.mockReturnValue({ user: { id: 'admin-1', email: 'admin1@clinixcore.test', role: 'Admin' } })

      // When
      render(<MedicConfigurationPage />)

      // Then
      expect(screen.getByLabelText(/médico/i)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /guardar horario/i })).not.toBeInTheDocument()
    })
  })

  describe('given the signed-in user is a medic', () => {
    it('then it hides the médico picker and shows the editors directly, scoped to their own account', () => {
      // Given
      useAuthMock.mockReturnValue({ user: { id: 'medic-1', email: 'medic1@clinixcore.test', role: 'Medic' } })

      // When
      render(<MedicConfigurationPage />)

      // Then
      expect(screen.queryByLabelText(/^médico$/i)).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: /guardar horario/i })).toBeInTheDocument()
      expect(useMedicScheduleMock).toHaveBeenCalledWith('medic-1')
    })

    it('then it shows the consulting room section with the current number and a clear action', () => {
      // Given
      useAuthMock.mockReturnValue({ user: { id: 'medic-1', email: 'medic1@clinixcore.test', role: 'Medic' } })

      // When
      render(<MedicConfigurationPage />)

      // Then
      expect(screen.getByRole('heading', { name: /consultorio/i })).toBeInTheDocument()
      expect(screen.getByText('Consultorio 12')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /quitar consultorio/i })).toBeInTheDocument()
      expect(useMedicConsultingRoomNumberMock).toHaveBeenCalledWith('medic-1')
    })
  })
})
