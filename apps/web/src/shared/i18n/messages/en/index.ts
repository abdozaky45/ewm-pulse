import type { Message } from '../../message';
import { app } from './app';
import { cards } from './cards';
import { deliveries } from './deliveries';
import { errors } from './errors';
import { filters } from './filters';
import { overview } from './overview';
import { stock } from './stock';
import { sync } from './sync';
import { tasks } from './tasks';
import { times } from './times';

/** Every text of the app. The keys and the gaps here are those that all languages must have. */
export const en = {
  ...app,
  ...cards,
  ...deliveries,
  ...errors,
  ...filters,
  ...overview,
  ...stock,
  ...sync,
  ...tasks,
  ...times,
} as const satisfies Readonly<Record<string, Message>>;
