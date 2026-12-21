import { createI18n } from 'vue-i18n'
import en from '@/locales/en.json'

export type SupportedLocale = 'en' | 'de'

const messages: Partial<Record<SupportedLocale, typeof en>> = { en }

export function normalizeLocale(
  input: string | null | undefined,
): SupportedLocale {
  const language = String(input ?? '').trim().toLowerCase()

  if(language.startsWith('de')) return 'de'
  if(language.startsWith('en')) return 'en'

  return 'en'
}

export const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages,
})

let requestedLocale: SupportedLocale = 'en'

function activateLocale(locale: SupportedLocale) {
  i18n.global.locale.value = locale
  document.documentElement.lang = locale
}

export function setI18nLanguage(
  language: string | null | undefined,
): SupportedLocale {
  const locale = normalizeLocale(language)
  requestedLocale = locale

  if (i18n.global.availableLocales.includes(locale)) {
    activateLocale(locale)
  } else {
    void import('@/locales/de.json').then(({ default: messages }) => {
      i18n.global.setLocaleMessage('de', messages)

      if (requestedLocale === 'de') {
        activateLocale('de')
      }
    }).catch((error: unknown) => {
      console.error('Failed to load German translations', error)
    })
  }

  return locale
}

// Compatibility alias. This intentionally does NOT inspect navigator/browser locale.
export function setI18nLanguageFromConfig(
  language: string | null | undefined,
): SupportedLocale {
  return setI18nLanguage(language)
}

export default i18n
