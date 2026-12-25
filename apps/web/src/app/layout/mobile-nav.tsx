import { MenuIcon } from 'lucide-react';
import { useState } from 'react';

import { t } from '@/shared/i18n';
import { Button } from '@/shared/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/shared/ui/sheet';

import { SidebarNav } from './sidebar-nav';

/** The sidebar of small screens, behind a menu button. */
export function MobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t('app.openMenu')} className="md:hidden">
          <MenuIcon />
        </Button>
      </SheetTrigger>
      <SheetContent side="start">
        <SheetHeader>
          <SheetTitle>ewm-pulse</SheetTitle>
          <SheetDescription className="sr-only">{t('app.menuDescription')}</SheetDescription>
        </SheetHeader>
        <div className="px-3">
          <SidebarNav
            onNavigate={() => {
              setOpen(false);
            }}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
