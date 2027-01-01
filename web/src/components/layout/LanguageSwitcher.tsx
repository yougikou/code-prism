import { useTranslation } from 'react-i18next';
import { Languages, Check } from 'lucide-react';
import { Dropdown } from '@/components/ui/dropdown';

const languages = [
  { code: 'en', labelKey: 'language.en' },
  { code: 'zh-CN', labelKey: 'language.zh-CN' },
  { code: 'ja', labelKey: 'language.ja' },
];

export const LanguageSwitcher: React.FC = () => {
  const { i18n, t } = useTranslation();
  const current = languages.find(l => l.code === i18n.language) ?? languages[0];

  return (
    <Dropdown
      align="right"
      label={t('header.language')}
      triggerClassName="flex items-center gap-1.5 h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-sm text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
      trigger={() => (
        <>
          <Languages className="w-4 h-4" />
          <span className="hidden xl:inline">{t(current.labelKey)}</span>
        </>
      )}
    >
      {close => languages.map(lang => (
        <button
          key={lang.code}
          role="menuitemradio"
          aria-checked={i18n.language === lang.code}
          onClick={() => { i18n.changeLanguage(lang.code); close(); }}
          className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-sm text-left hover:bg-slate-100 dark:hover:bg-slate-700 ${
            i18n.language === lang.code ? 'text-sky-600 dark:text-sky-400' : 'text-slate-700 dark:text-slate-100'
          }`}
        >
          {t(lang.labelKey)}
          {i18n.language === lang.code && <Check className="w-4 h-4" />}
        </button>
      ))}
    </Dropdown>
  );
};
