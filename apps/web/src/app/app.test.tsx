import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

import { App } from './app';

it('renders', () => {
  render(<App />);

  expect(screen.getByRole('heading', { name: 'ewm-pulse' })).toBeInTheDocument();
});
