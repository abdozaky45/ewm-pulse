import type { Message } from '../../message';
import type { en } from '../en';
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

/** Modern Standard Arabic. The compiler asks for a text that is missing here. */
export const ar: Readonly<Record<keyof typeof en, Message>> = {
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
};
