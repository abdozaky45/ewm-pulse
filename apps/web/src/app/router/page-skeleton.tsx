import { t } from '@/shared/i18n';
import { Skeleton } from '@/shared/ui/skeleton';

export function PageSkeleton() {
  return (
    <div role="status" aria-label={t('page.loading')} className="space-y-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-40" />
    </div>
  );
}
