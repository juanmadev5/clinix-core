import { useState } from 'react'
import type { ComponentPropsWithRef } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { IconButton, TextInput } from '../../../shared/ui'

type PasswordInputProps = Omit<ComponentPropsWithRef<'input'>, 'type'>

/** A password field with its own show/hide toggle laid over its end - each instance keeps its own
 * visibility, so revealing the new password never reveals the current one. Wires into a
 * surrounding `Field` exactly like `TextInput`. */
export function PasswordInput(inputProps: PasswordInputProps) {
  const { t } = useTranslation()
  const [isVisible, setIsVisible] = useState(false)

  let inputType = 'password'
  let toggleLabel = t('auth.passwordInput.show')
  let ToggleIcon = Eye
  if (isVisible) {
    inputType = 'text'
    toggleLabel = t('auth.passwordInput.hide')
    ToggleIcon = EyeOff
  }

  return (
    <div className="relative flex">
      <TextInput type={inputType} className="flex-1 pr-12" {...inputProps} />
      <IconButton
        icon={ToggleIcon}
        label={toggleLabel}
        aria-pressed={isVisible}
        onClick={() => setIsVisible((wasVisible) => !wasVisible)}
        size="sm"
        className="absolute top-1/2 right-1 -translate-y-1/2"
      />
    </div>
  )
}
