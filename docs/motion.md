# Motion of the home page

## Purpose

A red thread is sewn through the home page while the reader scrolls. In the section with directions the
page stands still, and the thread draws a picture for every direction.

## How it works

The place of the needle is a function of the scroll position and of nothing else. No part waits for
another and nothing has a pace of its own, so a reload, a resize or scrolling back need no special care.

| File in [thread/](../src/components/home/thread) | Role                                                                  |
| ------------------------------------------------ | --------------------------------------------------------------------- |
| `Thread.tsx`                                     | Draws the whole thread, or loads the motion                           |
| `route.ts`, `curve.ts`                           | The way of the thread, from the places of the elements on this screen |
| `schedule.ts`                                    | At which scroll position every step of the thread is drawn            |
| `strand.ts`                                      | Draws a length of the thread                                          |
| `scene.ts`                                       | Everything that moves, as functions of the scroll position            |
| `follower.ts`                                    | Softens the scroll position, draws the first stitches by time         |
| `motion.ts`                                      | Listens to the page, measures it again when it changes                |

Elements that the thread needs are marked with `data-thread` in the sections.

## Invariants

- **Without motion everything can be read.** The thread is whole and the directions are a list when scripts
  are off, the reader asked for less motion, the phone lies on its side, or the words do not fit into the
  screen, also after it has become smaller. The attribute `data-motion="off"` on `main` stands for the last two
  cases and for lost scripts.
- **Lost scripts are noticed without them.** Styles alone pin the scene, so that the page does not jump when
  the script arrives. Until then the first direction is shown, and after 8 seconds
  [LostScripts.tsx](../src/components/home/thread/LostScripts.tsx) gives the list back.
- **Only transform, opacity and the length of a line change** while the page is scrolled.
- **The length of the page never depends on `svh` in the middle of a swipe.** Browsers inside Telegram and
  Instagram change it together with their bars. `keepScreen` holds the first size on touch screens.
- **Words that are not shown stay readable** for a screen reader, and the page goes to them with the focus.

## Decisions

- **No animation library.** The motion comes down to one softened number. The script weighs 4 KB compressed and
  loads after the page has been painted.
- **The outline of a picture is one line** that starts on the thread, see
  [drawings.ts](../src/components/method/drawings.ts). The rest appears with the color.
- **The condition of the motion is written twice**, in the styles and in the script, because Turbopack does
  not export values from styles. A unit test compares them.

## Pitfalls

- The thread is drawn in pieces of 260 px: a browser paints a changed line again as a whole.
- The needle may go sideways, and then it needs more scroll than the page gives. `schedule` spreads it before
  and after that place instead of letting the needle rush.
- A phone hides its bars on the way, and the page ends earlier than it seemed at the top. The bow is
  counted for the tallest screen.

## How it is checked

[thread.test.ts](../tests/unit/thread.test.ts) covers the way and the pace,
[home.spec.ts](../tests/e2e/home.spec.ts) the scene, the keyboard, a reload, less motion, lost scripts
and a screen that became too small.
Smoothness on a real phone is checked by hand: in Safari and in the browser of Telegram.

Last reviewed: 2026-12-28
