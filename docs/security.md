# Security

## Purpose

The site belongs to a therapist: requests from visitors can contain health data, and the admin panel is
used from a phone. This document describes what protects the application and how to change it safely.

## How it works

Every request that is not a static file goes through [worker.ts](../worker.ts):

```
visitor → Cloudflare DDoS protection → Access → guard → Next.js and Payload → access rules → D1 / R2
```

| Layer              | Where                                                                                       | What it does                                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Cloudflare Access  | Cloudflare dashboard                                                                        | Signs people in with Google and lets in only the listed addresses                                                              |
| Request guard      | [src/security/guard.ts](../src/security/guard.ts)                                           | Rejects by identity, origin, method and size before reading a body                                                             |
| Identity           | [src/security/cloudflare-access.ts](../src/security/cloudflare-access.ts)                   | Verifies the token that Access adds to a request                                                                               |
| Account            | [src/security/access-strategy.ts](../src/security/access-strategy.ts)                       | Finds the Payload account with the verified email                                                                              |
| Access rules       | [src/collections/](../src/collections/)                                                     | Payload decides what an account may read and change                                                                            |
| Browser headers    | [src/security/headers.ts](../src/security/headers.ts)                                       | Content Security Policy, HSTS, no embedding in other sites. Frames: only Turnstile and the [player of a video](event-pages.md) |
| Limits             | [src/security/limits.ts](../src/security/limits.ts)                                         | Whoever has an account may send one file of up to 20 MB, everybody else 32 KB                                                  |
| Invented addresses | [src/security/missing-pages.ts](../src/security/missing-pages.ts), and a rule in Cloudflare | Stops somebody who asks for pages that do not exist, see below                                                                 |
| CPU limit          | [wrangler.jsonc](../wrangler.jsonc), `limits`                                               | Stops a single request that takes too long                                                                                     |

## Signing in

There are no passwords. A person signs in with Google at Cloudflare Access, and the admin panel opens the
account with the same email. Someone who passes Access without an account sees an
explanation, and through the API only what the site is going to show to everybody: published pages and
uploaded files. Drafts, versions, requests and accounts stay closed.

Access names the person in a header of the request, `Cf-Access-Jwt-Assertion`. The admin panel and the API accept
nothing else. A cookie with the same token goes to every page of the domain. Access does not have to stand before the pages of
the site, so two things there read the cookie: the [preview of drafts](preview.md) and the limit for invented addresses.

| Role                    | Content and files | Requests           | Accounts       |
| ----------------------- | ----------------- | ------------------ | -------------- |
| Administrator (`admin`) | Yes               | Read, mark, delete | Yes            |
| Editor (`editor`)       | Yes               | Read, mark, delete | Sees their own |

The first administrator is created in the terminal, see [deployment.md](deployment.md). To give access to
one more person, add the address to the Access policy and create an account in the admin panel.

