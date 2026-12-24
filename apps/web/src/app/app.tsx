import { BrowserRouter } from 'react-router';

import { AppRoutes } from './router/app-routes';

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
