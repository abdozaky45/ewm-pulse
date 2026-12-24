import {
  LayoutDashboardIcon,
  ListChecksIcon,
  type LucideIcon,
  RefreshCwIcon,
  TruckIcon,
  WarehouseIcon,
} from 'lucide-react';
import type { ComponentType } from 'react';

import { lazyPage } from './lazy-page';

export interface Page {
  readonly path: string;
  /** Shown in the sidebar. */
  readonly label: string;
  readonly icon: LucideIcon;
  readonly Component: ComponentType;
}

/** The build removes the code of this page, because it can only be reached in development. */
export const ChartShowcasePage = import.meta.env.DEV
  ? lazyPage(async () => (await import('../showcase/charts-page')).ChartsPage)
  : undefined;

/** The pages in the sidebar, in its order. The router and the sidebar both read this list. */
export const pages: readonly Page[] = [
  {
    path: '/',
    label: 'Overview',
    icon: LayoutDashboardIcon,
    Component: lazyPage(async () => (await import('@/features/overview')).OverviewPage),
  },
  {
    path: '/warehouse-tasks',
    label: 'Warehouse Tasks',
    icon: ListChecksIcon,
    Component: lazyPage(
      async () => (await import('@/features/warehouse-tasks')).WarehouseTasksPage,
    ),
  },
  {
    path: '/stock',
    label: 'Stock & Bins',
    icon: WarehouseIcon,
    Component: lazyPage(async () => (await import('@/features/stock')).StockPage),
  },
  {
    path: '/deliveries',
    label: 'Deliveries',
    icon: TruckIcon,
    Component: lazyPage(async () => (await import('@/features/deliveries')).DeliveriesPage),
  },
  {
    path: '/sync',
    label: 'Sync',
    icon: RefreshCwIcon,
    Component: lazyPage(async () => (await import('@/features/sync')).SyncPage),
  },
];
