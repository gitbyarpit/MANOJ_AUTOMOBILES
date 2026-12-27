#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/4a5d521d68479d67e8891db72ce53a1598c08cdbda70c781209324650f423d16/contract';
import startContract from '../../snapshots/4a5d521d68479d67e8891db72ce53a1598c08cdbda70c781209324650f423d16/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/c76464d8cd2cd92d989a3938e002ba711b388703d1a32814c9b768cde4f2da2c/contract';
import endContract from '../../snapshots/c76464d8cd2cd92d989a3938e002ba711b388703d1a32814c9b768cde4f2da2c/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Order',
        column: col('billSentAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Order',
        column: col('finalTotal', 'numeric', { codecRef: { codecId: 'pg/numeric-bignumber@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'OrderItem',
        column: col('finalQuantity', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'OrderItem',
        column: col('finalSubtotal', 'numeric', {
          codecRef: { codecId: 'pg/numeric-bignumber@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'OrderItem',
        column: col('finalUnitPrice', 'numeric', {
          codecRef: { codecId: 'pg/numeric-bignumber@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
