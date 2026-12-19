import type { Migration } from '../migrator';
import { m001Init } from './001_init';

/** Every migration, in the order it must run. Append new ones; never reorder or edit. */
export const MIGRATIONS: readonly Migration[] = [m001Init];
