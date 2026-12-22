# Security

## Purpose

The site belongs to a therapist: requests from visitors can contain health data, and one person runs
the admin panel from a phone. This document describes what protects the application and how to change
it safely.

## How it works

Every request that is not a static file goes through [worker.ts](../worker.ts):

```
visitor → Cloudflare DDoS protection → Access (technical address) → guard → Next.js and Payload → access rules → D1 / R2
```

| Layer           | Where                                                                     | What it does                                                           |
| --------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Request guard   | [src/security/guard.ts](../src/security/guard.ts)                         | Rejects by session, size, method and frequency before reading the body |
| Access check    | [src/security/cloudflare-access.ts](../src/security/cloudflare-access.ts) | On `*.workers.dev`, verifies that Cloudflare Access let the visitor in |
| Session check   | [src/security/session.ts](../src/security/session.ts)                     | Verifies the signature and expiry of the session token                 |
| Access rules    | [src/collections/](../src/collections/)                                   | Payload decides what an account may read and change                    |
| Browser headers | [src/security/headers.ts](../src/security/headers.ts)                     | Content Security Policy, HSTS, no embedding in other sites             |
| Limits          | [src/security/limits.ts](../src/security/limits.ts)                       | Sizes and password length in one place                                 |
| CPU limit       | [wrangler.jsonc](../wrangler.jsonc), `limits`                             | Stops a single request that takes too long                             |

## Limits

| What                                 | Limit                                         |
| ------------------------------------ | --------------------------------------------- |
| Request body from a visitor          | 32 KB on every address                        |
| Request body from a signed-in editor | 21 MB, one file of up to 20 MB                |
| Sign-in and password reset attempts  | 10 per minute from one address                |
| Admin pages and API                  | 600 requests per minute from one address      |
| Session without activity             | 7 days                                        |
| Failed sign-ins to one account       | 10, then the account is locked for 10 minutes |
| Password length                      | At least 14 characters                        |

An IPv6 address is counted together with its whole /64 network. Cloudflare counts separately in each
of its locations and approximately, so these limits slow an attack down; they are not exact quotas.

## Roles

| Role                    | Content and photos | Own account             | Other accounts |
| ----------------------- | ------------------ | ----------------------- | -------------- |
| Administrator (`admin`) | Yes                | Yes                     | Yes            |
| Editor (`editor`)       | Yes                | Email and password only | No             |

`pnpm user:create` makes administrators; everybody else gets an account from the admin panel. The rules
are in [src/collections/access.ts](../src/collections/access.ts).

## Photos

Phones write the place, the time and the device into a photo, and the original file is public. Every
uploaded photo loses that data before it is stored:
[src/lib/strip-metadata.ts](../src/lib/strip-metadata.ts). It keeps only what changes the picture: the
rotation of a JPEG and the color profile. The picture is not compressed again. A damaged file is
refused, because there is no way to tell what it contains.

## Invariants

1. Nothing reads a request body before the guard has checked its size.
2. Without a session the API answers only sign-in endpoints and published files.
3. The first account cannot be created over the network, only with `pnpm user:create`.
4. A new collection is closed by default: its access rules are written out and tested.
5. `*.workers.dev` answers only to people whom Cloudflare Access let in. Static files (scripts, styles)
   are served before the Worker and are covered by Access alone.
6. Nothing under `/_next` reaches the application. OpenNext turns `/_next/data/<build>/api/users.json`
   into `/api/users` after the guard, which would lift every rule for the API.
7. A format is accepted for upload only if `strip-metadata.ts` can clean it. AVIF and HEIC are not.
8. Deployment happens [from a clean checkout only](deployment.md#decisions-and-alternatives).

## Decisions and alternatives

- **A guard in front of Payload.** Payload checks access after it has read the whole body into
  memory. A Worker has 128 MB, so a few large uploads from anyone could stop the site.
- **Not in Next.js `proxy.ts`.** The Worker entry runs before Next.js, sees the original request and
  has the rate limit bindings at hand.
- **Access is checked twice.** Cloudflare stops strangers before the Worker runs, and the Worker
  verifies the signature again. If Access is switched off by mistake, the address closes instead of
  opening. `ctx.access` would be simpler, but Cloudflare [does not pass
  it](https://developers.cloudflare.com/workers/configuration/cloudflare-access/#ctxaccess-limitations)
  to Workers with static assets.
- **`'unsafe-inline'` for scripts.** A nonce would make every page dynamic. The policy still blocks
  scripts, forms and requests that point to other sites.
- **A length instead of character rules for passwords.** Length matters more, and a long phrase is
  easier to type on a phone.

## Failure modes

- **`PAYLOAD_SECRET` is missing:** no session is valid and the admin panel is closed. The public site
  keeps working.
- **`ZERO_TRUST_AUD` is empty or wrong, or the keys of Access were never loaded:** `*.workers.dev` answers
  403 to everybody.
- **`PAYLOAD_SECRET` is changed:** everybody has to sign in again. This is also how to end all
  sessions after a leak.
- **Payload changes the format of its tokens:** the guard refuses editors too. The e2e test that signs
  in and uploads a photo catches it before release.

## How it is tested

- [tests/unit/](../tests/unit/) covers every guard rule, removing metadata from photos, forged and expired tokens, Access keys and address grouping.
- [tests/int/access.test.ts](../tests/int/access.test.ts) covers access rules and the password policy.
- [tests/e2e/security.spec.ts](../tests/e2e/security.spec.ts) attacks the built Worker: oversized bodies, password guessing,
  registering the first account, listing files, going around the guard, entering `*.workers.dev` without Access.

## How to change it safely

- When a page needs a new external service, extend the policy in [headers.ts](../src/security/headers.ts) by that one address.
- When visitors need a new API address, add the exact method and path to `ANONYMOUS_API`.
- After any change here, break the rule by hand and make sure a test fails.

Last reviewed: 2026-12-22
