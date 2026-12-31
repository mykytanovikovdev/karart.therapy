import * as migration_20261222_082755_initial from './20261222_082755_initial';
import * as migration_20261222_124448_roles from './20261222_124448_roles';
import * as migration_20261223_080309_drop_passwords from './20261223_080309_drop_passwords';
import * as migration_20261223_082037_content from './20261223_082037_content';
import * as migration_20261223_104347_requests from './20261223_104347_requests';
import * as migration_20261224_032532_home_photo from './20261224_032532_home_photo';
import * as migration_20261228_121310_booking from './20261228_121310_booking';
import * as migration_20261228_140159_request_notifications from './20261228_140159_request_notifications';
import * as migration_20261228_144343_event_booking from './20261228_144343_event_booking';
import * as migration_20261229_025932_visitor_letter from './20261229_025932_visitor_letter';
import * as migration_20261229_044542_event_pages from './20261229_044542_event_pages';
import * as migration_20261230_070955_telegram_group from './20261230_070955_telegram_group';
import * as migration_20261230_112928_request_sender from './20261230_112928_request_sender';
import * as migration_20261231_090702_last_sign_in from './20261231_090702_last_sign_in';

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
    name: '20261223_082037_content',
  },
  {
    up: migration_20261223_104347_requests.up,
    down: migration_20261223_104347_requests.down,
    name: '20261223_104347_requests',
  },
  {
    up: migration_20261224_032532_home_photo.up,
    down: migration_20261224_032532_home_photo.down,
    name: '20261224_032532_home_photo',
  },
  {
    up: migration_20261228_121310_booking.up,
    down: migration_20261228_121310_booking.down,
    name: '20261228_121310_booking',
  },
  {
    up: migration_20261228_140159_request_notifications.up,
    down: migration_20261228_140159_request_notifications.down,
    name: '20261228_140159_request_notifications',
  },
  {
    up: migration_20261228_144343_event_booking.up,
    down: migration_20261228_144343_event_booking.down,
    name: '20261228_144343_event_booking',
  },
  {
    up: migration_20261229_025932_visitor_letter.up,
    down: migration_20261229_025932_visitor_letter.down,
    name: '20261229_025932_visitor_letter',
  },
  {
    up: migration_20261229_044542_event_pages.up,
    down: migration_20261229_044542_event_pages.down,
    name: '20261229_044542_event_pages',
  },
  {
    up: migration_20261230_070955_telegram_group.up,
    down: migration_20261230_070955_telegram_group.down,
    name: '20261230_070955_telegram_group',
  },
  {
    up: migration_20261230_112928_request_sender.up,
    down: migration_20261230_112928_request_sender.down,
    name: '20261230_112928_request_sender',
  },
  {
    up: migration_20261231_090702_last_sign_in.up,
    down: migration_20261231_090702_last_sign_in.down,
    name: '20261231_090702_last_sign_in'
  },
];
