#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/b9933f3ce39b63b6e03c7105f97ffda456551ba0d24e959fa638f6b2c90c849e/contract';
import startContract from '../../snapshots/b9933f3ce39b63b6e03c7105f97ffda456551ba0d24e959fa638f6b2c90c849e/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/c62877ebf45031bb0f4f8f468785ddccb0a06882cb2c38e630744e551a583f34/contract';
import endContract from '../../snapshots/c62877ebf45031bb0f4f8f468785ddccb0a06882cb2c38e630744e551a583f34/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Order',
        column: col('deliveryAddress', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Order',
        column: col('deliveryCharge', 'numeric', {
          notNull: true,
          default: lit('200'),
          codecRef: { codecId: 'pg/numeric-bignumber@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Order',
        column: col('deliveryName', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Order',
        column: col('deliveryPhone', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
