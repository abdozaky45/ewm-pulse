import { Link } from 'react-router';

import { useFilterSearch } from '@/features/filters';
import { t } from '@/shared/i18n';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';

export function NotFoundPage() {
  const search = useFilterSearch();

  return (
    <>
      <PageHeader title={t('notFound.title')} description={t('notFound.description')} />
      <Button asChild>
        <Link to={{ pathname: '/', search }}>{t('notFound.toOverview')}</Link>
      </Button>
    </>
  );
}
