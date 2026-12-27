#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1ab2a99ea1357750df3d43010e0be3f0ca5f8579b32701cb3a89928beb839710/contract';
import endContract from '../../snapshots/1ab2a99ea1357750df3d43010e0be3f0ca5f8579b32701cb3a89928beb839710/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/a1cfa404b887c3501c5ff36e40c61d6832c9f113f811a9424d933310e3ef691c/contract';
import startContract from '../../snapshots/a1cfa404b887c3501c5ff36e40c61d6832c9f113f811a9424d933310e3ef691c/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [this.dropNotNull({ schema: 'public', table: 'User', column: 'email' })];
  }
}

MigrationCLI.run(import.meta.url, M);
