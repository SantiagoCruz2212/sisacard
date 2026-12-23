import { Dices, Gift, LogOut, Store, Swords, Trophy, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router-dom';
import { useSession } from '@/shared/hooks/use-session';
import { useShopState } from '@/shared/hooks/use-shop-state';
import { Coins } from '@/shared/ui/coins';
import { Logo } from '@/shared/ui/logo';

/** Barra de navegación de la app (fuera de las salas). En pantallas chicas quedan solo los íconos. */
export function AppHeader() {
  const { t } = useTranslation();
  const { user, logout } = useSession();
  const { shop } = useShopState();
  const links = [
    { to: '/', icon: Swords, label: t('lobby.games') },
    { to: '/loot', icon: Gift, label: t('loot.title') },
    { to: '/slots', icon: Dices, label: t('slots.title') },
    { to: '/shop', icon: Store, label: t('lobby.shop') },
    { to: '/character', icon: UserRound, label: t('lobby.character') },
    { to: '/leaderboard', icon: Trophy, label: t('lobby.leaderboard') },
  ];

  return (
    <header className="border-b border-line bg-card">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
        <Link to="/" className="mr-2 flex items-center gap-2 font-semibold tracking-tight">
          <Logo />
          {t('common.appName')}
        </Link>
        <nav className="order-last flex w-full justify-between gap-1 md:order-none md:w-auto md:justify-start">
          {links.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end
              title={label}
              className={({ isActive }) =>
                `flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm transition-colors ${isActive ? 'bg-hover font-medium text-fg' : 'text-muted hover:text-fg'}`
              }
            >
              <Icon size={16} aria-hidden />
              <span className="sr-only md:not-sr-only">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 text-sm">
          <Link to="/shop" className="px-2 text-muted" title={`Nv. ${shop?.level ?? 0}`}>
            <Coins value={shop?.coins ?? 0} />
          </Link>
          <Link to="/profile" className="flex min-h-9 items-center rounded-lg px-2 font-medium hover:bg-hover">
            {user?.username}
          </Link>
          <button type="button" onClick={logout} title={t('common.logout')} aria-label={t('common.logout')} className="grid size-9 cursor-pointer place-items-center rounded-lg text-muted hover:bg-hover hover:text-fg">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
