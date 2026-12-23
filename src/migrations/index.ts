import * as migration_20261222_082755_initial from './20261222_082755_initial';
import * as migration_20261222_124448_roles from './20261222_124448_roles';
import * as migration_20261223_080309_drop_passwords from './20261223_080309_drop_passwords';
import * as migration_20261223_082037_content from './20261223_082037_content';

export const migrations = [
  {
    up: migration_20261222_082755_initial.up,
    down: migration_20261222_082755_initial.down,
    name: '20261222_082755_initial',
  },
  {
    up: migration_20261222_124448_roles.up,
    down: migration_20261222_124448_roles.down,
    name: '20261222_124448_roles',
  },
  {
    up: migration_20261223_080309_drop_passwords.up,
    down: migration_20261223_080309_drop_passwords.down,
    name: '20261223_080309_drop_passwords',
  },
  {
    up: migration_20261223_082037_content.up,
    down: migration_20261223_082037_content.down,
    name: '20261223_082037_content'
  },
];
