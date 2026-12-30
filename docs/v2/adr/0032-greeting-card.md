# ADR 0032: The Free Greeting Card in the Box

**Status**: Accepted
**Extends**: [ADR 0029](0029-za-identity-system-rollout.md).

## Context

A printed card goes into every parcel, free of charge. The client wants it on
the site as well: it should arrive in the 3D box with the first piece, staff
should be able to change what it says, and a customer should be able to write
her own words on it or leave it as it is. The picture supplied was too small to
show, and its words were part of the drawing.

## Decision

### 1. The card is drawn again, and its words are text

`packages/ui/src/greeting-card` holds the drawing (`front.svg`) without words
and sets them over it as live text, in units of the card's own width. The same
component is a stamp-sized card in the box, a large one in the dialog, and a
10 × 15 cm one on paper. It measures its text and picks the largest size that
fits, also while she types. English words of the store are set in capitals with
a heart for every O; a customer's words are shown as she typed them.

### 2. Two sources of words

- **The store's**: `greetingCard.ribbon` and `greetingCard.message` among the
  homepage texts, edited on the admin's "Homepage texts" page beside a live
  picture of the card.
- **Hers**: up to 120 characters and six lines, for the middle of the card
  only. `cleanGreetingCardMessage` in `@za/shared` tidies them, in the browser
  and again in the API.

Until she orders, her words stay in her browser (`za-greeting-card`), like the
box itself. They go with the order as `greetingCardMessage`, and are forgotten
after it, and when she signs out.

### 3. The order keeps only what she wrote

`orders.greetingCardMessage` is null when the card says what the store wrote.
Changing the store's words later therefore never touches an order, and staff
see a card on an order only when there is something to print.

### 4. It is not a product

The card has no price, no stock and no cart line. It is drawn in the box
whenever the box holds a piece, and every order gets one.

## Consequences

- The API refuses fields it doesn't know, so it has to be deployed before a
  storefront that sends `greetingCardMessage`. An older storefront is fine.
- The card has one printed side. She writes on that side, where the store's
  words were, and `/orders/:id/card` prints it as she saw it.
- A customer who never opens the box can't write on the card: the checkout shows
  it only once something is written.
- Her words are printed as they are. Staff read them on the order before
  printing.
