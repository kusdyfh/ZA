# ADR 0030: Doll Cabinet and Twin Offer

**Status**: Accepted
**Extends**: [ADR 0029](0029-za-identity-system-rollout.md).

## Context

The store sells small dolls dressed in the colors of its scrubs. They need a
place on the homepage, an offer on each scrub's page, and a lower price when
bought with a scrub. Staff must be able to change the words and the discount
themselves, at any time. There is no coupon or promotion module.

## Decision

### 1. A doll is a normal product

It is ticked for the placement `DOLL_CABINET`, and each of its colors is one
doll. Price, stock, photos and orders work as for any other product. A doll
without a photo is not shown; the admin says so.

### 2. One row of settings per store

`doll_settings` holds one JSON document: switches, discount, shared texts, and
the words of single dolls by variant id. Its shape, defaults and limits are in
`packages/shared/src/dolls.ts`, and everything reads it through
`normalizeDollSettings`, so a new field needs no migration.

### 3. The API alone decides the discount

- `DollDiscountService` is used for the cart, for cash orders and for card
  checkout, so the three can't differ. An order is priced again when placed.
- One doll is cheaper for each scrub in the cart. Anything that isn't a doll
  counts as a scrub.
- Lines keep their full price; what comes off is the order's `discountTotal`,
  which the invoice and the order pages already show.
- `GET /v1/checkout/cart` also says how many scrubs have no doll yet
  (`scrubsWithoutDoll`), so the store knows when to show the lower price.
- A percentage gives a price rounded to 250 dinars, the smallest note in use.
- Free delivery is judged by the amount after the discount.

### 4. Pictures come from the product photos

The cutter of the box section (`features/box/cut-out.ts`) has two more sizes,
`shelf` and `doll`. For dolls it removes only the background's even white, as
their coats are white too, and clears the white between their curls. The
outfits' pictures are unchanged, since browsers keep them for a year.

### 5. The cabinet is locked until it is reached

Added on 2026-12-30. `features/dolls/doors.tsx` opens it once, when its middle
is on the screen. The doors are CSS transitions, and the page waits for them
through the Web Animations API, so a doll can't come out through a shut door.
No doll is out until the visitor picks her. A tap on the twin card of a scrub's
page counts as picking.

## Consequences

- Orders don't record a line's color, so staff tell dolls apart by SKU.
- A second kind of discount would need a promotion module in place of
  `DollDiscountService`.

## Alternatives Considered

- **A lower unit price on the doll's line.** Rejected: two dolls with one scrub
  would need two prices in one line.
- **A bundle product.** Rejected: every pair of scrub and doll would need its own
  variants and stock.
