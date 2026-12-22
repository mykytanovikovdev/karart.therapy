import * as migration_20261222_082755_initial from './20261222_082755_initial';

export const migrations = [
  {
    up: migration_20261222_082755_initial.up,
    down: migration_20261222_082755_initial.down,
    name: '20261222_082755_initial'
  },
];
