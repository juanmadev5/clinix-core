import { useEffect, useId, useRef, useState } from 'react'
import type { FocusEvent } from 'react'
import { ChevronDown, KeyRound, LogOut } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ChangePasswordDialog } from '../features/auth/components/ChangePasswordDialog'
import type { AuthenticatedUser } from '../features/auth/types/auth.types'
import { getRoleLabel } from '../features/users/roleLabels'
import { joinClassNames } from '../shared/ui'
import { FOCUS_RING_CLASS_NAME } from '../shared/ui/interactionStyles'

interface UserMenuProps {
  user: AuthenticatedUser
  onLogout: () => void
}

const MENU_ITEM_CLASS_NAME = joinClassNames(
  'flex h-10 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-text transition-colors hover:bg-surface-muted',
  FOCUS_RING_CLASS_NAME,
)

/**
 * The signed-in account's disclosure menu (email, role, change password, log out). A disclosure rather than an ARIA
 * `menu`: its content mixes plain text with a button, which `menu` semantics don't allow. Closes on
 * Esc (returning focus to its trigger), on a click outside it, and when focus leaves it. "Change
 * password" closes the menu and opens its dialog outside the menu's own container, so the menu's
 * outside-click/blur handling never interferes with the dialog.
 */
export function UserMenu({ user, onLogout }: UserMenuProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const avatarInitial = user.email.charAt(0).toUpperCase()

  useEffect(() => {
    if (!isOpen) {
      return
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) {
      setIsOpen(false)
    }
  }

  const openChangePassword = () => {
    setIsOpen(false)
    setIsChangePasswordOpen(true)
  }

  return (
    <>
      <div ref={containerRef} className="relative" onBlur={handleBlur}>
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen((wasOpen) => !wasOpen)}
          className={joinClassNames(
            'flex h-10 items-center gap-2 rounded-md px-1 text-sm text-text transition-colors hover:bg-surface-muted md:pr-2',
            FOCUS_RING_CLASS_NAME,
          )}
        >
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-sm font-semibold text-primary"
          >
            {avatarInitial}
          </span>
          <span className="sr-only">{t('userMenu.label')}</span>
          <span className="hidden max-w-48 truncate font-medium md:inline">{user.email}</span>
          <ChevronDown aria-hidden="true" className="hidden size-4 text-text-muted md:block" />
        </button>

        {isOpen && (
          <div
            id={panelId}
            className="absolute top-full right-0 z-40 mt-2 w-72 max-w-screen rounded-lg border border-border bg-surface p-1 shadow-floating"
          >
            <div className="flex flex-col gap-0.5 px-3 py-2.5">
              <p className="text-xs font-medium text-text-muted">{t('userMenu.signedInAs')}</p>
              <p className="truncate text-sm font-semibold text-text">{user.email}</p>
              <p className="text-sm text-text-muted">{getRoleLabel(t, user.role)}</p>
            </div>
            <div className="my-1 border-t border-border" />
            <button type="button" onClick={openChangePassword} className={MENU_ITEM_CLASS_NAME}>
              <KeyRound aria-hidden="true" className="size-4 text-text-muted" />
              {t('userMenu.changePassword')}
            </button>
            <button type="button" onClick={onLogout} className={MENU_ITEM_CLASS_NAME}>
              <LogOut aria-hidden="true" className="size-4 text-text-muted" />
              {t('auth.logout')}
            </button>
          </div>
        )}
      </div>
      <ChangePasswordDialog isOpen={isChangePasswordOpen} onClose={() => setIsChangePasswordOpen(false)} />
    </>
  )
}
