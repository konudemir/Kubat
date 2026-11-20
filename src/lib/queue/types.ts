import type { TableName } from '../db-types';

/** A pending write. Ops are applied to Supabase strictly in FIFO order. */
export type QueueOp =
  | {
      id: string;
      kind: 'upsert';
      table: TableName;
      rows: ({ id: string } & Record<string, unknown>)[];
      userId: string;
      createdAt: number;
      attempts: number;
      lastError?: string;
    }
  | {
      id: string;
      kind: 'delete';
      table: TableName;
      ids: string[];
      userId: string;
      createdAt: number;
      attempts: number;
      lastError?: string;
    };

export type NewQueueOp =
  | { kind: 'upsert'; table: TableName; rows: ({ id: string } & Record<string, unknown>)[] }
  | { kind: 'delete'; table: TableName; ids: string[] };
