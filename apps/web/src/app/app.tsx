import { BrowserRouter } from 'react-router';

import { RootBoundary } from './errors/root-boundary';
import { AppRoutes } from './router/app-routes';

export function App() {
  return (
    <RootBoundary>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </RootBoundary>
  );
}
