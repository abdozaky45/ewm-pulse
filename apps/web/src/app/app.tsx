import { BrowserRouter } from 'react-router';

import { RootBoundary } from './errors/root-boundary';
import { AppProviders } from './providers/app-providers';
import { AppRoutes } from './router/app-routes';

export function App() {
  return (
    <RootBoundary>
      <AppProviders>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AppProviders>
    </RootBoundary>
  );
}
