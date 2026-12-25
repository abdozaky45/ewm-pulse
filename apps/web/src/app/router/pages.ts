import {
  LayoutDashboardIcon,
  ListChecksIcon,
  type LucideIcon,
  RefreshCwIcon,
  TruckIcon,
  WarehouseIcon,
} from 'lucide-react';
import type { ComponentType } from 'react';

import type { UnusedFilters } from '@/features/filters';
import type { MessageKey } from '@/shared/i18n';

import { lazyPage } from './lazy-page';

export interface Page {
  readonly path: string;
  /** In the sidebar and as the heading. */
  readonly title: Extract<MessageKey, `page.${string}`>;
  readonly icon: LucideIcon;
  /** The filters that change nothing on this page, and why. They are switched off there. */
  readonly unusedFilters?: UnusedFilters;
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
    title: 'page.overview',
    icon: LayoutDashboardIcon,
    Component: lazyPage(async () => (await import('@/features/overview')).OverviewPage),
  },
  {
    path: '/warehouse-tasks',
    title: 'page.warehouseTasks',
    icon: ListChecksIcon,
    Component: lazyPage(
      async () => (await import('@/features/warehouse-tasks')).WarehouseTasksPage,
    ),
  },
  {
    path: '/stock',
    title: 'page.stock',
    icon: WarehouseIcon,
    Component: lazyPage(async () => (await import('@/features/stock')).StockPage),
  },
  {
    path: '/deliveries',
    title: 'page.deliveries',
    icon: TruckIcon,
    unusedFilters: { range: 'unusedFilter.onlyNow' },
    Component: lazyPage(async () => (await import('@/features/deliveries')).DeliveriesPage),
  },
  {
    path: '/sync',
    title: 'page.sync',
    icon: RefreshCwIcon,
    unusedFilters: {
      warehouse: 'unusedFilter.syncAllWarehouses',
      range: 'unusedFilter.syncLast30Days',
    },
    Component: lazyPage(async () => (await import('@/features/sync')).SyncPage),
  },
];
