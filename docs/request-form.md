# Request form

## Purpose

A visitor asks for a meeting at `/booking`. The request may contain health data, and the address that takes it is
the only one where a stranger can make the site write to the database. This document describes how it is protected.

## How it works

```
form → guard → 3 a minute from one address → trap → fields → Turnstile → 10 a day from one, 200 from all → database
```

| Step           | Where                                                         | What it stops                                                         |
| -------------- | ------------------------------------------------------------- | --------------------------------------------------------------------- |
| Guard          | [guard.ts](../src/security/guard.ts)                          | Other sites, other methods and bodies over 32 KB                      |
| Rate limit     | `REQUEST_RATE_LIMITER` in [wrangler.jsonc](../wrangler.jsonc) | Many attempts from one address                                        |
| Trap           | `TRAP_FIELD` in [form.ts](../src/lib/requests/form.ts)        | Programs that fill in every field. They are told that all is well     |
| Fields         | [form.ts](../src/lib/requests/form.ts)                        | Gaps, long texts and people under 18                                  |
| Turnstile      | [turnstile.ts](../src/security/turnstile.ts)                  | Programs in general                                                   |
| Limits per day | [limits.ts](../src/security/limits.ts)                        | One address that would use up the limit of all, and a flood from many |

The cheap checks go first: Turnstile costs a request to Cloudflare, and the last step a query to the database.
The order is in [route.ts](<../src/app/(site)/booking/send/route.ts>), and the last step, with the limits of the day, in
[accept.ts](../src/lib/requests/accept.ts).

The browser runs the same rules for the fields before it sends anything.

After the request is saved, a bot writes about it in Telegram ([notifications.md](notifications.md)), and the visitor
gets a letter ([letter.md](letter.md)).

Turnstile needs several seconds on a phone, so it loads and does its check when a person first touches the form, not
after the button. The token waits for up to four minutes, and an older one is replaced. The widget is visible only
when Cloudflare wants a tap ([turnstile.ts](../src/components/booking/turnstile.ts)).

While the request is on its way, [SendingThread.tsx](../src/components/booking/SendingThread.tsx) sews a seam. The
stages under it are real, but the pace is not: nobody knows how long the answer will take, so the thread slows down
and reaches the end only when the request is saved.

### A place at an event

Every event has a page of its own with the same form, `/booking/<number>`, and a link to it can be sent in a chat. The
form does not ask about the time, because the event has one, nor about the reason and the gender: they matter only
before a private meeting. The server does not read these answers either when a request names an event, so data about
health cannot get in around the form. The age is required here and optional for a meeting: nobody talks to a person
before an event, and it is for adults only. About the event the form sends only the number, and the server takes the name and
the date from the database ([booking.ts](../src/lib/events/booking.ts)). They are saved as a text: what a person has
agreed to stays in the request when the event moves or is deleted.

A place can be booked until the event begins. Pages are renewed at night, so a form that is still open after that is
refused by the server.

### What strangers may write

Answers are stored as they were typed (only email addresses become lowercase) and shown only as text: React escapes them, the database gets them as values
and not as a part of a query, and a contact becomes a link only when it is surely a name, a number or an address
([contact-link.ts](../src/lib/requests/contact-link.ts)). Nothing is cut out of HTML: people may write `<3`. What is removed are
characters that cannot be seen. They could break a name into several lines or turn a text backwards, and so
fake a message to the owner.

### Deleting several at once

The list of requests has checkboxes. Payload also offers to select everything on all pages, and then deletes by a
condition: a request that arrived a moment ago would go too, and nobody has seen it. That button is hidden
([custom.scss](<../src/app/(payload)/custom.scss>)), and a page holds 50 requests instead of ten.

## Invariants

1. Nothing is saved without a consent, from a person who gives an age under 18, or for an event without an age.
2. If Turnstile does not answer or its secret is missing, nobody passes. The form then offers Telegram.
3. A token counts only with the action of this form and the host name of this site.
4. Pressing the button again does not make a second request. The form gives the same answers the same random
   identifier, which becomes the primary key, so the database itself refuses a copy. Corrected answers get a new one:
   otherwise the correction would be lost without a word.
5. Logs get only the kind of an error. Its text can repeat what the visitor wrote.
6. The form never loses what was typed: it goes away only after the server has saved the request.

## Decisions and alternatives

- **A route handler, not a Server Action.** The address of an action changes with a build, so a form that was open
  during a deploy could not be sent. A fixed address also lets the guard name exactly what is open.
- **Several weak checks, not a strong one.** Turnstile lets some automated browsers through, and [rate limits of
  Workers](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) are approximate and counted
  in every Cloudflare location apart. The limit per day in the database closes both gaps.
- **The limit per day is not exact.** Requests that arrive at the same moment can pass it by a few. An exact one
  would need a lock, and a few more rows harm nobody. It counts saved requests, so deleting some opens the form again.
- **Ten requests a day from one address** ([sender.ts](../src/security/sender.ts)), although one person needs one: a group
  that books a workshop from the same room shares an address, and so do customers of a mobile network.
- **An IPv6 network counts as one visitor** ([client-key.ts](../src/security/client-key.ts)): a subscriber owns a
  whole /64 and could take a new address for every attempt.

## Failure modes

| What the visitor reads              | Status | Reason                                                                                                                             |
| ----------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Too many attempts                   | 429    | The limit of the address. It passes in a minute                                                                                    |
| Could not check that it is a person | 403    | Turnstile is blocked, did not load, or its secret is wrong                                                                         |
| Booking of this event is closed     | 410    | It has begun, was taken off the site or never existed                                                                              |
| The form is closed today            | 503    | A limit per day, of the address or of the whole site                                                                               |
| No connection                       |        | The browser could not reach the site. Noticed by the browser                                                                       |
| Something broke                     | 503    | The database, or a refusal without an explanation, for example of the guard. The log says `A request was not saved` for the former |

## How it is tested

- [request-form.test.ts](../tests/unit/request-form.test.ts) the rules for the fields,
  [turnstile.test.ts](../tests/unit/turnstile.test.ts) foreign tokens and an outage,
  [guard.test.ts](../tests/unit/guard.test.ts) that no other address takes anything.
- [send-request.test.ts](../tests/int/send-request.test.ts) saving, copies, both limits, events and the logs.
- [booking.spec.ts](../tests/e2e/booking.spec.ts) the form in a browser and attacks on the built Worker, among them scripts in every field. The script
  and the answers of Turnstile are played by the tests, so a change on the side of Cloudflare shows up only on the
  live site.

## How to change it safely

- A new field needs a rule in [form.ts](../src/lib/requests/form.ts), a field in [Requests.ts](../src/collections/Requests.ts) and a
  migration.
- A new domain has to be added to the widget in the Cloudflare dashboard (Turnstile → the widget → Hostnames) and to
  `SERVER_URL`. Without either every request is refused.
- `pnpm dev` uses the [test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) of Cloudflare.

Last reviewed: 2026-12-31