Every sign-in is reported [in Telegram](notifications.md#sign-ins), and the list of accounts shows the last one.

To take access away, first delete the account: that works with the next request, whatever session is still open. Then remove the address
from the policy. The Access session itself lives until it expires or is revoked in Zero Trust.

`next dev` has no Access in front of it, so on the same computer it signs in the first administrator of
the local database. The branch depends on `NODE_ENV`, and a build removes it.

## Drafts

Pages, services, methods and events have drafts. Payload returns them to anyone who adds `?draft=true` unless
the access rule itself asks for published content, so everything with drafts uses `publishedOrSignedIn` from
[src/collections/access.ts](../src/collections/access.ts). The Local API skips access rules: a page of the
site has to pass `overrideAccess: false`. An editor sees drafts on the site through the [preview](preview.md), which
checks the account for every page.

## Requests from visitors

A request holds a name, a contact and sometimes a few words about the reason, which may be health data.
[src/collections/Requests.ts](../src/collections/Requests.ts) is therefore stricter than the rest:

- **Nobody creates a request through the API of Payload,** not even an administrator. Only the form can, through its
  own address with its own checks: [request-form.md](request-form.md).
- **Nobody changes what the visitor wrote.** An editor changes the status and nothing else.
- **A request lives for 90 days.** Every night the `scheduled` handler of [worker.ts](../worker.ts) deletes the
  older ones, answered or not. The number is in
  [delete-expired.ts](../src/lib/requests/delete-expired.ts) and not in the settings of the site:
  the privacy policy promises it, and a typing mistake there would delete everything.
- **A deleted request stays in the history of D1** until [Time
  Travel](https://developers.cloudflare.com/d1/reference/time-travel/) forgets it, up to 30 days more. After
  restoring the database, the next night deletes the expired requests again.
- **Requests are not in the nightly copy** that goes to another company: [backup.md](backup.md#invariants).
- **Traces are off.** [They keep the full
  address](https://developers.cloudflare.com/workers/observability/traces/spans-and-attributes/) of every outgoing
  request, and the address of the Telegram API contains the token of the bot.
- **Logs do not repeat a request.** A failed query carries its values in the error, and
  [logger.ts](../src/lib/logger.ts) leaves them out. A name typed into the search of the admin panel is a part
  of the address, so [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)
  keep it for several days.
- **Telegram learns only the name and the way to answer.** [notifications.md](notifications.md) describes the bot and
  its token. Messages stay in the chat after the request is deleted.
- **The address of a visitor who gets a letter goes to Cloudflare Email Service.** The letter itself repeats no answers:
  [letter.md](letter.md). What somebody answers to it is forwarded to a mailbox and is not deleted by the site.
- **The network address of a visitor is not kept with the request.** It holds a code made of the address with a secret, only to
  count how many one visitor sends in a day. No account can see the code, and the night after that day removes it. Workers
  Logs may hold the addresses of all visitors for several days.
- **The address of a request is random.** A number would go to the next visitor after a deletion.
- **The button that answers a visitor is a link made of text typed by a stranger.**
  [contact-link.ts](../src/lib/requests/contact-link.ts) builds it only from what is surely a name, a number or an
  address.

## Invented addresses

There is no end of addresses like `/methods/anything`. Each costs a query and about six times more CPU time than a
refusal, and [the plan pays for both](https://developers.cloudflare.com/workers/platform/pricing/).

- **In front of the Worker:** a [rate limiting rule](https://developers.cloudflare.com/waf/rate-limiting-rules/) of the domain
  blocks an address that sends a flood. It does not know which pages exist, so its limit is far above what several people
  with one address need: an ordinary page takes up to 26 requests. The values are in
  [deployment.md](deployment.md#settings-in-cloudflare).
- **In the Worker:** after 30 pages that do not exist in a minute, an address gets 429 for the next minute without any
  rendering. A whole mobile network may share one address, so the main pages, photos and the form stay open to it. The pages
  of single directions and events do not. Editors are never stopped: otherwise a neighbour, or a page with thirty
  hidden pictures, could lock the admin panel.

A missing page is recognised by `x-nextjs-cache: MISS`, not by its status, which a visitor can change with a header. Pages that
exist are rendered once after a publication and then stored. The first visitor after it causes about ten renderings, far
from the limit.

The second limit is approximate: it is counted in every Cloudflare location apart, and every instance of the Worker learns
about the refusal by itself.

## Files

Phones write the place, the time and the device into a photo, and the original file is public. Every
uploaded photo loses that data before it is stored:
[src/lib/admin/strip-metadata.ts](../src/lib/admin/strip-metadata.ts). It keeps only what changes the picture: the
rotation of a JPEG and the color profile. The picture is not compressed again. A damaged file is refused,
because there is no way to tell what it contains.

Smaller copies of photos are open to everybody. What keeps that address from being abused is in
[images.md](images.md#invariants).

Documents are PDF only and are stored as they are, together with the author and the program in their
properties.

## Invariants

1. Nothing reads a request body before the guard has checked its size.
2. Without a verified identity only public pages and published files are available. `/admin` and the rest of `/api` are
   closed.
3. `/api/renew-site` renders the whole site anew and is closed for everybody outside, also for signed-in people: Access may let in
   a person without an account. Only the schedule in `worker.ts` calls it, around the guard.
4. A visitor can send something only to the address of the request form. A change is accepted only from a page of this site. Access recognizes a person by a cookie, and a
   browser would send it with a request from any other site, too.
5. Nothing under `/_next` reaches the application. OpenNext turns `/_next/data/<build>/api/users.json`
   into `/api/users` after the guard, which would lift every rule for the API.
6. A new collection or global is closed by default: its access rules are written out and tested.
7. A format is accepted for upload only if `strip-metadata.ts` can clean it. AVIF and HEIC are not.
8. Visitors cannot make the site write to R2, D1 or Images without a limit: each write is paid for. Requests have
   [limits of their own](request-form.md#how-it-works). Pages that do
   not exist are not stored ([page-cache.md](page-cache.md)), the header that makes Next.js render a page anew is refused, sizes of photos are a [fixed
   list](images.md#invariants).
9. The site answers only on its domain. The rate limiting rule belongs to the domain, so `*.workers.dev` and preview
   addresses, which are off in [wrangler.jsonc](../wrangler.jsonc), would be a way around it.
10. Deployment happens [from a clean checkout only](deployment.md#decisions-and-alternatives).

Static files (scripts, styles) are served before the Worker and are covered by Access alone.

## Decisions and alternatives

- **Google through Access, not passwords.** There is nothing to guess, leak or reset, and Google already
  protects the accounts with passkeys and alerts. The price is a dependency: without Access nobody can
  open the admin panel, while the public site keeps working.
- **Access is checked twice.** Cloudflare stops strangers before the Worker runs, and the Worker verifies
  the signature again. If Access is switched off by mistake, the admin panel closes instead of opening.
  `ctx.access` would be simpler, but Cloudflare [does not pass
  it](https://developers.cloudflare.com/workers/configuration/cloudflare-access/#ctxaccess-limitations)
  to Workers with static assets.
- **A guard in front of Payload.** Payload checks access after it has read the whole body into memory. A
  Worker has 128 MB, so a few large uploads from anyone could stop the site.
- **Not in Next.js `proxy.ts`.** The Worker entry runs before Next.js and sees the original request.
- **`'unsafe-inline'` for scripts.** A nonce would make every page dynamic. The policy still blocks
  scripts, forms and requests that point to other sites.

## Failure modes

- **`ZERO_TRUST_AUD` is empty or wrong, or the keys of Access were never loaded:** the admin panel answers 403 to
  everybody.
- **Google sign-in does not work:** enable One-time PIN for the Access application, it sends a code to the
  same addresses.
- **An administrator loses the account:** create one in the terminal again.

## How it is tested

- [tests/unit/](../tests/unit/) covers every guard rule, forged and expired tokens, Access keys and
  removing metadata from photos.
- [tests/int/access.test.ts](../tests/int/access.test.ts) covers signing in, both roles and photos,
  [requests.test.ts](../tests/int/requests.test.ts) requests of visitors and their deletion,
  [content.test.ts](../tests/int/content.test.ts) drafts, documents and mistakes in content,
  [preview.test.ts](../tests/int/preview.test.ts) who sees drafts on the site.
- [tests/e2e/security.spec.ts](../tests/e2e/security.spec.ts) attacks the built Worker: entering without
  Access or with a forged identity, changes from another site, oversized bodies, going around the guard.

## How to change it safely

- When a page needs a new external service, extend the policy in
  [headers.ts](../src/security/headers.ts) by that one address.
- When visitors need to send something else, allow the exact method and path in `isPublic` of the guard.
- After any change here, break the rule by hand and make sure a test fails.

Last reviewed: 2026-12-31
