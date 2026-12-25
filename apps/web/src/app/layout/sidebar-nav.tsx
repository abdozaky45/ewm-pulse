import { cn } from 'cn';
import { NavLink } from 'react-router';

import { useFilterSearch } from '@/features/filters';
import { t } from '@/shared/i18n';

import { pages } from '../router/pages';

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const search = useFilterSearch();

  return (
    <nav aria-label={t('app.navigation')}>
      <ul className="space-y-1">
        {pages.map(({ path, title, icon: Icon }) => (
          <li key={path}>
            <NavLink
              to={{ pathname: path, search }}
              end={path === '/'}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:ring-ring flex items-center gap-3 rounded-md px-3 py-2 text-sm outline-none focus-visible:ring-2',
                  isActive && 'bg-accent text-accent-foreground font-medium',
                )
              }
            >
              <Icon aria-hidden className="size-4 shrink-0" />
              {t(title)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
