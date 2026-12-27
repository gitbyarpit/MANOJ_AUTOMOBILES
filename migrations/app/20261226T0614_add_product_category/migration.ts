#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1ab2a99ea1357750df3d43010e0be3f0ca5f8579b32701cb3a89928beb839710/contract';
import startContract from '../../snapshots/1ab2a99ea1357750df3d43010e0be3f0ca5f8579b32701cb3a89928beb839710/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/91eb4e0c4a6af07bf6ff6803f5ee0379597b64ae4e661256287dd9d4f45968bf/contract';
import endContract from '../../snapshots/91eb4e0c4a6af07bf6ff6803f5ee0379597b64ae4e661256287dd9d4f45968bf/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Product',
        column: col('category', 'text', {
          notNull: true,
          default: lit('General'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
