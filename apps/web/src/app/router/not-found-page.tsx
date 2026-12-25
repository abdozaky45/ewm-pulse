import { Link } from 'react-router';

import { useFilterSearch } from '@/features/filters';
import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';

export function NotFoundPage() {
  const search = useFilterSearch();

  return (
    <>
      <PageHeader
        title="Page not found"
        description="This address does not exist. The page may have moved, or the link may be wrong."
      />
      <Button asChild>
        <Link to={{ pathname: '/', search }}>Go to the overview</Link>
      </Button>
    </>
  );
}
