import * as migration_20261222_082755_initial from './20261222_082755_initial';
import * as migration_20261222_124448_roles from './20261222_124448_roles';

export const migrations = [
  {
    up: migration_20261222_082755_initial.up,
    down: migration_20261222_082755_initial.down,
    name: '20261222_082755_initial',
  },
  {
    up: migration_20261222_124448_roles.up,
    down: migration_20261222_124448_roles.down,
    name: '20261222_124448_roles'
  },
];
