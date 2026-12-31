# Notifications

## Purpose

A bot in Telegram tells the therapist about a new request, and once more if the request waits for longer than a day.
A lost message must never mean a lost request, and Telegram must not learn why a person asks for help.

## How it works

```
request saved → answer to the visitor
             ↘ message to Telegram ─ not taken → again within 15 minutes, together with the others
```

| When               | What                                                                                               |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| Right after saving | A message about this request, up to 20 an hour (`MAX_NOTIFICATIONS_AN_HOUR`)                       |
| Every 15 minutes   | One message about all requests that nobody was told about: above the limit, or Telegram was down   |
| Every 15 minutes   | One reminder about requests that are still new a day after their message. Each is reminded of once |

The first starts in [route.ts](<../src/app/(site)/booking/send/route.ts>), the others in the `scheduled` handler of
[worker.ts](../worker.ts). What to send is in [notifications.ts](../src/lib/requests/notifications.ts), how in
[telegram.ts](../src/lib/telegram.ts).

The same chat gets messages about the [nightly copy](backup.md) of the site.

A message holds the name, the way to answer (Telegram, a phone…) and a button that opens the request in the admin panel.
A message about several requests holds only their number.

### Sign-ins

A sign-in to the admin panel is reported at once: the account, the kind of device and the country.
[accounts.ts](../src/security/accounts.ts) sends the message. Access gives every sign-in a token of its own with the time
in it, and the account remembers the latest forty. The first request with an unknown one changes the row and sends the message, so
a page of the admin panel with its many requests causes one. The latest time alone would not be enough: somebody could sign in,
wait until the owner of the account does the same, and come unnoticed. Access renews the token when the session ends, and that counts as a
sign-in, too.

If Telegram does not take this message, it is lost: the time of the sign-in stays in the list of accounts, and Zero Trust →
Insights → Logs keeps every sign-in.

## Invariants

1. The request is saved first. Nothing that happens to the message changes the answer to the visitor.
2. The contact, the reason, the age and the gender never go to Telegram: chats with bots are not end-to-end encrypted.
3. The name is typed by a stranger, so it goes as code. Otherwise Telegram would turn `example.com` into a link.
4. The token of the bot is a part of the address that messages go to. Logs therefore get only the kind of an error, and
   traces are off.
5. The bot only sends. It has no webhook, and nobody reads what people write to it.

## Decisions and alternatives

- **The mark in the database comes before the message** (`notified_at`, `reminded_at`), in one query with its condition.
  Two runs at the same moment cannot take the same request. If Telegram refuses, the mark is taken back. If the Worker
  dies in between, the message is lost, and the reminder a day later makes up for it.
- **Not a queue.** [Cloudflare Queues](https://developers.cloudflare.com/queues/) would repeat a message by themselves,
  but they are one more service, and a column with a schedule does the same for a few requests a day.
- **Straight SQL, not Payload.** The schedule runs in the Worker outside Next.js, where Payload is not loaded.

## Failure modes

- **No messages at all:** the logs say `Telegram refused a message` with a status. 401 or 404 means a wrong token, 400 or
  403 that the bot may not write to this person, who has blocked it or never pressed Start, or that `TELEGRAM_CHAT_ID` is
  wrong. After the fix the next run tells about everything that has waited.
- **The same message twice:** Telegram took it, but its answer was lost or later than 5 seconds.
- **`Nothing to do on the schedule …` in the logs:** a schedule in [wrangler.jsonc](../wrangler.jsonc) was changed without
  `tasks` in `worker.ts`. The strings must be the same.

## How it is tested

- [telegram.test.ts](../tests/unit/telegram.test.ts) what goes to Telegram and that the token stays out of the logs,
  [worker-config.test.ts](../tests/unit/worker-config.test.ts) that traces are off.
- [notifications.test.ts](../tests/int/notifications.test.ts) runs at the same moment, refusals, the limit and the reminder.
- [access.test.ts](../tests/int/access.test.ts) one message for one sign-in, [security.spec.ts](../tests/e2e/security.spec.ts) the
  same in the built Worker.
- [booking.spec.ts](../tests/e2e/booking.spec.ts) and [admin.spec.ts](../tests/e2e/admin.spec.ts) the way from the form
  and from every schedule to a stand-in for Telegram.

## How to change it safely

- **Another recipient:** the person opens the bot and presses Start. Then change `TELEGRAM_CHAT_ID` of the Worker.
- **A leaked token:** get a new one from [BotFather](https://core.telegram.org/bots/features#botfather), which switches the
  old one off, and change `TELEGRAM_BOT_TOKEN`.
- **`pnpm dev` sends nothing** while these variables are not set. Keep them out of `.env`.

Last reviewed: 2026-12-31
