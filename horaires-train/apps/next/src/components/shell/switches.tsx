'use client';
import { PoadIcon } from '@poadio/ui-react';
import { useTheme } from '@/core/theme';
import { useI18n } from '@/i18n/client';

/** Bascule clair / sombre */
export function ThemeSwitch() {
  const theme = useTheme();
  const { t } = useI18n();
  return (
    <div className="theme-switch" role="group" aria-label={t('common.theme')}>
      <button type="button" className={theme.dark ? '' : 'is-on'} aria-label={t('common.themeLight')} aria-pressed={!theme.dark} onClick={() => theme.set(false)}>
        <PoadIcon name="sun" size={14} />
      </button>
      <button type="button" className={theme.dark ? 'is-on' : ''} aria-label={t('common.themeDark')} aria-pressed={theme.dark} onClick={() => theme.set(true)}>
        <PoadIcon name="moon" size={14} />
      </button>
    </div>
  );
}
