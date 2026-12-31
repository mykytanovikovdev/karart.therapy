# Letter to the visitor

## Purpose

A person who has sent the [request form](request-form.md) gets a letter: the request has arrived, and the therapist will
write soon. When the request is about an event, the letter names it and its time. Nobody has to answer the letter.

## How it works

```
request saved → page says thank you
             ↘ limits of letters → letter
```

The letter goes to the contact when a person has chosen email, otherwise to the optional field «Email для
подтверждения». Without either there is no letter. [confirm.ts](../src/lib/requests/confirm.ts) sends it after the
answer to the visitor, [letter.ts](../src/lib/requests/letter.ts) writes it, and the words are in
[ui.ru.ts](../src/content/ui.ru.ts). The name of the sender and the links come from the admin panel.

[Cloudflare Email Service](https://developers.cloudflare.com/email-service/) sends it through the binding `EMAIL`. The
binding takes letters only from `LETTERS_FROM`, both in [wrangler.jsonc](../wrangler.jsonc). What people answer anyway is
forwarded by [Email Routing](https://developers.cloudflare.com/email-routing/).

## Invariants

1. **Nothing in the letter was typed by the visitor**, not even the name. Anybody can enter the address of another person,
   and the site must not carry messages between strangers.
2. **There are two limits for 24 hours** in [limits.ts](../src/security/limits.ts): for one address and for the whole site.
   The second is for one mailbox with many spellings (`name+1@…`) and for many strangers. Above a limit the request is
   saved without a letter. Both count saved requests, so deleting some makes room.
3. The request is saved first. A letter that failed changes nothing, neither for the visitor nor for the therapist.
4. The subject and the first sentences do not name the event: they are shown on a locked phone.
5. Logs get only the code of an error, never the address.

## Decisions and alternatives

- **A failed letter is not repeated.** The page has already said thank you, and the bot has told the therapist.
- **The address for the letter is saved with the request** and deleted together with it. Otherwise letters to one address
  could not be counted.
- **`p=reject` in DMARC**, set by Cloudflare: nobody else can send letters in the name of this domain.

## Failure modes

`A visitor got no letter` in the logs, with a
[code](https://developers.cloudflare.com/email-service/api/send-emails/workers-api/): `E_RECIPIENT_SUPPRESSED` means
that earlier letters to this address came back, `E_DAILY_LIMIT_EXCEEDED` the quota of a new account, `E_SENDER_…` that
the domain is not set up for sending.

## How it is tested

- [letter.test.ts](../tests/unit/letter.test.ts) the words and that an editor's text stays a text,
  [worker-config.test.ts](../tests/unit/worker-config.test.ts) the address of the sender.
- [confirm-request.test.ts](../tests/int/confirm-request.test.ts) the limit,
  [send-request.test.ts](../tests/int/send-request.test.ts) to whom, how many times, and failures.
- Not covered: whether a letter arrives. `wrangler dev` only writes letters to files, so check it on the live site.

## How to change it safely

- **Another sender:** change `LETTERS_FROM` and `allowed_sender_addresses` together. The domain must be [set up for
  sending](https://developers.cloudflare.com/email-service/configuration/domains/).
- **More facts in the letter:** only from the database, never from the form.

Last reviewed: 2026-12-29
