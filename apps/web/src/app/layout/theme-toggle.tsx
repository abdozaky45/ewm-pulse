import { MoonIcon, SunIcon } from 'lucide-react';

import { useTheme } from '@/shared/hooks/use-theme';
import { t } from '@/shared/i18n';
import { Button } from '@/shared/ui/button';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t(isDark ? 'app.useLightTheme' : 'app.useDarkTheme')}
      onClick={toggleTheme}
    >
      {isDark ? <SunIcon /> : <MoonIcon />}
    </Button>
  );
}
