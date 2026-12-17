// Temporary build smoke file: proves the API compiles against @sudu/shared's built output.
// Replaced by app.ts / server.ts in Task 5.
import { ORDER_STATUSES } from '@sudu/shared';

export const supportedStatuses: readonly string[] = ORDER_STATUSES;
