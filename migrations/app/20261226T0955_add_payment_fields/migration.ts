#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/b9933f3ce39b63b6e03c7105f97ffda456551ba0d24e959fa638f6b2c90c849e/contract';
import endContract from '../../snapshots/b9933f3ce39b63b6e03c7105f97ffda456551ba0d24e959fa638f6b2c90c849e/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/c76464d8cd2cd92d989a3938e002ba711b388703d1a32814c9b768cde4f2da2c/contract';
import startContract from '../../snapshots/c76464d8cd2cd92d989a3938e002ba711b388703d1a32814c9b768cde4f2da2c/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Order',
        column: col('paidAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Order',
        column: col('paymentReference', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
