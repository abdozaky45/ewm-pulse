import { Link } from 'react-router';

import { Button } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';

export function NotFoundPage() {
  return (
    <>
      <PageHeader
        title="Page not found"
        description="This address does not exist. The page may have moved, or the link may be wrong."
      />
      <Button asChild>
        <Link to="/">Go to the overview</Link>
      </Button>
    </>
  );
}
