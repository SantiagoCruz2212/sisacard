import { useTranslation } from 'react-i18next';

/** Logo barajando sin parar, para las cargas de pantalla completa. */
export function Loader() {
  const { t } = useTranslation();
  return (
    <div role="status" className="grid min-h-[60vh] place-items-center">
      <div className="flex flex-col items-center gap-3">
        <img src="/logo-loading.svg" width={96} height={96} alt="" aria-hidden />
        <span className="text-sm text-muted">{t('common.loading')}</span>
      </div>
    </div>
  );
}
