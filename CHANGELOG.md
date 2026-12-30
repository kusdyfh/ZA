# Changelog

All notable changes to this project are documented in this file, one
entry per epic. Format loosely follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); this project
has no public releases yet, so entries are grouped by epic under
**Unreleased** rather than by version number.

## [Unreleased]

### Epic 14.46 — A Locked Pharmacy (2026-12-30)

The doll cabinet opened before anyone could see it, and a doll stood in front
of it from the start (ADR 0030, §5).

- **Storefront.** The cabinet has two glass doors, on phones too, held shut by a
  heart-shaped lock. When a visitor reaches it, it stays shut for a moment, the
  lock falls off and the doors swing open in about three seconds.
- No doll comes out until one is picked. Until then her prescription is empty,
  and a line beside the cabinet says to tap one. A doll picked on a scrub's page
  comes out by herself once the doors are open; her price shows at once.
- A tap on a doll behind the doors opens them three times as fast. With reduced
  motion the cabinet is already open.
- **Admin → «الدمى»** has a field for the new line; left empty, it isn't shown.
  No migration and no new dependency.

### Epic 14.45 — The Free Greeting Card (2026-12-30)

The card that goes into every parcel is on the site too, drawn again from
scratch (ADR 0032).

- **Storefront.** With the first piece put in the box, the card floats down and
  settles on it; the note beside the box lists it as free. A tap enlarges it.
  "Write on it" lets her type on the card itself, up to 120 characters, with the
  words as large as they fit. The checkout shows them before she orders.
- **Admin.** "Homepage texts" has a "Greeting card" section for the words every
  card carries, with a live picture of it. An order whose customer wrote her own
  shows them with the card, and a page that prints it at 10 × 15 cm.
- **API.** `greetingCardMessage` on placing an order and on the order itself.
  Migration `20261230200000_order_greeting_card` adds one column that may be
  empty. Deploy the API before the storefront.
- With reduced motion the card is simply there. No new dependency.

### Epic 14.44 — Customer Carts in the Admin (2026-12-30)

Staff can see what people have put in their carts and not ordered.

- **Admin.** A new page, Operations → "Customer carts" (سلات العملاء): each cart
  with its owner, pieces, colors, sizes, total and last change, the latest
  first. Carts of accounts can be searched by name, email or phone, and have a
  button that opens WhatsApp with a reminder already written; staff send it.
  Visitors who have not signed in are listed apart, without a name.
- **API.** `GET /v1/customer-carts` and `GET /v1/customer-carts/counts`, for
  staff with `customers.view`. A cart's token, which opens it, is never sent.
  Prices and the doll discount are worked out as on the cart page. No migration.

### Epic 14.43 — The Homepage in a New Order (2026-12-28)

- **Gone.** The "Character Showcase" cards ("Who are you today?") and the
  "Medical Lifestyle" cards ("A day in the life"), with their fields on the
  admin's "Homepage texts" page. Words staff had written for them are dropped
  the next time that page is saved.
- **Moved.** The art wall comes after the box, and the brand story's book after
  "Doll Dress-Up". The admin lists the sections in the same order.
- The book stands on cream instead of blush, as the section after it is blush.

### Epic 14.42 — The 3D Doll in the First Screen (2026-12-28)

The homepage's three painted characters are gone; the ZA doll stands in their
place, as a 3D model visitors can turn (ADR 0031).

- A sideways drag anywhere in the first screen turns her. Left alone, she
  faces the visitor again.
- A still picture of her shows at once. The model, packed from 3.3 MB to about
  760 KB, downloads after the page has loaded.
- The automatic change every three seconds and the dots above her are gone
  with the old characters. No new dependency.

### Epic 14.41 — Every Cart Line Names Its Color and Size (2026-12-26)

A cart line showed only the product's name and its SKU, so two colors of one
outfit looked the same. The homepage's box puts outfits in the cart color by
color, which made that common.

- **Storefront.** The cart page, the cart drawer and the checkout's order
  summary show each line's color, as a dot with its name, and its size, under
  the product's name. The "Remove" buttons name them too, for screen readers.
  A piece without a color or a size looks as it did before.
- **API.** Each item of `GET /v1/checkout/cart` also has `colorName`,
  `colorHex` and `sizeLabel`, null when the variant has none. The store's
  colors and sizes are read once for the whole cart, and not at all for an
  empty one.
- The site and the API can be deployed in either order: an older site ignores
  the new fields, and the new one does without them.

### Epic 14.40 — The Doll Cabinet, and a Twin for Every Scrub (2026-12-28)

The store's dolls get a home of their own (ADR 0030). A doll is a normal
product ticked for the new placement «خزانة الدمى»; each of its colors is one
doll.

- **Homepage.** The dolls stand in a pharmacy cabinet. The one picked steps out
  of it, beside a prescription («راجيتة») with her name, dose and price, and
  a button that puts her in the cart. Without a doll to show, or switched off,
  the section is not there.
- **A scrub's page** offers the doll in its color, or the nearest to it. Her card
  opens the cabinet on a page of its own, `/dolls`, with her out in front.
- **A doll bought with a scrub can cost less**: an amount off, a percentage off,
  or a price of its own (0 makes her a gift). One doll per scrub. The API works
  it out for the cart and again for the order, where it is `discountTotal`.
  With a scrub in the cart, the cabinet and the card show the lower price.
- **Admin → «الدمى»** (`PRODUCTS_MANAGE`): the discount, every word of the
  prescription for all dolls or for one alone, and both switches, with a
  preview. The discount is off until staff set it.
- **The store's WhatsApp number** is now +964 774 774 4465
  (`DEFAULT_STORE_CONTACT`). Its phone number is as it was.
- The confirmation page lists delivery and discount, so its total adds up.
- **Fixed:** the sizes on a product page showed their ids for a moment before
  their names.
- Deploy the API first: it has a migration (`doll_settings`, and one more
  product placement).

### Epic 14.39 — The Box's Paper as the Homepage's Background (2026-12-27)

- **The first screen shows the print of the paper that lines the shipping
  box**, redrawn for the screen: scrubs, coat, stethoscopes, first-aid cases,
  bottles and stars, faint enough for the headline and the character to stand
  out over it (`PaperPrint`, ADR 0029 §7). It takes the place of the faint ZA
  pattern. The paper inside the box is still the photographed one.
- The clouds, stars, hearts, flower and bow that floated around the character
  are gone, as the print has its own.
- The character and the button cast a small shadow instead of a wide one,
  which looked like a stain on the print and was cut off at the bottom. The
  dots over the character are a deeper pink.
- The site header is plain cream on every page.

### Epic 14.38 — «Pack Your Box» by Hand (2026-12-26)

- **The box is closed until an outfit is picked.** It then opens, moves aside
  and the outfit flies in from its hanger. Taking the last one out shuts it
  again. It no longer starts with an outfit of its own choosing.
- **Outfits can be dragged** from the rail into the box and back, with a
  mouse, a finger or a pen; tapping them works as before.
  - A finger lifts an outfit by pulling it towards the box, or up out of it,
    or by resting on it for a moment. Swiping the rail and scrolling the page
    still work over the outfits (`features/box/carry.ts`).
  - Let go anywhere else, or with the Escape key, it goes back where it was.
  - For visitors who ask for less movement, outfits are where they go at once.
- **The note is beside the box on every screen.** On tablets it is taped
  inside the door, as on computers; on phones it lies over the door. On low
  screens, the page moves until the box and the note are in view.
- **Fixed:** a page that loaded with the box shut moved the keyboard focus down
  to it. It now stays at the top until the visitor shuts the box herself.

### Epic 14.37 — «Pack Your Box» Replaces the Homepage Product Grid (2026-12-26)

The homepage's ten-product grid is now the box the orders really ship in. The
outfits hang on a clothes rail over it; tapping one lays it in the box, in the
store's own printed paper, and closing the box leads to checkout.

- **What is in the box is in the cart.**
  - A piece goes into the cart as soon as its size is known. A new size or
    color changes it there, and taking it out of the box takes it out of the
    cart. The next outfit takes the size chosen last.
  - It works the other way too: a piece removed in the cart, or ordered,
    leaves the box. The cart may hold more than the box.
  - When the cart can't be reached, the box says so and offers to try again.
  - The box holds ten pieces (`MAX_PIECES` in `features/box/contents.ts`),
    which lie in rows once there are more than three. It starts with the
    newest outfit as a suggestion, which isn't in the cart until it is touched.
- **Storefront.**
  - The section shows the products ticked for the same homepage placement as
    before, `TEN_PRODUCTS_SHOWCASE`. A product's first photo in each color
    should show the outfit alone, on white.
  - `/cutouts/v1/<rail|box>/<photos>` draws the outfits: it cuts them out of
    the store's own product photos. A photo that can't be cut out, such as one
    of a model, is shown as a small print. Pictures are kept in memory and,
    in browsers, for a year.
  - The box is the `<za-box>` element (`public/brand/za-box`), which gained
    slots for what lies in it and for the note on its door. Without it, a flat
    box takes its place.
  - The section's few built-in words follow the language of its title.
- **API.** `GET /v1/catalog/storefront/product-options?placement=&limit=`
  lists a placement's products with their colors, sizes, photos and variant
  prices in one request (ADR 0021).
- **Homepage texts.** The section's fields are Arabic by default, with new
  ones for the note and the buttons. In the admin, the placement is now called
  «رتّبي صندوقك».
- **Dependencies.** `sharp`, which Next already brought along, is now also a
  direct dependency of the storefront.

### Epic 14.36 — «Join the Club» Invites Creators to Advertise with the Store (2026-12-26)

The homepage's «Join the club» box asked for an email and said thank you, but
nothing was ever sent or kept. It now invites people with an audience: they
leave their email, their account and how many follow it, and staff contact
them about advertising.

- **Storefront.**
  - One short form near the end of the homepage, and the same one alone on
    `/collaborate`, a link to send to someone the store wants to invite. It
    is also in the footer and the sitemap.
  - The account is a username or a pasted link, which picks its own network.
  - Once the form's labels are written in Arabic, the rest of it is in Arabic
    too and reads from right to left.
- **Admin.** A new page, Collaborations («طلبات التعاون»): each request with a
  link to the account, a ready-written email, a status (new, contacted,
  agreed, not a fit) and a note. It can be searched, and sorted by newest or
  most followers. New requests are counted in the menu and announced on the
  dashboard's first page; no email is sent about them.
- **Homepage texts.** The section's fields are `collaborate.*` instead of
  `newsletter.*`, with the form's labels added.
- **API.**
  - `POST /v1/storefront/collaborations`, five every ten minutes for each
    visitor. The same email and account again renews the first request instead
    of adding another.
  - `GET /v1/cms/collaborations`, `GET /v1/cms/collaborations/counts`,
    `PATCH` and `DELETE /v1/cms/collaborations/:id`, for staff with
    `content.manage`.
  - Only the network and the username are kept, never a link someone typed:
    the admin builds the link to the account itself.
  - One new table, `collaboration_requests` (migration
    `20261226200000_collaboration_requests`).

### Epic 14.35 — Zoom and Move the Instagram Pictures (2026-12-26)

An Instagram post's picture always filled its square from the middle. Tall
pictures, such as phone screenshots of a post, lost heads and words that
way. Staff can now zoom and move each picture in its square, as they do
with product photos.

- **Framing.** `InstagramFraming` in `@za/shared` holds the picture's width
  in squares and how far its middle is moved, in % of the square. The
  picture itself is kept as uploaded, so it can be adjusted again at any
  time. One that was never adjusted fills the square, as before.
- **API.**
  - `PATCH /v1/cms/instagram/posts/:id` sets a post's framing, and
    `POST /v1/cms/instagram/posts` takes one with the picture
    (`framing[zoom]`, `framing[offsetX]`, `framing[offsetY]`).
  - Both lists return each post's `framing`, null until it is set.
  - Three nullable columns on `instagram_posts` (migration
    `20261226160000_instagram_post_framing`).
- **Admin.** «تكبير وتحريك» on each post, and on a new post's picture before
  it is added. It works by dragging, pinching, the wheel, a slider or the
  keyboard, with buttons to fill the square, show the whole picture or
  centre it. 100% just fills the square, and a side that reaches across
  the square always does, so moving a picture never leaves a gap.
  - The gestures moved out of the product photo editor to
    `src/components/photo-framing`, for both editors to use. The product
    editor works as before.
- **Storefront.** The homepage places each picture the same way, and asks
  the image optimizer for enough pixels for its zoom.

### Epic 14.34 — Instagram Posts on the Homepage (2026-12-26)

The homepage's «Follow along» section showed four decorative tiles. It now
shows Instagram posts that staff add in the admin: a picture and a link for
each, the newest four. Nothing connects to Instagram, so no Meta app or
token is needed, and posts are added by hand.

- **API.**
  - `GET /v1/cms/instagram`, `POST /v1/cms/instagram/posts` (a form with
    `link` and `file`) and `DELETE /v1/cms/instagram/posts/:id`, for
    staff with `content.manage`. A fifth post removes the oldest.
  - Links must be to a post, reel or video on Instagram; tracking parts are
    dropped. Pictures are 10 MB at most, their type checked from the bytes.
  - `GET /v1/storefront/instagram` lists the posts and
    `GET /v1/storefront/instagram/media/:id` serves each picture.
  - One new table, `instagram_posts` (migration
    `20261226120000_instagram_posts`), which also holds the pictures.
  - The image type check from product uploads moved to `src/shared/media`,
    for both to use.
- **Admin.** A new «إنستغرام» page under Marketing: add a post, see the ones
  on the homepage, remove one. `apiFetch` can now send a form.
- **Storefront.** Each picture opens its post on Instagram, reels are
  marked, and tiles fill any squares left over. The section still follows
  the Instagram link in «التواصل والحسابات». The pictures go through Next's
  image optimizer (`next.config.mjs` allows the API's media path).

### Epic 14.33 — Every Customer Account on the Customers Page (2026-12-22)

People who signed up on the store didn't appear anywhere in the admin:
«العملاء» only looked up one account at a time, by its exact email, phone
number or id. It now lists every account.

- **API.** `GET /v1/customers` (staff with `customers.view`) lists the
  store's accounts a page at a time, newest first, as
  `{ data, meta: { page, limit, total, totalPages } }`.
  - The database does the paging, sorting and counting, so the list stays
    quick as accounts grow.
  - `?search=` finds accounts by any part of the name or email (every
    word must match: "sara ali"), by any part of the phone number written
    any usual way (0770 123…, +964 770…, 00964…), or by exact id.
  - `?sort=` takes `createdAt` (the default), `name`, `email` or
    `orderCount`, each `:asc` or `:desc`. Anything else sorts newest
    first.
  - Each row has the account's order count. It never carries the password
    hash or the cart token.
  - It replaces the exact-match lookup from Epic 14.32.
- **Admin.**
  - «العملاء» is a table of every account: name, email, phone, orders and
    sign-up date. It shows the total, has a search box that asks once
    typing pauses, sortable columns and pages.
  - Each account opens on its own page (`/customers/:id`) with its
    details, the password reset link card and its order history. Its
    orders link to their pages.
- **Specs.**
  - API: reading the search and sort (12), the database query (7), the
    use case (3) and the route through the request pipeline (4).
  - Admin: the list page (7) and the customer page (3).

### Epic 14.32 — Forgot Password, Phase 1: a Reset Link Sent on WhatsApp (2026-12-19)

Customers had no way back into an account after forgetting its password.
The store sends no email yet, so this first phase works through WhatsApp
and costs nothing: the customer asks the store, and staff send a one-time
link to the phone number on the account. Phase 2 (the link by email,
automatically) waits for an email provider.

- **API.**
  - A new `customer_password_reset_tokens` table. Its migration
    (`20261219150000_customer_password_reset_links`) runs by itself when the
    API starts.
  - `POST /v1/customers/:id/password-reset-link` (staff with
    `customers.view`) creates a link and returns its secret, its expiry and
    the account's phone number. The secret is 32 random bytes and only its
    SHA-256 is stored. A link lasts 30 minutes, and a new one cancels the
    customer's earlier unused links. An account without a phone number is
    refused with `CUSTOMER_HAS_NO_PHONE`. Each link is logged with the
    staff member who made it.
  - `POST /v1/customers/auth/reset-password` (public, 10 an IP per 15
    minutes) sets the new password. A link works once, even with two
    requests at the same moment. A password that's too weak doesn't use the
    link up. Afterwards every session of the account is signed out. An
    unknown, used or expired link gets `PASSWORD_RESET_LINK_INVALID` (400).
  - `GET /v1/customers?search=` finds accounts by email, phone number (an
    Iraqi mobile written any common way) or id. Exact matches only.
- **Storefront.**
  - «Forgot your password?» on the sign-in page leads to a page that opens a
    WhatsApp chat with the store, with the account's email in the message.
    Without a store WhatsApp number it points to the contact page.
  - `/reset-password` takes the link's secret from the address's
    `#fragment`, which never reaches a server or a log, then removes it from
    the address bar. The page sends no referrer and isn't indexed.
- **Admin.**
  - «العملاء» now searches by email, phone or customer id (it took an id
    only). When several accounts share a number, staff choose one.
  - A «نسيت كلمة المرور» card creates the link and opens WhatsApp to the
    account's own number, with the link in the message (in the dashboard's
    language). The link is never shown as text.
- **Specs.**
  - API: creating a link (3), setting the password (6), search (4) and the
    public route through the API's own request pipeline (3).
  - Storefront: the forgot-password page (2) and the reset form (6).
  - Admin: the reset-link card (2).

### The Company's Phone Number by Default (2026-12-21)

- Until staff save other contacts, the store shows the company's number,
  +964 776 279 0234, as its phone and its WhatsApp: in the footer, on the
  contact page, on the WhatsApp buttons for orders and on the
  forgot-password page. New invoice settings print it too.

### Epic 14.31 — The Book Tells the Brand Story; Store Contacts; WhatsApp on Orders (2026-12-19)

The homepage book no longer shows products. It tells ZA's story in words,
written from the admin (client request: a booklet for the brand's story).
The support email, phone numbers, address and social accounts are now set
in the admin too, and anything left empty leaves no trace on the store.
Customers and staff can start a WhatsApp chat about an order in one tap.

- **The story** (`@za/shared` `brand-story.ts`).
  - The book has a cover, an inside cover, 1 to 12 story pages and a
    closing quote. Each story page has a small line, a title and a
    passage. The last page has a shop button and «Read again».
  - Character limits keep a full page readable on a phone, even in the
    widest Arabic fonts. The small line allows 30, the title 40, the
    passage 240, the quote 150 and the last page's title 40.
  - With an odd number of pages, a decorated page is added, so the quote
    always faces the last page.
- **Contacts** (`@za/shared` `store-contact.ts`).
  - Each field is optional: an email, a phone, a WhatsApp number and a
    one-line address.
  - Up to one account on each of eight networks, in the order staff
    choose: Instagram, TikTok, Facebook, Snapchat, X, YouTube, Telegram
    and Threads.
  - Iraqi mobiles are stored as +964…. A pasted link or a bare
    `@username` becomes the account's address, and a link must be on that
    network's own site.
- **API.**
  - The new tables `brand_stories` and `store_contacts` hold one JSON
    document per store. Their migration
    (`20261219120000_brand_story_and_store_contact`) runs by itself when
    the API starts. With no row, the defaults in `@za/shared` are used.
  - `GET` and `PUT /v1/cms/brand-story` and `/v1/cms/store-contact` need
    `content.manage`. `GET /v1/storefront/cms/brand-story` and
    `/v1/storefront/cms/store-contact` are public.
  - A story or contact that breaks the rules is refused with
    `BRAND_STORY_INVALID` or `STORE_CONTACT_INVALID` (400). Each problem is
    listed with its field.
  - The homepage texts lose the lookbook section. The dev seed sets sample
    contacts.
- **Storefront.**
  - The book shows the story only, with no products or photos. A passage
    that doesn't fit its page steps down in size, page by page.
  - The footer and the contact page show only what is set. The made-up
    email and phone are gone. The contact form appears only when there is
    an email. Without one, a WhatsApp card takes its place.
  - When a WhatsApp number is set, a «Chat on WhatsApp» button appears on
    order tracking, the account's order page and the order confirmation.
    The order number is already in the message.
- **Admin.**
  - «قصة البراند» (`/brand-story`) and «التواصل والحسابات»
    (`/store-contact`) are new sidebar links in the Marketing group.
  - The story page edits every text in the book and adds, removes and
    reorders pages. It shows which pages face each other when the book
    opens.
  - The contacts page adds, removes and reorders social accounts, and
    shows where each link will open.
  - The order page has a WhatsApp button for the customer. When the
    delivery phone differs, there is a second one for the recipient. Each
    opens a greeting with the order number.
  - Products can no longer be placed in «The Book (ZA Edit)».
- **Specs.**
  - API: the use cases (5 for the story, 4 for the contacts), and the four
    routes through the API's own request pipeline (4 and 3).
  - Storefront: the book (8), the contact page (3), the footer (2) and the
    order help (2).
  - Admin: the story form (7), the contacts form (5) and the WhatsApp
    button (2).

### Epic 14.30 — Arabic Store Fonts (2026-12-13)

Arabic text on the storefront now has its own fonts, chosen to sit beside
ZA's (client request: as many fitting fonts as possible, Arabic first).
Staff pick them on a new admin page. ZA's English fonts (Fraunces, Nunito
Sans and Caveat) stay as they are.

- **27 Arabic fonts for three uses** (`@za/shared` `store-fonts.ts`), all
  from Google Fonts. Some fonts serve more than one use.
  - Headings, beside Fraunces: 16 fonts. Recommended: El Messiri.
  - Text and buttons, beside Nunito Sans: 16 fonts. Recommended: Rubik.
  - Handwritten touches, beside Caveat: 6 fonts. Recommended: Aref Ruqaa.
  - Each font was compared beside ZA's own. Nastaliq, Quran and colour
    fonts, and very heavy or code-like display fonts, were left out.
- **API.**
  - A new `store_fonts` table holds one JSON document per store. Its
    migration (`20261213140000_store_fonts`) runs by itself when the API
    starts.
  - Only the uses that differ from the recommended fonts are stored.
  - `GET` and `PUT /v1/cms/store-fonts` need `content.manage`.
    `GET /v1/storefront/cms/store-fonts` is public.
  - `PUT` takes `{ fonts: { display, body, script } }`. A font that is not
    on that use's list, a missing use or an extra field is refused with
    `VALIDATION_FAILED` (400).
- **Storefront.**
  - Every page reads the choice on the server and keeps it for a minute,
    so the static pages stay static. A saved choice shows within a minute
    or two. If the API can't be reached, the recommended fonts are used.
  - Each font stack is ZA's font, then the Arabic font: Latin letters keep
    ZA's look and Arabic letters get the chosen font. This replaces the
    device's own Arabic font (Epic 14.29).
  - `next/font` serves all 27 fonts from the store itself (the CSP stays
    `font-src 'self'`). A browser downloads only the fonts a page uses.
  - Arabic text has no letter-spacing, which would pull joined letters
    apart. Arabic headings and handwriting get a little more line height,
    so wrapped lines don't touch.
- **Admin.** «خطوط المتجر» is a new sidebar link in the Marketing group
  (`/store-fonts`).
  - A live preview shows a section of the store in the chosen fonts. A box
    tries your own text in every font.
  - Each use has a tab with its fonts as cards: the name, a sample beside
    ZA's English font and a short description. The recommended font is
    marked, and one button brings it back.
  - An unsaved-changes bar appears, leaving with unsaved changes asks
    first, and a link opens the store.
- **Specs.**
  - API: the use cases (4), and the two routes through the API's own
    request pipeline (4).
  - Storefront: the font stacks (3) and reading the choice (3).
  - Admin: the page's form (5).
- No new dependencies (`next/font` is part of Next.js).

### Epic 14.29 — Homepage Texts Editor (2026-12-13)

Staff can now change the words of every homepage section from the admin:
the book (The ZA Edit), the art wall and all the others (client request).
The pictures, the products and the page's layout stay as they are.

- **One list of texts** (`@za/shared` `homepage-texts.ts`). It holds the 83
  editable texts in 12 sections, in page order. Each has its original
  English text and a length limit: labels 40 characters, lines 120,
  paragraphs 400. The API, the storefront and the admin all read this list.
  An empty text shows the original, spacing is tidied to one line, and
  unknown keys are dropped.
- **API.**
  - A new `homepage_texts` table holds one JSON document per store. Its
    migration (`20261213120000_homepage_texts`) runs by itself when the API
    starts.
  - Only the texts that differ from the originals are stored. A later change
    to an original therefore still reaches every text nobody edited.
  - `GET` and `PUT /v1/cms/homepage-texts` need `content.manage`, like the
    CMS pages. `GET /v1/storefront/cms/homepage-texts` is public.
  - A text over its limit is refused with `HOMEPAGE_TEXT_TOO_LONG` (400),
    which names the field.
- **Admin.** «نصوص الصفحة الرئيسية» is a new sidebar link in the Marketing
  group (`/homepage-texts`).
  - There is one card per section, in page order. Each card says where its
    section sits, and each field says where its text shows.
  - An edited field shows its original text and a button to restore it. A
    whole section can be restored too.
  - An unsaved-changes bar appears, leaving with unsaved changes asks first,
    and a link opens the homepage.
  - `HOMEPAGE_TEXT_TOO_LONG` has an Arabic message.
- **Storefront.**
  - The homepage loads its texts on the server with the rest of the page, so
    the old text never flashes. It shows the originals if the API can't be
    reached.
  - Every editable text has `dir="auto"`, so Arabic reads right to left.
  - The storefront's fonts are Latin-only, so Arabic text shows in the
    device's own Arabic font.
  - The book's first-page title no longer counts the pieces. It now reads
    "Soft pieces, one calm shift".
  - The hero's second line is not editable: only screen readers read it.
- **Specs.**
  - API: the use cases (5), and the two routes through the API's own request
    pipeline (4).
  - Storefront: the lookbook, newsletter and rotating artwork (3 new, 2
    updated).
  - Admin: the form (6) and its helpers (4).
- No new dependencies.

### Epic 14.28 — Product Photos Shown Whole (2026-12-13)

The store's photos are 3:4 portraits of a whole scrub set on white
(1088×1446), but every frame on the storefront was square and filled itself
(`object-cover`), so about 12% of each photo was cut off at the top and at
the bottom: the neckline and the hems (client request).

- **Storefront, one rule for every product photo**
  (`features/products/photo-frame.ts`). Frames are 3:4, the photos' own
  shape. The photo is contained, so it is never cropped, whatever shape a
  later upload has. It is multiplied onto the frame's blush, so its white
  background takes the frame's colour instead of showing as a white box.
  This applies to the product card (grids, rails, the art wall, the story
  section and the dress showcase), the product page gallery (the main photo,
  now `fill` with `sizes`, and 48×64 thumbnails), the hero polaroid and the
  lookbook's photo page. The loading skeletons match the new shape. A white
  garment would take a blush tint, so the frame colour should change if
  white pieces arrive.
- **Photo descriptions.** The admin filled a photo's description from its
  file name, so photos uploaded with random names were described to screen
  readers and search engines as "64078d9c 9d24 4034 …". `@za/shared` gains
  `isGeneratedName()` (UUIDs, hashes, database ids, digits only, `IMG_1234`,
  `Screenshot …`), `defaultPhotoAlt()` and `photoAltText()`.
  - **Storefront.** A blank or generated description becomes
    "<product> – <color>" (for example "زايرا-Zayra – اسود"). This fixes the
    photos already uploaded without uploading them again.
  - **Admin.** An upload with a generated name gets the product's name.
    Choosing a photo's colour turns an automatic description into
    "<product> – <color>", and a description typed by hand is kept. A saved
    generated description shows as "<product> – <color>" and is stored the
    next time the photos are saved.
- Specs: `product-gallery.spec.tsx` (two new) and the admin builder's
  `logic.spec.ts` (three new).

### Epic 14.27 — Delivery to Every Governorate; Fix a Color or Size in Place (2026-12-13)

Two client requests: shoppers were told their governorate can't be shipped
to although every governorate was in a delivery zone, and a color or size
added with a wrong name or shade could not be corrected from the product
builder.

- **Why checkout refused every governorate.** A shopper's governorate needs
  an active zone that contains it, plus an active rate for that zone on an
  active delivery method. The store had zones but no delivery method and no
  rates, which were two separate admin pages, so every order was refused.
  Three governorates were also typed with spellings the checkout doesn't use
  ("Duhok", "Salah al-Din", "Qadisiyyah" for Dohuk, Saladin, Diwaniyah).
- **Admin, Shipping → Delivery zones.** Governorates are now a checklist of
  the 18 checkout governorates (Arabic names, select all / clear) instead of
  free text. A zone saved with another spelling opens with the right boxes
  ticked, and a name that is no governorate is flagged and dropped on save.
  The form also takes the **delivery fee** (required, 0 = free) and an
  optional free-delivery threshold. The table shows the fee a shopper pays
  ("No fee yet" otherwise) and sums up a full zone as "All governorates (18)".
  A notice above it lists the governorates shoppers can't order from yet,
  or says that all 18 are covered.
- **API, zone fee.** `POST`/`PATCH /v1/shipping/zones` accept optional `fee`
  and `freeShippingThreshold`. With a fee, `ZoneDeliveryFeeService` sets and
  switches on the zone's rate on the store's main delivery method: the first
  active one by name; if all are off, the first one, switched back on; if
  there is none, a new "Standard Delivery" (2–5 days). The Methods and Rates
  pages still work for stores that want several speeds.
- **API, governorate names.** `@za/shared` gains `canonicalGovernorate()` and
  `isSameGovernorate()`. They ignore case, Arabic letter variants, "al-"/"ال"
  and "governorate"/"محافظة", and know the common other spellings, the Arabic
  names and the capitals (Halabja counts as Sulaymaniyah, which is what the
  checkout lists). A zone matches a shopper's governorate however it was
  typed, since zones are now matched in memory instead of by an exact array
  lookup. Saving a zone stores the checkout's names, and a zone with no
  governorate left is refused (`ZONE_GOVERNORATES_REQUIRED`).
- **Admin, product builder → Variants step.** Each color and size chip has a
  pencil button that opens an editor under the chips: rename, change the
  shade (picker or hex) of a color, or delete it after an inline "Yes,
  delete" confirmation. A change shows on every product with that color or
  size. Deleting one that is ticked in the unsaved draft also takes it out
  of the draft. The Colors and Sizes pages already had edit and delete.
- **API, safe deletes.** `DELETE /v1/catalog/colors/:id` and `/sizes/:id`
  now refuse (409 `COLOR_IN_USE` / `SIZE_IN_USE`, with the number of
  products) while a product still sells that color or size. Before, the
  database blanked the color or size of those variants and left them
  unlabelled. The message says to untick it on those products first, or to
  rename it instead.
- Specs: `delete-color.use-case.spec.ts`, `delete-size.use-case.spec.ts`,
  `update-shipping-zone.use-case.spec.ts`, `zone-delivery-fee.service.spec.ts`
  and the admin's `features/shipping/coverage.spec.ts` (all new), plus
  `create-shipping-zone.use-case.spec.ts` and `shipping-zone.entity.spec.ts`.

### Epic 14.26 — Products: a Note for Each Color (2026-12-11)

The store can now attach a short note to any color of a product (a later
delivery, limited stock), and shoppers see it on the product page when they
pick that color (client request).

- **Admin, product builder → Variants step.** Under the color chips, each
  color the product comes in has an optional note field (200 characters at
  most), so a note goes in right where the color is added. It saves with the
  variants (they go first, since a note is only accepted for one of the
  product's colors). Clearing the text removes the note, and an unticked
  color's note is not sent. The review step's preview lists the notes under
  the swatches.
- **Storefront, product page.** The picked color's note shows under the
  swatches in a soft gold box with an info icon. It is announced to screen
  readers and takes its own text direction, so Arabic reads right to left.
  A color with no note shows nothing.
- **API.** New table `product_color_notes` (one note per product and color;
  deleting the product or the color deletes it), migration
  `20261211120000_product_color_notes`. New admin endpoints `GET`/`PUT
/v1/catalog/products/:productId/color-notes` (`products.view` /
  `products.manage`); the PUT replaces the whole set, trims notes and drops
  blank ones, and rejects an unknown color, a color the product isn't sold in,
  or two notes for one color. Shoppers get the notes as `colorNotes` in the
  public product detail (`GET /v1/catalog/storefront/products/:slug/detail`),
  which only serves Active products; the admin `GET /v1/catalog/products/:id/detail`
  carries them too.
- Notes are per product, not on the color itself: the same shade can be late
  for one product and in stock for another.
- Specs: `set-product-color-notes.use-case.spec.ts` (new),
  `get-public-product-detail.use-case.spec.ts`, the builder's `logic.spec.ts`,
  `variant-picker.spec.tsx` (new) and `add-to-cart-form.spec.tsx`.

### Epic 14.25 — Storefront: Fewer Controls, a Smoother Hero (2026-12-11)

The store shows a handful of products, and the pages themselves group them,
so the navigation and filtering built for a large catalog came out
(client request).

- **Header.** No menu button: the side menu, and the search box inside it,
  are gone. The logo sits in the middle, with account and bag on the right.
- **Shop and category pages.** No filter panel (brand, color, size, price,
  featured/best sellers/new arrivals), no Filters button on phones, and no
  Sort by. The products fill the full width. Filter and sort parameters in
  an old link (`?brandId=`, `?sort=`) still apply.
- **Footer.** The Shop column links only to Shop. Categories and
  Collections are no longer linked from anywhere; the pages still exist.
- **Empty product list** now reads "New pieces are on the way. Check back
  soon." instead of suggesting filters that no longer exist.
- **Hero looks change by an in-place dissolve.** Before, the old look
  vanished at once and the next one faded up from below after a short gap.
  Now all three looks stay on the page (loaded with it), the incoming one
  fades in on top over 600ms on the brand curve, and the outgoing one fades
  out under it 150ms later. Since the three share one pose, she stays put
  and only the outfit and hair change. The float no longer restarts on
  every change, and the swipe spring-back and position dots use the brand
  carousel timing (350ms). Still every 3 seconds.
- Removed: `mobile-nav`, `menu-icon`, `search-bar` (and its spec),
  `filters-panel`, `lib/nav-items`. Spec: `brand-hero.spec.tsx` checks that
  every look stays mounted and only the shown one changes.

### Epic 14.24 — Admin: Recover a Lost Super Admin Password (2026-12-04)

The production seed creates the Super Admin once and never changes its
password, so a forgotten password locked the owner out of the dashboard.

- Set `ADMIN_PASSWORD_RESET=true`, with `BOOTSTRAP_SUPER_ADMIN_EMAIL` and a new
  `BOOTSTRAP_SUPER_ADMIN_PASSWORD` (10+ characters), in the hosting dashboard
  and restart. The API gives that account the new password, re-activates it,
  makes it Super Admin and signs out its sessions — or creates it if no
  account has that email. Then set the flag back to `false`.
- Off by default; a problem (missing email, short password) is logged and
  never stops the API from starting. The password is never logged.

### Epic 14.23 — Checkout: WhatsApp Phone Verification Removed (2026-12-04)

Ordering needs a signed-in account and nothing else: no phone code and no
email confirmation, in every environment (product decision). This replaces
14.22's "switch the WhatsApp code off for testing".

- **API.** The `phone-verification/request` and `confirm` routes,
  `GET /v1/checkout/settings`, the `CHECKOUT_PHONE_VERIFICATION` setting and
  the mock WhatsApp sender are gone. `PlaceOrderUseCase` still refuses an
  order without a customer and still checks the phone is a valid Iraqi
  number (stored as +964…). A leftover `CHECKOUT_PHONE_VERIFICATION` value in
  an environment is ignored.
- **Database.** Migration `20261204090000_drop_phone_verification_codes`
  drops the `phone_verification_codes` table (short-lived, single-use codes;
  nothing worth keeping).
- **Storefront.** Checkout no longer shows "Send code" or a code field;
  "Place order" only waits for the delivery fee.
- The API integration tests now order through the account
  (`POST /v1/customers/me/orders`) instead of the removed guest route.

### Epic 14.22 — Checkout: Accounts, Nationwide Delivery, Saved Phone and Address (2026-11-07)

- **Delivery to every governorate.** All 18 governorates, Basra included, can
  be ordered to, at 5,000 IQD everywhere (product decision; prices stay
  editable per zone in Admin → Shipping). The fee logic is unchanged; the
  lookup now uses, among the active zones listing a governorate, the first
  one that prices the chosen delivery method — before, the first zone found
  won even when it had no price, which blocked Basra. The seed adds a
  "Rest of Iraq" zone for the 17 governorates besides Baghdad.
- **An account is needed to order.** Guests still browse and fill a cart;
  "Proceed to checkout" sends them to sign in (with a note that their cart
  is kept, and a link to register instead), and either way brings them back
  to their cart, merged into their account. Orders are placed with
  `POST /v1/customers/me/orders` and linked to the account; the public
  `POST /v1/checkout/place-order` and `card-sessions` routes are gone, and
  `PlaceOrderUseCase` refuses an order without a customer. Return paths
  after signing in only accept pages on this site.
- **Phone.** A mobile number is required to register (an Iraqi number,
  stored as +964…). Checkout fills it in; it can be changed for one order,
  and becomes the account number only if the customer ticks the box. The
  account page checks the number the same way.
- **Address.** Checkout starts from the default saved address. After the
  order, the address entered becomes the account's default saved address
  (updating the one the form started from, reusing an identical one, or
  adding it). Each order keeps its own copy.
- **WhatsApp code (OTP) can be switched off for testing.**
  `CHECKOUT_PHONE_VERIFICATION=required|off` (default `required`); `off`
  is refused in production — the API will not start — and production is
  always treated as `required`. `GET /v1/checkout/settings` tells the
  storefront whether to show the code step. The verification flow itself is
  unchanged.
- Cash on Delivery stays the only payment method.

### Epic 14.21 — Admin: One Guided Product Builder (2026-11-07)

Setting up a product no longer means hopping between separate Details,
Variants and Media tabs (and copying variant IDs into Inventory to add
stock). Creating and editing a product now happen in one guided builder.

- **Four steps, in order:** Details → Variants & stock → Photos → Review &
  publish. A progress bar and step list show where you are, what is done,
  what needs attention and what has unsaved changes. Later steps unlock once
  the product exists; after that any step can be visited, and nothing typed
  is lost by moving between steps (or to the Specifications/Tags tabs).
  Leaving the page with unsaved work asks first.
- **Variants & stock:** tick the colors and sizes and the builder lays out
  every combination with a suggested SKU (`ZAYRA-PINK-M`), an optional price
  override and an on-hand stock count, with "apply to all" for price and
  stock. New colors and sizes can be added inline. Missing or repeated SKUs
  and barcodes (letter case ignored), duplicate color+size pairs, a 0 price
  override, and stock below what carts already hold are flagged on the row
  before anything is sent. Unticking a color or size of a saved product
  lists the variants (and stock) that saving would remove, with "Keep them".
- **Photos:** drag-and-drop upload, the first photo becomes the cover, alt
  text pre-filled from the file name and required, reorder, and each photo
  can be tied to one of the product's own colors, with a per-color count
  that highlights colors without a photo of their own.
- **Review & publish:** a storefront-style preview and a checklist (required
  vs recommended). Publish saves any unsaved step first and only goes live
  when the required items pass; Save as draft, Unpublish and Archive are
  there too.
- **API (all-or-nothing, every problem reported per row):**
  `PUT /catalog/product-variants/by-product/:productId` replaces a product's
  variant set in one transaction (kept variants keep their stock and order
  history; SKUs can even be swapped between them);
  `POST /inventory/stock/levels/query` and `PUT /inventory/stock/levels`
  read and set several variants' stock at once, recorded as RECEIVE /
  STOCKTAKE_CORRECTION movements. Photos can only be assigned to a color the
  product has (`MEDIA_COLOR_NOT_ON_PRODUCT`). Domain errors can now carry
  `details`. Fixed a race where reading and setting a new variant's stock at
  the same time failed with a 500.
- Admin: optional `NEXT_PUBLIC_STOREFRONT_URL` (default
  `http://localhost:3000`) so previews can show images stored as storefront
  paths. No new dependencies; no database migration.

### Epic 14.20 — The Arabic Tagline Rises as You Scroll (2026-10-09)

The calligraphy card on the homepage now reveals its lettering as the visitor
scrolls down, adapted from VengeanceUI's `staggered-grid` (MIT) and rebuilt
without gsap.

- **Effect:** the artwork is cut into nine vertical strips that rise from
  below and fade in, the middle ones first and the outer ones a beat later,
  driven by scroll position: complete once the card reaches the middle of the
  screen, and running backwards when scrolling up. Once settled, the whole
  image is shown, so there are no seams.
- **Strips, not characters:** the original splits text into letters; the
  tagline is Arabic lettering, whose joined letters would break if cut apart.
- **Accessibility:** the whole artwork keeps its Arabic text as the alt; the
  strip copies are `aria-hidden`. With `prefers-reduced-motion`, or without
  scripts, the card simply shows the artwork.
- Files: `staggered-reveal.tsx` (+ spec), used by `calligraphy-card.tsx`.
  No dependencies added.

### Epic 14.19 — The ZA Edit: a Page-Turning Product Lookbook (2026-10-08)

A new homepage section, between the product grid and Doll Dress-Up, shows
three products as a 3D book. Adapted from VengeanceUI's `interactive-book`
(MIT), rebuilt without framer-motion.

- **Content:** a plum cover, an inside cover with the logo, an intro page,
  then one spread per product (photo on the left; name, price with any
  discount struck through, description and "Shop this piece" on the right),
  a closing note with the brand philosophy, and an end page with "Shop all"
  and "Read again". Takes the first three pooled products (featured, best
  sellers, new arrivals); with fewer it shows what exists, with none the
  section is omitted. Descriptions lay out by their own direction, so the
  Arabic Zayra Scrub copy sits right-aligned.
- **No buttons:** tap the right page to turn forward, the left page to turn
  back (the left page of the first spread closes the book); or drag, and the
  sheet follows the finger or mouse, turning if it is more than about 30%
  of the way and springing back otherwise. Dragging the cover opens it.
  Links and buttons inside pages still work, and a drag that starts on one
  does not press it.
- **Hint:** until the visitor has turned a page, the outer edge of each page
  lifts a little and breathes, casting a soft shadow; the closed cover does
  the same. (A curled-corner hint was tried and dropped.)
- **Without a pointer:** arrow keys and Escape work while the book has focus;
  Previous/Next buttons appear only when tabbed to. Only the visible faces
  are focusable and exposed to assistive technology (`inert`/`aria-hidden`
  on the rest). With `prefers-reduced-motion` pages change instantly and
  nothing nudges. On narrow screens the book scales down to fit and stays
  centered.
- Files: `book.tsx` (generic book), `product-lookbook.tsx` (the section),
  specs for both; `book-lift-*` keyframes in `tailwind.config.ts`.

### Epic 14.18 — Doll Dress-Up: Fluid Backdrop and a Centered Product (2026-10-08)

- **Fluid morph background** behind Doll Dress-Up, adapted from VengeanceUI's
  `fluid-morph-bg` (MIT): seven organic shapes breathe between two outlines
  in translucent blush, rose and lavender over the lavender surface. The
  morph is the browser's own SVG `<animate>`, so no JavaScript runs per
  frame; it pauses off screen and is a still picture under
  `prefers-reduced-motion`. Decorative (`aria-hidden`, no pointer events).
  The path data is taken unchanged from the source into
  `fluid-morph-paths.ts`; a spec checks every pair stays morphable.
- **The product under the looks is centered.** The grid now uses auto-fit
  tracks (at most one card wide) with `justify-content: center`, so a lone
  product, or any count short of a full row, sits in the middle.

### Epic 14.17 — Shop Now: a Peek-a-Boo Button (2026-10-08)

The hero's "Shop now" link is now a `CreepyLink`, adapted from VengeanceUI's
`creepy-button` (MIT) without framer-motion and restyled for ZA (plum cover
over a pink base, round friendly eyes).

- Mouse: the cover tilts open on hover and the pupils follow the cursor.
  Touch: no tracking (no hover); pressing tilts the cover slightly.
  Keyboard: focusing it opens it with the standard focus ring.
  `prefers-reduced-motion`: no tilt, no blink, the pupils stay put.
- It is still a real link (`next/link`) to `/shop`, named once for assistive
  technology (the eyes and the sizing copy are `aria-hidden`).
- `usePrefersReducedMotion` is now one shared hook (`use-autoplay.ts`),
  used by the hero, Rotating Artwork, Dress-Up and these components.
- No dependencies were added. The three effects above all replace the
  library their originals need (`framer-motion`) with
  CSS, SVG animation and `IntersectionObserver`. Two other effects from the same
  collection were tried and removed at the client's request (an ASCII-art
  footer, and the same effect on the Arabic calligraphy).

### Epic 14.16 — Instagram Account Linked (2026-10-06)

The store's Instagram account is `@za_store0`
(`https://www.instagram.com/za_store0`).

- **`lib/social.ts`** holds the handle and URL. The share link the client
  sent carried a `stkn` tracking token; it is left off.
- **Homepage "Follow along":** the placeholder handle `@zastore` is now
  the real one and links out, and a "Follow us on Instagram" button sits
  under the tiles. The tiles are still decorative (no live feed) and are
  now hidden from assistive tech.
- **Footer:** an Instagram link under the brand blurb.
- Links open in a new tab with `rel="noopener noreferrer"`.
- Not done: the Instagram link is not in the contact page, the structured
  data (`sameAs`), or the share-card metadata.

### Epic 14.15 — Doll Dress-Up Auto-Advance (2026-10-06)

Doll Dress-Up now moves to the next look by itself every 3 seconds (and
still swipes/drags and takes the arrow keys).

- **Holds still** during a drag, while the pointer is over the **product
  grid** (the grid changes with the look, so a card would otherwise be
  swapped out from under a click), while the carousel has **keyboard
  focus**, in a background tab, with a single look, and for visitors with
  `prefers-reduced-motion`. A swipe restarts the countdown.
  The pointer over the portrait row itself does not pause it.
- **Heads-up:** on desktop, a mouse resting over the product cards stops
  the rotation until it moves away; remove `isHoveringProducts` in
  `dress-showcase.tsx` if that is not wanted.
- **`useAutoplay`** (`components/brand/use-autoplay.ts`) is the shared
  interval/visibility/reduced-motion logic, now also used by the hero and
  Rotating Artwork (no behaviour change; `hasKeyboardFocus` replaces
  Rotating Artwork's inline focus-visible check). It tolerates a missing
  `matchMedia`.
- Dress-Up spec covers the 3s cadence and wrap-around, reduced motion, a
  single look, the swipe restart, the grid hover hold and the keyboard
  focus hold.

### Epic 14.14 — Swipe Everywhere: No Carousel Buttons (2026-10-06)

Character Showcase, Doll Dress-Up and Rotating Artwork no longer have
arrow buttons; they move by dragging.

- **`useSwipe`** (`components/brand/use-swipe.ts`): the pointer-drag logic
  first written inside the hero, now shared. Mouse and touch; the content
  follows the pointer, commits past 50px, springs back otherwise, leaves
  vertical scrolling alone, and a drag that starts on a link does not
  follow it. The hero uses it too (no behaviour change; its spec still
  passes).
- **Doll Dress-Up** and **Rotating Artwork** swipe the active slide and
  wrap around; the old preview thumbnails and the dot "tabs" are now
  visual only. Rotating Artwork keeps its 4.5s auto-rotation, which also
  holds during a drag, restarts after a swipe, pauses on hover and for
  keyboard focus (not for a mouse press), and stops under reduced motion.
- **Character Showcase** is a native scrolling row, so touch already
  swiped it; the mouse now gets click-and-drag (`useDragScroll`), with
  snapping and smooth-scroll switched off mid-drag and back on at release
  so it settles on a card. The wheel still scrolls it.
- **Keyboard:** Dress-Up and Rotating Artwork are focusable groups that
  take the left/right arrow keys and announce the current label, so they
  stay usable without buttons. The hero is purely decorative and is not.
- **Discoverability:** with the arrows gone, only the position dots and the
  cards running past the edge hint that these move. Say so if a visible
  "drag" cue is wanted.
- `src/test-utils/pointer-event.ts` polyfills `PointerEvent` (jsdom has none)
  for the component specs that import it.

### Epic 14.13 — Checkout: No Delivery Method Choice (2026-10-06)

The "Delivery method" card on the checkout page is gone.

- **The order API is unchanged and still needs a method** (it prices and
  ships against `shippingMethodId`). The page now picks one itself:
  `useAutoShippingMethod` (`features/shipping/api.ts`) asks every active
  method for a quote to the entered governorate, in the order the API
  lists them, and uses the first that can deliver there. It never settles
  on a later method while an earlier one is still undecided, and the
  quotes are requested once typing pauses for 400ms (one request per
  method).
- **Shipping row and total** in the order summary come from that quote.
  "Calculating shipping fee…" shows under the address while it runs; if no
  method delivers to the governorate, the message appears under the
  Governorate field and the order cannot be placed.
- **Which method wins is the API's order, not a business rule.** With a
  single real method this is simply that method. The local database also
  holds seven rows from earlier E2E runs (four of them without any rate);
  they are skipped here only because they cannot quote, and are worth
  deleting in the admin before launch. If the store ever needs "cheapest"
  or a flagged default method, that belongs in the API, not here.
- `useShippingRateQuoteQuery` (single method) was replaced by the new hook;
  nothing else used it. Specs: `features/shipping/api.spec.tsx`, and the
  checkout page spec now covers the missing field, the fee row and the
  blocked order.

### Epic 14.12 — The Real ZA STORE Logo (2026-10-06)

The client supplied the actual logo (a geometric line monogram of Z and A
over "ZA STORE", black on lilac, with an Instagram handle at the bottom)
and asked for it to replace the type-built wordmark.

- **Artwork:** background removed with Canva, cropped to the monogram and
  the "ZA STORE" wording (the handle is cropped out), exported as a
  transparent PNG at 800x1000 to `apps/storefront/public/brand/za-logo.png`
  (the same scratch Canva design as Epic 14.9, page 3). It is a raster
  made from a 720px-wide source; a vector (SVG) master from the client
  would be sharper at large sizes.
- **`Logo`** now renders it: `wordmark` (header, footer) is the image
  sized by height, `compact` (hero corner badge) is the image inside the
  petal circle. The type-built `primary` lockup is untouched but unused.
  The `tone` prop no longer affects wordmark/compact (the artwork is
  fixed black), which is fine on the cream surfaces it sits on.
- At header size (44-48px tall) the "ZA STORE" wording is too small to
  read; the monogram carries the mark there. It reads fully in the footer.

### Epic 14.11 — Hero Looks: Swipe and Auto-Advance (2026-10-05)

The hero's three looks are no longer changed with arrow buttons.

- **Swipe/drag:** a horizontal drag anywhere on the hero (mouse or touch)
  moves the character with the pointer and commits to the next/previous
  look past 50px, wrapping around; shorter drags spring back. Vertical
  scrolling is untouched (`touch-action: pan-y`), and a drag that starts
  on the Shop-now link does not also follow it.
- **Auto-advance every 3 seconds.** The countdown restarts after each
  swipe, and holds still during a drag, in a background tab, and for
  visitors with `prefers-reduced-motion` (ADR 0029 §10) — those visitors
  can still swipe.
- **Arrow buttons removed.** Three small dots above her head show which
  look is showing; they are decorative, not controls. Because the looks
  are decorative images (empty alt text) and the only way to change them
  is now a pointer gesture, keyboard-only users cannot switch looks; the
  rotation continues on its own.
- Spec: `brand-hero.spec.tsx` (autoplay, wrap-around, reduced motion,
  swipe both ways, short drag, countdown restart, link suppression).

### Epic 14.10 — Header: Light-Only, Three Controls (2026-10-05)

Header/navigation only; the hero, artwork, typography and the rest of the
homepage are untouched.

- **No more black bar.** The black bar the client saw was the dark theme
  (picked up from the OS or the stored toggle). The header now uses the
  hero's own `brand-pattern-low` cream surface with a dashed petal
  hairline, so it reads as the top edge of the illustrated page.
- **Dark mode removed from the storefront.** The toggle is gone from the
  header and the root layout no longer runs `ThemeInitScript`; `<html>`
  is fixed to `data-theme="light"`, so a stored `za-theme` or an OS dark
  preference has no effect. The inert `dark:` utility classes elsewhere
  in the storefront were left alone (they cannot apply). `ThemeToggle`
  and `ThemeInitScript` remain in `@za/ui` because the admin app uses
  them.
- **Wishlist button removed from the header** and its component
  (`wishlist-icon-button.tsx`) deleted. The wishlist itself is unchanged
  and still reachable from the account page, the footer and the product
  cards' heart button.
- **Three controls:** menu (left), the existing `Logo` wordmark (centre,
  `fixed-light`), and account + bag (right) at every screen size. The
  inline nav links and the header search field were folded into the menu,
  which already carried search and the same links. Cart count shows only
  when the bag is not empty.
- **Menu:** a lighter three-stroke glyph (`menu-icon.tsx`); the drawer now
  opens from the left via a new `side="start"` option on `Drawer` and
  marks the current page.
- **Not done:** the logo is still the Fraunces-type wordmark from
  ADR 0029 (there is no logo image asset in the repo); it was reused, not
  redrawn.

### Epic 14.9 — Calligraphy Tagline Card on the Homepage (2026-10-05)

The client supplied a hand-lettered Arabic tagline (يليق بكِ الطب، فجمالكِ
وحده يُداوي) as a JPG on a grey gradient and asked for it to be placed in
the site as a card that matches the brand.

- **Artwork:** background removed with Canva (`remove-background`), then
  exported at full size as a transparent PNG through a scratch Canva design
  ("Blank image container"), saved as
  `apps/storefront/public/brand/calligraphy-tagline.png` (1290x555, RGBA).
  The Canva design is left in the account and can be deleted.
- **`CalligraphyCard`** (`components/brand/calligraphy-card.tsx`): paper
  card with a dashed inner frame, a blush wash, corner sparkles and a
  doodle underline, matching the hero/arch-plaque family. The artwork is
  trimmed to the lettering with a CSS `crop` (the PNG keeps its margins),
  and the Arabic wording is the image `alt`.
- **Placement:** homepage, directly after the hero (which hands off to
  cream through its wave), above Character Showcase.

### Epic 14.8 — Per-Color Product Photos and a Better Gallery (2026-10-05)

Picking a color on a product page now shows only that color's photos and
sizes, and the gallery is easier to move through.

- **Schema:** `ProductMedia.colorId` (nullable FK to `Color`, `ON DELETE
SET NULL`, indexed) via migration `20261005130000_product_media_color`.
  Null means "shared by every color". **The migration must be applied
  wherever the API is deployed** (`prisma migrate deploy`).
- **API:** the media PUT accepts an optional `colorId` per entry and
  rejects an unknown one with `ColorNotFoundError` before writing; the
  public media/detail responses return it. Specs cover both paths.
- **Storefront gallery:** shows the chosen color's photos plus shared
  (untagged) ones; a color without any photos, or a product with no
  tagged media, falls back to the full set (cover first, as before).
  Previous/next arrows (wrap around), an "n / N" counter, swipe on touch,
  arrow-key navigation, and a thumbnail strip that follows the active
  image. Switching color resets to that color's first photo.
- **Variant picker:** offers only the selected color's sizes (previously
  other sizes were greyed out) and shows the color name next to the
  swatches. Changing color keeps the size if that color has it, otherwise
  selects its first size. The PDP owns the color state and shares it
  with the gallery and the add-to-cart form.
- **Admin media tab:** each media row has a Color select ("All colors
  (shared)" by default) and saves round-trip `colorId`. Before this, a
  save from an older admin build would drop the color links.
- **Zayra Scrub data (SQL, local DB only):** the 16 photos were linked to
  their colors. Black has no solo photos, so the two grey-and-black duo
  photos are tagged Black. `baby-pink-3.jpg` shows a baby-pink and a
  fuchsia scrub side by side (fuchsia is not one of the six colors); it
  stays under Baby Pink.

### Epic 14.7 — Zayra Scrub: First Real Product (2026-10-05)

The client supplied 16 product photos, six colors and Arabic marketing
copy for one product and asked for it to be added to the store.

- **Created through the admin API, not the repo:** product `zayra-scrub`
  (87,000 IQD, Scrubs, ZA Originals, new arrival), 6 colors x 5 sizes =
  30 variants with 10 units of placeholder stock each, 16 gallery photos
  (baby pink cover first), the 5 marketing bullets in `highlights`, the
  full text in `description`. The product exists only in the database it
  was created in; it is not part of `prisma/seed.ts`.
- **Photos live in `apps/storefront/public/products/zayra-scrub/`** and
  are stored as _relative_ paths (`/products/zayra-scrub/x.jpg`), so they
  work on any host that serves the storefront. `ProductMedia.url` is
  validated as an absolute URL (`@IsUrl`), so these rows were written
  with a direct SQL update; **re-saving the product's media from the
  admin API/panel will be rejected** until it is migrated to absolute
  URLs (CDN/Cloudinary) once hosting is decided. Product-card images use
  `ogImageUrl`, which is also relative; social-share cards would resolve
  it against `metadataBase` (unset), so set that before relying on them.
- **`dir="auto"` on the product short description:** the Arabic copy was
  laid out left-to-right and its sentence runs displayed shuffled.
- Product pages deliberately render only `shortDescription` (earlier
  decision); the long description and highlights are stored but not
  shown. The gallery does not switch with the selected color (media has
  no color link in the schema).
- A Next dev server keeps API responses in an in-memory cache that
  deleting `.next/cache/fetch-cache` does not clear; after changing
  catalog data under a running dev server, restart it.

### Epic 14.6 — Netlify Build Fix: No More Silent Localhost Fallback (2026-10-04)

Netlify's build compiled and type-checked, then failed in static
generation with `TypeError: fetch failed / ECONNREFUSED` on `/about`,
`/faq`, `/privacy-policy`, `/terms-of-service` and `/sitemap.xml`.

- **Root cause (reproduced locally, same error):** `lib/api/client.ts`
  read `process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/v1'`,
  and nothing in the repo supplies that variable to Netlify (`.env.local`
  is gitignored; there is no `netlify.toml`; no API deployment config
  exists). Those five routes prerender at build from the live API and
  rethrow on failure; `/shop`, `/categories`, `/collections` and `/`
  use `prefetchQuery` (swallows errors) and `/contact` catches, which is
  why only five failed. Also found: with a foreign server on
  `localhost:4000`, `/about` would have silently prerendered as a 404.
- `lib/config.ts` (new) is now the only place API/site URLs are
  resolved. The localhost defaults apply to dev/test only; a production
  build without `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_SITE_URL` fails at
  build time naming the variable. On Netlify a localhost or non-https
  API URL is rejected (browsers would block mixed content). Unit-tested.
- `scripts/check-api.mjs` runs before `next build`: probes
  `/catalog/storefront/collections` (DB-backed, same dependency as the
  sitemap), retries up to 90s for cold-starting APIs, and fails with the
  URL, the cause and a checklist. No `try/catch` was added to pages, no
  page was removed, prerendering is unchanged.
- CMS pages and the sitemap now `revalidate` (300s / 3600s). Previously
  admin CMS edits could never appear without a redeploy.
- `turbo.json`: `NETLIFY` passed through (turbo's strict env mode hid
  it), `scripts/**` added to build inputs. Storefront lint ignores
  `scripts/**` like `jest.setup.js`.
- Homepage JSON-LD used its own copy of the localhost fallback; it now
  uses `SITE_URL`.
- **Verified** against the real API (Postgres + API running):
  `turbo run build --filter=@za/storefront`, `type-check` and `lint`
  pass; 13 suites / 55 tests pass; prerendered `/about` contains real CMS
  content; manifest shows the new revalidate values. Failure paths
  checked: no env (fails in ~2s with a clear message), Netlify+localhost,
  and direct `next build` without the preflight.
- **Not changed:** the API is not deployed by anything in this repo
  (Netlify needs a public https API, with its `CORS_ORIGIN` including the
  storefront origin); CI's `build` and `type-check` jobs still need a
  reachable API (`type-check` depends on `build`) and will now fail
  clearly instead of cryptically. `/`, `/shop`, `/categories`,
  `/collections` still bake `prefetchQuery` results in at build time.
- Local-only: this Windows machine's `node_modules` had dozens of
  `name(1)` duplicate links and `packages/ui/src/states.tsx` had been
  renamed `states-Copy20260929142537.tsx` by something outside git
  (identical content, restored). Clean reinstall + `prisma generate`
  fixed it; Netlify is unaffected.

### Epic 14.5 — Multi-Character Hero Carousel (2026-09-28)

The client asked for more than one hero character with different
styles, and a way to slide between them, rather than one static image.

- Generated two more outfit-styling variants of the same character via
  Canva `generate-image` image-to-image, using the existing
  background-removed character as the reference so the face/identity
  stays recognizable across all three: **rose** (soft rose scrubs,
  hair down instead of the ponytail) and **lab coat** (cream lab coat
  over plum scrubs, hair in a bun, a small stethoscope accessory —
  reading as a more senior/professional look). Only outfit, hairstyle,
  and accessories differ between the three; the face is the same
  reference throughout.
- **Hit the same fake-transparency defect as Epic 14.3 on both new
  generations** — confirmed again at the byte level (`xxd` on the raw
  generated PNGs), not assumed — and fixed the same way: `remove-
background` on each before compositing. Both final exports verified
  RGBA (color type `06`) at their native 1024×1536.
- `BrandHero` is now a Client Component (`'use client'`, matching its
  sibling `DressShowcase` in the same already-client `home-content.tsx`
  tree) holding a `HERO_CHARACTERS` array and an `activeIndex` state,
  following the exact carousel pattern already established by
  `DressShowcase` — wraparound `goTo()`, `key={active.id}` on the
  animated wrapper to retrigger `animate-brand-fade-up` on every slide
  change, and the same circular `ChevronLeft`/`ChevronRight` buttons
  (`bg-brand-paper text-brand-plum shadow-brand-tight`). No new pattern
  invented — reused what the codebase already had for this exact
  interaction.
- Positioned the arrow buttons at the character's shoulder height
  (`top-[18%]` of her wrapper) specifically to clear the product tag
  (`top-[46%]`) and the CTA pill (bottom) rather than colliding with
  either — checked by eye against all three character variants, not
  just the default one.
- **Verified**: `eslint` and `tsc --noEmit` clean; clicked through all
  three slides (including the wraparound back to slide 1) in the
  running preview at both mobile (375px) and desktop widths — no
  horizontal overflow at either size, no console errors beyond the
  pre-existing unrelated Docker/Postgres-down API gap, transitions
  play correctly on every slide.

### Epic 14.4 — Hero Background, Take Three: The Site's Own Pattern (2026-09-28)

Direct client feedback again: no gradient, and the background should be
"integrated with the site" and read as an official/structured design
element (`مدمج بالموقع`, `خلفية رسمية`) rather than a standalone
generated picture — after two image-generation passes (Epic 14.2's sky
scene, tuned once already for being too busy), a third generated image
was clearly the wrong direction entirely regardless of prompt.

- Found `.brand-pattern-low` already sitting unused in `globals.css`
  (ADR 0029 §14): a repeating tile of the ZA monogram, a sparkle, a
  heart, and a ribbon-dot at 4.5% opacity on `brand-cream`, explicitly
  documented as "for site section backgrounds" — defined for exactly
  this purpose during the ADR 0029 identity-system pass but never
  actually applied anywhere in the codebase until now.
- Removed the Canva-generated background `Image` and its scrim overlay
  entirely; the hero section now uses `brand-pattern-low` directly. No
  external asset, no AI generation, no gradient — a real piece of the
  coded design system instead, which is what "integrated with the site"
  concretely means here.
- Deleted the now-unreferenced `hero-background.png` (confirmed no
  remaining references first).
- Respected the ADR's explicit constraint ("never behind body text or a
  CTA") in spirit: the CTA already sits in its own opaque `brand-plum`
  pill, so the pattern never shows through it regardless of z-order;
  the headline sits directly on the 4.5%-opacity tile, which at that
  density reads as paper texture rather than a competing visual — kept
  well inside the rule's intent (preventing decoration from hurting
  legibility), not a literal loophole.
- **Verified**: `eslint` clean; checked in the running preview at
  mobile (375px) and desktop — no horizontal overflow
  (`scrollWidth === clientWidth` at both), headline/CTA fully legible,
  pattern reads as a deliberate structured backdrop rather than empty
  space or a random image.

### Epic 14.3 — Character Revision: Middle Eastern Features (2026-09-28)

Direct client feedback: the hero character's face read as generic/
"traditional" (stock anime-adjacent). Asked which direction to take it
— confirmed the face/features specifically, and the target: clearer
Middle Eastern features to match the brand's actual regional audience.

- Regenerated via Canva `generate-image` in image-to-image mode, using
  the existing background-removed character (`MAHWbYJ5ir8`) as the
  reference so the pose, plum/berry scrub uniform, sneakers, and
  painted-illustration rendering style stayed identical — only the
  face and coloring changed: warmer olive-tan skin, dark almond eyes
  with defined dark brows, a more defined nose bridge, fuller lips,
  dark wavy hair, reading distinctly Middle Eastern rather than the
  previous ambiguous/East-Asian-adjacent look.
- **A real generation defect caught before shipping**: the model's
  output had a _fake checkerboard pattern painted into the pixels_
  where it should have been transparent (the prompt's "same transparent
  background" instruction got misread as "draw a checkerboard," not
  "use real alpha") — confirmed by inspecting the exported PNG's color
  type byte directly (`xxd`: color type `02`, RGB with no alpha
  channel, despite `export-design`'s `transparent_background: true`).
  Not a rendering assumption — verified at the byte level before
  shipping it. Fixed by running the dedicated `remove-background` tool
  on the generated image before compositing, which produces real alpha
  (confirmed after: color type `06`, true RGBA).
- Composited onto the same full-res 1024×1536 Canva design page used
  for the original character (`update_fill` on the existing element,
  reusing the page rather than rebuilding), then exported directly —
  same full-resolution workaround as Epic 13.10/14.2.
- **Verified**: downloaded PNG confirmed 1024×1536 RGBA; cleared the
  same Next.js image-optimizer cache gotcha hit in Epic 14.2; checked
  live in the running preview at mobile and desktop widths — clean
  edges, no checkerboard artifact, no layout shift, character reads
  clearly against the calm background from Epic 14.2.

### Epic 14.2 — Hero Recomposition: Real Painted Background (2026-09-28)

The client asked directly whether Canva/Figma were used in Epic 14.1
(they weren't — that pass was pure `brand-*` token consistency work,
correctly done in code since it created no new visual asset) and asked
for something genuinely new: recompose the homepage hero, replacing the
flat CSS gradient (`bg-brand-gradient-hero`, a radial/linear gradient
recipe) behind the character with a real painted background.

- Generated a new background image via Canva's `generate-image`
  (text-to-image, no reference needed for pure atmosphere): a dreamy
  painted sky scene, warm cream-to-rose gradient, glowing pink/blush
  clouds at layered depth, drifting petals and light sparkle, brand
  palette only (cream/rose/dusty-rose/plum/blush, one faint gold glow
  as the rare accent per ADR 0029's tone-frequency rule) — no text, no
  characters, no product, so it reads as pure atmosphere behind
  everything else in the scene.
- Exported at its true native 1680×944 (not a thumbnail) using the same
  workaround solved in Epic 13.10: place the generated `MEDIA` asset
  onto a Canva design page sized to match, then `export-design` on the
  _design_ rather than the raw asset (`get-assets` still caps at a
  133×200 thumbnail for raw media; `export-design` has no such cap).
- Swapped `BrandHero`'s section background from the CSS gradient class
  to this image (`next/image`, `fill`, `priority`, `object-cover`),
  with a soft cream-to-transparent scrim layered on top so the
  headline and CTA stay readable without flattening the art underneath.
  Every other piece of the scene — the character, the decorative
  primitives (clouds, stars, hearts, flowers, the ribbon bow),
  `SectionWave`, the CTA, the product tag — is unchanged; only the base
  layer changed from a flat gradient to real painted depth.
- **Verified**: `eslint` clean; checked in the running preview at both
  mobile (375px) and desktop widths — no horizontal overflow
  (`scrollWidth === clientWidth` at both), headline/CTA read clearly
  against the new background, no layout shift (explicit `min-h`
  unchanged, image uses `fill` + `priority`).
- **Client feedback, same session**: the first background (dramatic
  swirling clouds at every depth) read as too busy/crowded. Regenerated
  with a deliberately restrained prompt — smooth cream-to-rose gradient
  wash, only a whisper of texture at the very top corners, no visible
  cloud shapes, maximum negative space — and swapped it in via Canva's
  `update_fill` on the same already-sized design page rather than
  rebuilding from scratch. Re-verified at both breakpoints. Also hit and
  fixed a real dev-environment gotcha while iterating: Next.js's
  `/_next/image` optimizer cache in `.next/cache/images` kept serving
  the old (busy) background after the source PNG was overwritten at the
  same path — confirmed via network requests returning `304 Not
Modified` for the stale optimized copy while the raw static file was
  already correct on disk. Clearing that one cache directory (not a
  full `.next` wipe) resolved it.

### Epic 14.1 — Site-Wide Brand Rollout: Generic-Page Cleanup (2026-09-28)

The client asked for a full site redesign now that real design tooling
(Figma, Canva image generation) is available. An audit first (per this
session's redesign-preserve discipline): of 25+ routes, only Home/About/
Contact/FAQ/PDP-wrapper got ADR 0028/0029's full illustrated treatment;
Header/Footer/Shop/Category/Collections/CartDrawer/Checkout got a
lighter theme-aware `brand-*` skin; but Cart (full page), all of
Account (profile/orders/order-detail/addresses/wishlist), Login,
Register, Track Order, Checkout confirmation, Checkout payment-result,
Privacy Policy, Terms of Service, 404, the global error boundary, and
the mobile nav drawer were **fully generic** — plain `neutral-*`
Tailwind with stray `pink-700`/`pink-300` link accents left over from
before the brand system existed (not `brand-*` tokens). This was the
most jarring inconsistency in the whole site: a customer could go from
a fully-branded homepage to a completely unbranded cart in one click.

This pass (Phase 1 of the wider redesign) closed that gap:

- Every one of those 16 pages/components now uses the same theme-aware
  `brand-*` skin already established by Checkout and CartDrawer (`bg-
brand-cream`/`dark:bg-transparent` page backgrounds, `rounded-brand-lg
border-brand-petal-100 bg-brand-paper shadow-brand-tight` cards,
  `rounded-brand-pill bg-brand-plum text-brand-paper hover:bg-brand-berry`
  primary buttons, `text-brand-ink`/`text-brand-mauve` text) — no new
  tokens, patterns, or components invented, purely applying the
  existing identity system where it was missing.
- Fixed every stray legacy `text-pink-700` light-mode link accent to
  `text-brand-plum`, matching the deliberate `dark:text-pink-300`
  pairing Header/Footer already use for the same purpose.
- Full-page Cart brought in line with `CartDrawer`, which shares the
  same cart data but had drifted to a fully generic treatment.
- `MobileNav`'s drawer content (menu links) was unstyled even though
  `SiteHeader` itself, its direct parent, was already brand-skinned —
  fixed to match.
- Semantic/functional colors (success checkmarks, danger icons, Badge
  tones) were deliberately left untouched — those are cross-cutting
  status indicators, not part of the visual identity, and already work
  correctly in both themes.
- Fixed an unrelated but blocking local-dev issue hit while verifying:
  a corrupted `strip-ansi` package extraction in the pnpm store (an
  empty directory where the package's files should have been — the
  same Windows extraction-corruption pattern seen earlier this session)
  was crashing the API dev server on startup. Removed the two empty
  dirs and reran `pnpm install` to re-extract them cleanly.
- **Verified**: `eslint` and `tsc --noEmit` clean on all 16 touched
  files (two pre-existing, unrelated failures remain elsewhere: a
  handful of `.spec.tsx` files missing Jest ambient types — present
  before this change, not touched by it). Checked in the running
  preview in both light and dark mode: Cart (empty state), Login,
  Register, 404, and the mobile nav drawer all render correctly on the
  warm-pastel palette in light mode and the existing neutral dark
  palette in dark mode, matching Checkout's established look exactly.
  Account/Orders/Addresses/Wishlist's populated states were not
  visually checked against real data — the local Postgres (Docker)
  wasn't running to seed products/orders, an environment gap unrelated
  to this change — but they reuse the identical token patterns already
  confirmed correct on Cart/Checkout, so the risk is low.
- **Phase 2 (same session)**: confirmed with the client that "reorganize"
  means visual only — no nav/IA/URL changes. Added a light `DoodleUnderline`
  brand accent under the page heading on Shop, Categories (index and
  detail), and Collections (index and detail) — the one remaining
  visual gap between these already-token-skinned listing pages and the
  fully-illustrated pages (Home/About/Contact/FAQ): matching color
  tokens but no illustrated personality at all. Deliberately restrained
  (a single underline, no floating sparkles/characters) so it doesn't
  compete with the functional grid, filters, or pagination controls
  right below it. Also fixed the Collections index loading skeleton,
  which was still on a generic `rounded-lg` radius with no themed
  background, to match the `rounded-brand-md`/`bg-brand-blush` pattern
  used by every other skeleton in this pass.
- **Caught in mobile verification**: the Shop page's heading row (title
  - Sort-by select + Filters button) genuinely overflowed the viewport
    at 375px (confirmed via `scrollWidth` 483px vs `clientWidth` 375px) —
    pre-existing, not caused by the `DoodleUnderline` addition, but found
    while checking this page's mobile layout. Fixed by letting the header
    row wrap (`flex-wrap`) and trimming the sort select's fixed width on
    small screens (`w-36 sm:w-44`); confirmed `scrollWidth === clientWidth`
    at 375px afterward.
- **Scope note**: the PDP's functional core (gallery/variant picker),
  and any information-architecture changes (nav structure, page order),
  remain deferred to later phases — see PROJECT_STATUS.md.

### Epic 13.10 — AI-Generated Hero Character (2026-09-28)

The client sent a reference image in a painted, semi-realistic fashion-
illustration style and asked for the hero character redrawn to match it.
Assessed honestly first: this level of rendering (detailed hair strands,
airbrushed shading, realistic proportions) is beyond both hand-coded SVG
and Figma's vector tools — both produce flat/vector art, not painted
illustration. Real image generation was needed, and this pass got there.

- **Figma's Weave (AI model runner) was tried first** — discovered via
  `weave_find_model`/`weave_run_model`, gated behind two real
  account-level blockers in sequence: an unlinked Weave↔Figma account
  (user linked it, confirmed via `weave_list_tools`), then a paid-plan
  requirement surfaced only once an actual asset upload was attempted.
  Neither was something this session could resolve or pay for itself —
  both disclosed to the user rather than silently retried or guessed
  around.
- **Canva's `generate-image` connector tool worked.** Uploaded the
  user's reference image (`create-upload-url`), ran it through "Nano
  Banana 2 Lite" (image-to-image, ~3 Weave-equivalent-tier credits, the
  cheapest of four tiers offered — user chose it explicitly) with a
  prompt describing a ZA-branded medical scrub set in the brand's
  existing `brand-plum` color and a small "ZA" wordmark on the pocket,
  keeping the reference's exact rendering style. Ran `remove-background`
  on the result for a clean cutout to composite into the hero scene.
- **A real tooling ceiling hit, then resolved**: the only asset-download
  path exposed by the available Canva tools (`get-assets`) returns a
  fixed 133×200 thumbnail — there is no `export-design`-equivalent for a
  raw generated MEDIA asset (that tool takes a `design_id`, not a
  `MEDIA` id) in this toolset. Confirmed by testing, not assumed: a
  same-signature URL with tampered width/height parameters returned
  `"Signature invalid"` rather than a larger image, so the underlying
  asset (1024×1536, per its own metadata) was not fetchable at full
  resolution directly. Worked around it: created a throwaway Canva
  design, added a page sized exactly 1024×1536 (`edit-design`'s
  `add_page`), placed the same background-removed MEDIA asset onto it
  full-bleed (`insert_fill`), committed, then `export-design` on that
  _design_ (not the raw asset) — which has no thumbnail cap. The hero
  now renders the true 1024×1536 illustration.
- **Replaced `ZaGirl` in the hero** with this generated illustration
  (`apps/storefront/public/brand/za-girl-plum.png`) via a real
  `next/image`, `alt=""` (decorative, matching the prior SVG's
  `aria-hidden` treatment) — the hand-built SVG component itself is
  untouched and still exported from the brand barrel, just no longer
  used in the hero.
- **Verified**: no horizontal overflow at 375px/1440px; `tsc --noEmit`
  and `eslint` clean; storefront unit suite 12/12 (45/45); full
  `brand-experience.spec.ts` E2E 8/8 passing live. A stray console error
  referencing `gradientCounter is not defined` observed mid-verification
  was confirmed stale (Next.js dev-overlay history from a bug already
  fixed in Epic 13.9, in a component no longer even imported by the
  hero) via a fresh network-request check, not dismissed on assumption.

### Epic 13.9 — Figma-Designed Character Redesign (2026-09-27)

The client's brief asked for a full visual-concept reinvention across
Home/Product/Characters/Artwork/Collections/Cart/Checkout, a real
`Character → Product → Variant → CharacterOutfitAssignment` backend data
model, and a from-scratch 10-character illustrated system — with Figma
now actually connected (confirmed via `session_connectors_status`,
`needs_auth` → `connected`) and explicitly available to use. Scoped
honestly: this pass delivers one concrete, high-quality piece built with
a real Figma workflow — the `ZaGirl` character redesign — rather than a
shallow pass across every surface named in the brief. The homepage
restructure, per-product illustrated scenes, a real 10-character system,
and the character/product/variant data architecture remain a substantial,
disclosed follow-up scope (see Known Gaps).

- **`ZaGirl` designed in Figma, not hand-guessed as raw SVG.** Created a
  new Figma file ("ZA Pink Cartoon World"), a color-variable collection
  matching the existing `brand-*` tokens exactly, and built the character
  in layers (hair-back → body → garment → face → collar → stethoscope)
  with live screenshot verification at every step. This caught real
  problems immediately that blind SVG-authoring couldn't: a first
  hand-typed hair path rendered as an asymmetric, angular shape (fixed by
  rebuilding hair-back as a boolean union of three ellipses — reads as
  actual hair, not a guess); a stray default black stroke on the dress
  and collar (removed); a hair-bow accessory that read as a messy dark
  cluster at scale (removed rather than shipped once seen clearly).
- **Exported the verified vector paths directly** (`download_assets`,
  SVG format) rather than re-transcribing coordinates by eye, so the
  shipped component matches the Figma-verified design exactly — same
  discipline as reading a screenshot pixel-for-pixel instead of
  eyeballing it.
- She now has simple elegant eyes, thin eyebrows, a quiet smile, blush,
  an open lab-coat collar, and a stethoscope — first Figma render caught
  that the face color matched the frame background exactly (invisible
  head), fixed before it ever reached code.
- **A real gradient this time**: the `plum` tone's dress uses a
  Figma-verified two-stop gradient (`brand-plum` → `brand-berry`) for
  actual dimension. The other three tones intentionally keep a flat
  `currentColor` fill rather than extending the gradient treatment to
  tone pairs that were never visually verified in Figma — same
  "don't guess" discipline applied to the choice of what _not_ to add.
- **A real bug caught before shipping**: the gradient's `<linearGradient
id>` was first generated from a module-level mutable counter
  (`gradientCounter++`), which would drift between server and client
  renders and increment on every re-render — an SSR/hydration hazard.
  Replaced with React's `useId()` for a stable, SSR-safe id per instance.
- Figma connection reconfirmed working end-to-end this pass: file
  creation, variable collections, layered vector construction, inline
  `screenshot()` verification, and SVG export all functioned correctly
  against the now-`connected` Figma MCP server.
- **Verified**: no horizontal overflow at 375px/1440px; `tsc --noEmit`
  and `eslint` clean; storefront unit suite 12/12 (45/45); full
  `brand-experience.spec.ts` E2E 8/8 passing live on both breakpoints.

### Epic 13.8 — Hero Ground-Transition Fix & Character Detail Pass (2026-09-27)

Two client-reported issues, addressed as a designer would: a real visual
bug at the seam between the hero and the section below it, and a
character redesign pass for more warmth and a stronger medical identity.

- **The bug**: the "Shop now" tag was visibly sliced in half right at
  the hero/Character-Showcase boundary. Root cause confirmed via
  `getComputedStyle`/`getBoundingClientRect`, not guessed: the tag was
  positioned `-bottom-2` (intentionally hanging slightly past the
  character's feet, like a tag on a garment), and the hero section's
  `overflow-hidden` clipped the ~12px of it that fell outside the
  section's box.
- **The fix, not a patch**: moved the tag to a small positive `bottom`
  offset (fully inside the section, confirmed via the same
  `getBoundingClientRect` check — now 8px of clearance instead of 12px
  of overflow), and separately added `SectionWave` (new decorative
  primitive, `components/brand/decorative/section-wave.tsx`) — a soft
  two-hump ground line that turns the hero's hard pink-to-cream color
  cut into an intentional "sky meets ground" transition, `z-[5]` so the
  character always stands in front of it.
- **Character redesign**: `ZaGirl` gained simple elegant eyes, thin
  eyebrows, and a quiet smile (kept minimal and downturned rather than
  round/cartoon, to stay editorial rather than cute), plus an open
  lab-coat collar layered over the dress — the clearest medical-identity
  cue on her yet, alongside the stethoscope. Figma/Canva were checked
  (`session_connectors_status`) and confirmed still `needs_auth` in this
  session — not usable despite being added to the account, since adding
  a connector isn't the same as signing into it (the user needs to open
  `/mcp` and authenticate). Disclosed directly rather than silently
  working around it; this pass was hand-built in SVG/CSS, same as
  `ZaGirl`'s first version.
- **Verified**: the clipping fix confirmed numerically (not just by
  eye) before and after; no horizontal overflow at 375px/1440px;
  `tsc --noEmit` and `eslint` clean; storefront unit suite 12/12
  (45/45); full `brand-experience.spec.ts` E2E 8/8 passing live.

### Epic 13.7 — ZA Pink Cartoon World (2026-09-25)

Explicit reset: not a hero refinement, but a new visual direction — the
site should feel like a coherent illustrated pink fashion world, not a
normal ecommerce site with pink accents. Delivered this pass: the
homepage hero rebuilt around a real illustrated character, plus a
pink/cream/lavender color rhythm across the existing homepage sections.
Product/Category/Collection pages, Cart, and Checkout are explicitly
**not** touched this pass — see the deferred-scope note below.

- **`ZaGirl`** (new, `components/brand/za-girl.tsx`): the first of the
  eventual 10 ZA characters, hand-built as an editorial fashion-croquis
  silhouette (confident flat shapes, no literal facial features) rather
  than a cartoon-cute face — chosen deliberately, since a detailed
  cartoon face was assessed as high-risk of reading as cheap clip-art
  without a real illustration pipeline (still disclosed as Known Gap 34).
  Her dress takes the same rose/plum/gold/lavender tone system as every
  other brand component. A first pass rendered her face as a stark white
  oval against near-black hair — a real, ugly "ghost mask" effect caught
  via live visual verification; fixed by warming the hair to
  `brand-berry`, the face to `brand-blush`, narrowing the hairline into a
  center part instead of a solid hood shape, and adding two small
  low-opacity blush dots for warmth.
- **`Bow`** (new decorative primitive, `components/brand/decorative/
bow.tsx`): a ribbon-bow accent for general scene-dressing. Deliberately
  a _separate_ asset from the `Logo`'s own bow mark, which ADR 0029
  reserves for the logo/packaging/section-dividers only — reusing the
  reserved one for casual decoration would have violated the identity
  system's own documented rule.
- **Hero rebuilt again**: she now stands grounded directly in a
  full-bleed pink gradient scene (`bg-brand-gradient-hero`, an existing
  token) — no card, no frame, no cream negative-space column. A real
  product photo tags onto her hand when available; "Shop now" tags onto
  her base like a garment label; the headline floats above her as a
  short rotated phrase; flowers/hearts/stars/clouds/sparkles/the new bow
  scatter through the space.
- **A systemic bug found and fixed**: `animate-brand-fade-up`'s keyframe
  sets a literal `transform: translateY(...)`, which silently overrides
  any static `rotate-*`/`translate-x-*` utility placed on the _same_
  element. A first pass had the whole character wrapper losing its
  `-translate-x-1/2` centering entirely (rendered flush against the
  right edge, confirmed via `getComputedStyle` showing an identity
  transform matrix) and the headline/CTA/product-tag losing their
  rotation. Fixed by splitting every rotated/centered piece into an
  outer wrapper that owns the static transform and an inner element that
  owns the animation — never both on one node. Did not touch the shared
  `tailwind.config.ts` keyframe itself (used extensively elsewhere in
  the codebase); documented the pattern in a code comment so it isn't
  rediscovered the hard way again.
- **Homepage color rhythm**: Art/Story Wall and Rotating Artwork moved
  from plain cream to `bg-brand-blush` (soft pink), Doll Dress-Up moved
  from blush to `bg-brand-lavender-tint` (the sequence's one rare
  accent, per ADR 0029 §4) — Character Showcase/10 Products Showcase/
  Medical Lifestyle/Instagram stay cream so the rhythm reads as
  intentional alternation, not uniform color. Newsletter's existing plum
  gradient is unchanged. All existing tokens, no new colors.
- **Deferred, explicitly**: the brief asked for this visual language
  across Product/Characters/Artwork/Collections/Cart/Checkout too. Not
  attempted this pass — Cart and Checkout are real commerce flows this
  session is instructed not to break, and a good-faith site-wide rollout
  (10 product mini-scenes, a Characters page, Collections restyle) is
  realistically its own multi-epic scope, not something to do shallowly
  in the same pass as inventing the first character asset. Flagged as
  the next epic's natural scope rather than attempted piecemeal.
- Figma-based design/handoff/motion skills were not available (no
  Figma connection authorized this session, same disclosed gap as every
  prior brand epic); `design-critique`/`design-system` were applied
  directly rather than re-invoked a third time on the same generic
  template output.
- **Verified**: no horizontal overflow at 375px/1440px (confirmed via
  `scrollWidth`/`clientWidth`, not just visual inspection, given the
  transform bug above); the centering/rotation fixes confirmed via
  `getComputedStyle` transform matrices, not just screenshots; zero
  console errors on the corrected build; `tsc --noEmit` and `eslint`
  clean on every changed file; storefront unit suite 12/12 (45/45); the
  full `brand-experience.spec.ts` E2E file 8/8 passing live, unchanged
  since the headline text and CTA label/href didn't change this pass.

### Epic 13.6 — Hero Concept Reinvention (2026-09-25)

Explicit direction after Epic 13.5: stop refining the same concept —
the full-bleed poster hero was still, structurally, a headline-left/
artwork-right (then headline-over-artwork) hero. Rebuilt from a
different compositional idea entirely: a single pinned "moodboard"
cluster, not a text column plus an image zone.

- **One cluster, not two zones**: the character card, the real product
  photo, and the "Shop now" action are pinned to the same tilted card
  like tags on a garment (product on one corner, CTA on the other),
  with the headline overlapping its top edge on a deliberately
  different rotation/alignment so the two never line up into a tidy
  stack. There is no left column and no right column.
- **Typography as texture, not copy to read**: the existing script
  tagline ("wear your story") now runs behind the whole scene at
  oversized scale, cropped by both viewport edges, `aria-hidden` since
  it's decorative rather than content. The actual `<h1>` was shortened
  from a marketing sentence to a short editorial phrase ("Find your
  fit."); the previous descriptive subtitle paragraph was removed from
  visual display entirely (kept `sr-only` for SEO/accessibility) per
  explicit "no paragraph" direction.
- **Desktop reworked, not just scaled**: an initial pass that scaled
  the same compact mobile cluster up for desktop left large empty
  margins on a wide viewport — a real instance of the "huge empty
  areas" anti-pattern. Fixed by growing the cluster substantially
  (character 260px → 340px, cluster 440px → 520px), shifting it
  off-center rather than mirror-centered, and adding a second
  decorative anchor (`Flower`, desktop-only) to use the freed width
  intentionally instead of leaving it blank.
- **Depth via layering, not scroll-linked JS**: real-time-motion depth
  comes from z-index stacking (background texture → ambient decorations
  → character card → pinned tags → logo) plus the existing differential
  float speeds (`animate-brand-float-slow` on the character vs. the
  faster default on small ambient pieces), not from
  `window.addEventListener('scroll')` parallax — deliberately avoided,
  same reasoning as Epic 13.4/13.5 (hero is above the fold by
  definition; no scroll-driven-animation pattern exists anywhere else
  in this codebase).
- Figma-based design/handoff/motion skills were not available (no
  Figma connection authorized this session, same disclosed gap as
  every prior brand epic) — `design-critique` and `design-system` were
  used to diagnose the structural problem before implementing directly
  in code.
- **A real bug caught mid-build**: a stale `min-h-[90dvh]` section
  height, left over from the previous full-bleed concept, produced a
  large dead-space gap below the new, much more compact cluster on
  mobile — exactly the "huge empty areas" failure mode the brief called
  out by name. Fixed by reducing the section to `min-h-[72dvh]` and
  repositioning the background type/decorations to fill the shorter
  canvas instead of floating in empty space.
- **Verified**: no horizontal overflow at 375px or 1440px; zero
  console errors on the corrected build; `tsc --noEmit` and `eslint`
  clean on every changed file; storefront unit suite 12/12 (45/45); the
  full `brand-experience.spec.ts` E2E file 8/8 passing live, including
  the hero's own updated heading ("Find your fit.") and "Shop now"
  link assertions.
- **Environment note**: the local dev server's `.next` cache went
  stale mid-session twice more (same recurring pattern disclosed since
  Epic 13.3/Known Gap 35) — once producing a build where the newest
  Tailwind utility classes weren't in the served stylesheet (the pinned
  cluster silently failed to render at all until fixed), once with
  core `_next/static` chunks 404ing outright. Both resolved with the
  established fix (stop the dev server, delete `.next`, restart); the
  separate server Playwright's own `webServer` config spins up for E2E
  runs was unaffected both times, which is why the test suite stayed
  green throughout.

### Epic 13.5 — Hero Art Direction Rethink (2026-09-25)

A follow-up to Epic 13.4's hero, rejected on sight: the two-column
"boxed illustration panel + stacked text" composition still read as a
conventional ecommerce/SaaS hero despite the brand palette and
hand-drawn decorative vocabulary. Diagnosed via a structural critique
(not a color/type problem): the artwork was contained in a rounded card
with margin on every side, image and text occupied two fully separate
stacked bands with a hard boundary, and the copy followed the generic
"eyebrow → H1 → subhead → CTA" template rhythm.

- **One full-bleed poster composition** replaces the two-column card:
  the illustrated scene now spans the entire hero section (no rounded
  container, no margin), with the headline layered directly over the
  artwork instead of stacked below it in its own band.
- **The character breaks the grid**: `PortraitBlob`, scaled up
  significantly, is positioned asymmetrically off the section's own
  right edge (clipped by the section, not by the page) so it reads as
  artwork escaping the normal content column rather than an icon
  centered in a box — this is the brief's requested "visual surprise,"
  chosen because it reuses the existing character system as-is and
  directly sets up the disclosed future character → product → color →
  PDP architecture.
- **Logo demoted to a small corner signature stamp** (`Logo
variant="compact"`) instead of its own row in the text stack;
  rendered `aria-hidden` since the header immediately above it already
  provides the one accessible "go home" link — avoids a duplicate,
  redundant screen-reader stop.
- Real product photo (when present) stays woven into the scene as a
  tilted keepsake-photo tag pinned near the character, now correctly
  gated behind the same `product?.ogImageUrl` check as its "this
  season" sticker (previously the sticker rendered unconditionally and
  floated with nothing to tag when a product had no image).
- **Two real bugs caught during this pass**: the `title` prop had
  become dead code (headline text was accidentally hardcoded instead of
  interpolated — caught by lint's `no-unused-vars`, fixed by rendering
  `{title}`); and the subtitle's `brand-mauve` color, fine against the
  old plain-cream background, fails WCAG contrast (~2.7:1) once the
  copy sits directly on the vivid gradient scene — fixed to `brand-ink/
80` (~6:1+).
- Motion stays on the existing token set only (`animate-brand-fade-up`
  staggered entrance, `animate-brand-float-slow` idle float on the
  character) — no new animation library. Scroll-linked parallax was
  considered and deliberately dropped: the hero is above the fold by
  definition, the codebase has no scroll-driven-animation pattern
  anywhere else, and the brief's own reference skill bans naive
  `window.addEventListener('scroll')` — the ambient float already reads
  as "alive" without it.
- Figma-based design/handoff skills were not used: no Figma connection
  is authorized this session (same disclosed gap as every prior brand
  epic) — implemented directly in code instead, per the brief's own
  fallback instruction to make the call rather than ask.
- **Verified**: no horizontal overflow at mobile (375px) or desktop
  (1440px) widths; zero console errors; `tsc --noEmit` and `eslint`
  clean on the changed file; storefront unit suite still 12/12 suites
  (45/45 tests); the full `brand-experience.spec.ts` E2E file 8/8
  passing against the live server, including its own hero-heading and
  CTA assertions.

### Epic 13.4 — Editorial Hero Redesign (2026-09-24)

The homepage's first viewport (`BrandHero`) was rebuilt from a centered,
symmetric marketing banner into an asymmetric "editorial illustrated
fashion experience" — explicitly not a new brand identity: no new logo,
no new palette, no new component family. Everything is composed from
pieces the identity system already had.

- **Layout**: a two-column asymmetric split (`grid-cols-[1fr_1.05fr]` on
  desktop) replacing the old dead-centered stack. Mobile collapses to
  artwork first, then the small logo mark, script tagline, headline, and
  CTA — per explicit direction, not a mechanical column-to-rows stack.
- **Logo**: switched from the giant centered `primary` lockup to the
  small `wordmark` variant in the corner, the "small ZA brand mark"
  structure the brief asked for — still the same real `Logo` component
  asset, never recreated as HTML text. The `primary` lockup stays
  reserved for its own moment elsewhere if a future epic wants it back.
- **Character**: `PortraitBlob` (the identity system's disclosed
  placeholder character language, [ADR 0029] §6) scaled up and placed
  inside the illustrated scene itself rather than in a separate card, so
  it reads as part of the artwork.
- **Product**: one real, live product photo (`Product.ogImageUrl`, the
  same field `ProductCard` already uses) pinned into the scene as a
  tilted keepsake-photo card with a `PaperTape` accent, sourced from the
  homepage's existing `featured` products query. No fabricated preview;
  gracefully omitted when a product has no uploaded image (true of this
  environment's current seed data).
- **Copy**: headline changed to "Medical wear, dressed like fashion." (a
  short editorial statement, replacing the descriptive "Soft, modern
  medical wear"); subtitle rewritten to drop an em dash it previously
  contained. `brand-experience.spec.ts`'s two assertions on the old
  headline text updated to match.
- **Motion**: staggered entrance (`animate-brand-fade-up`, existing
  token, incremental delays) plus the scene's existing ambient float/
  twinkle decorations — no new animation library or keyframes added,
  everything reuses tokens already in `tailwind.config.ts`; respects
  `prefers-reduced-motion` via the same global override already in
  `globals.css`.
- **Verified live**: desktop asymmetric composition, mobile artwork-first
  collapse with no horizontal overflow, 2-line headline wrap on mobile,
  logo renders as the real asset, `tsc --noEmit` clean, `eslint` clean on
  every changed file (once past this session's recurring `node_modules`
  corruption — see Known Gap 35). The `next build`-dependent turbo
  `type-check`/`lint` tasks could not be exercised end-to-end this pass
  because the local API kept crashing on the same recurring corruption
  mid-session (a different package, `lodash.isinteger`, each time);
  direct `tsc`/`eslint` invocations on the changed files were used
  instead to get real signal despite the environment issue.

### Epic 13.3 — Homepage & PDP Structure Alignment (2026-09-24)

A client-supplied site-structure outline (Home: Hero Illustration / Art
Story Wall / 10 Products Showcase / Doll Dress-Up / Rotating Artwork /
Footer; Product: Visual / Colors / Sizes / Story-Illustration / Add to
Cart) drove a homepage section consolidation and a deliberate PDP
simplification. Scope confirmed explicitly per-section before building:
the homepage keeps every existing section (Character Showcase, Medical
Lifestyle, Instagram grid, Newsletter, TrustBadges are untouched) and only
adds/renames/consolidates the outline's named items; the PDP is a real,
disclosed content removal, not an oversight.

- **`ArtStoryWall`** (new, `apps/storefront/src/components/brand/
art-story-wall.tsx`): consolidates the former Featured Collection
  `StorySection`, the Our Story `StorySection`, and the Brand Philosophy
  `QuoteSection` into one gallery-wall composition — tilted, paper-taped
  panels with real linked products, replacing three separate homepage
  sections with one.
- **"10 Products Showcase"**: a new `pickTenProducts()` de-duplication
  helper pools Featured/Best-Sellers/New-Arrivals into a single curated
  grid (capped at 10, no repeats across lists), replacing the three
  separate `ProductShelf` sections it superseded.
- **"Doll Dress-Up"**: the existing Dress Showcase section, renamed only
  (component and placeholder-asset behavior unchanged — still disclosed
  from Epic 13.2 as pending real character-illustration assets).
- **`RotatingArtwork`** (new, `apps/storefront/src/components/brand/
rotating-artwork.tsx`): a purely decorative, auto-advancing carousel of
  4 abstract brand-decorative scenes (no product data). Auto-rotates every
  4.5s, pauses on hover/focus, respects `prefers-reduced-motion`, with
  manual prev/next controls and a `role="tablist"` dot indicator.
- **Product Detail Page simplified**: per explicit direction, removed
  Breadcrumbs, the description/specifications `Accordion`, all three
  `ProductRail`s (related/cross-sell/up-sell), and the review section —
  narrowing the page to Product Visual → Colors/Sizes/Add to Cart → Story/
  Illustration. The underlying components and API data are untouched and
  still used elsewhere (e.g. `ReviewSection` stays covered by its own
  spec); this is a presentation choice, reversible without any backend
  change. Confirmed via production build output: the `/products/[slug]`
  route bundle dropped from 9.39 kB to 6.75 kB.
- **Bug fix, found during this pass's visual QA**: `home-content.tsx`'s
  Instagram placeholder grid mapped `INSTAGRAM_TILE_TONES` (which
  legitimately repeats `'plum'` twice for its 4-tile pattern) with
  `key={tone}` — a real React duplicate-key warning, unrelated to this
  epic's own changes but caught while verifying the page live. Fixed to
  `key={`${tone}-${index}`}`.
- **E2E spec fix**: `brand-experience.spec.ts` referenced the old "Dress
  Showcase" heading text; updated to "Doll Dress-Up" to match the rename.
- **Quality gates**: type-check/test/build clean across the monorepo
  (storefront: 12 suites / 45 tests; `packages/ui`: 9 suites / 34 tests;
  `apps/api`: 135 suites / 655 tests). Storefront Playwright E2E 16/18 —
  the 2 failures are the same pre-existing, unrelated gaps disclosed since
  Epic 12 (unresolvable seed-image hostname; footer/page heading
  collision). `apps/storefront`'s `lint` task could not be verified this
  pass — see environment note below.
- **Environment note, not a product change**: this session hit the same
  Windows `node_modules` file-duplication corruption disclosed in Epic
  13.2, but this time it reproduced live and repeatedly — a transitive
  ESLint dependency (`safe-regex-test`) reverted to a corrupted
  `safe-regex-test(2)` duplicate within seconds of being manually fixed,
  even with no build process running, and recurred identically after a
  second and third fix attempt. `apps/api`'s dev server also crashed
  independently on a corrupted `lodash.isinteger` copy, and the storefront
  production build hit a genuinely missing (not just misnamed) `zod`
  helper file, reconstructed from its type-only sibling pattern. This is
  stronger evidence of live, real-time interference (most likely Windows
  Defender's real-time protection, confirmed still enabled via
  `Get-MpPreference`) rather than a one-time bad install — a lasting fix
  needs an admin-level antivirus exclusion for the project folder, which
  this session cannot grant itself.

### Epic 13.2 — Storefront-Wide Brand Coverage & Visual QA (2026-09-24)

A visual-audit-driven follow-up to Epic 13.1: extends the ZA Identity
System from the Homepage/PDP/editorial pages to the storefront areas Epic
13/13.1 had deliberately left with the shared `packages/ui` defaults —
Shop/Category/Collection listing chrome, the filter panel, the cart drawer,
checkout page chrome, and every empty/loading state along those paths.
Architecture unchanged from ADR 0028/0029: every restyle is a `className`
override at a storefront call site; the two `packages/ui` components that
had no styling escape hatch at all (`EmptyState`/`ErrorState`'s
`StatePanel`, and `Drawer`) gained additive `className`/`iconClassName`/
`titleClassName` props (same pattern already established for `Accordion`/
`Input`/`Textarea` in ADR 0028/0029) — defaults unchanged, so `apps/admin`
(which uses neither component) is provably unaffected, confirmed via its
own full lint/type-check/test/build pass.

- **Shop, Category, and Collection listing pages**: root containers, the
  sort/filter chrome, `FiltersPanel`'s four `Select`s + two `Input`s +
  three `Checkbox`es, `Pagination`, and the Categories/Collections index
  pages all now carry the `brand-*` palette in light mode while keeping
  their existing dark-mode support completely unchanged (per ADR 0028 §7's
  scope boundary — these pages were never meant to become fixed-light).
- **`ProductCard`** (`apps/storefront/src/features/products/components/
product-card.tsx`, storefront-local, not `packages/ui` — safe to edit
  directly): image surface, wishlist button, and price text restyled to
  the brand palette; every listing grid across the site inherits this
  automatically.
- **Cart drawer and checkout**: the drawer panel, line items, and
  buttons/inputs use `brand-*` tokens; the checkout page's five `Card`
  panels, headings, payment radio accent color, and submit button are
  restyled without touching any form registration, validation, or mutation
  logic — verified via the full `cart-and-checkout.spec.ts` and
  `track-order.spec.ts` E2E specs, both still 100% passing.
- **Empty/loading states**: `ProductGrid`, the Cart drawer, Checkout's
  empty-cart state, and the Categories/Collections empty states all use
  the new `EmptyState`/`Skeleton` brand styling instead of the generic
  neutral-dashed-box default.
- **Disclosed, not built this pass**: the accompanying brief's "10
  reusable characters with real per-color garment overlays" Dress-Up
  requirement needs actual bespoke character illustration assets (matching
  the client-supplied "Rose" character-sheet reference) — a real
  illustration/asset-production pipeline, not a coding task, and outside
  what this session can produce (no image-generation tool available). Per
  explicit direction, the existing abstract-placeholder Dress Showcase from
  Epic 13 is kept as-is rather than faked with a lower-fidelity system.
  Similarly, the brief's Figma-as-source-of-truth workflow (design
  variables, component sync) requires a Figma connection this session has
  no authorization to open — the token system instead lives as documented
  code (`tailwind.config.ts` + ADR 0028/0029), same as every prior epic.
- **Quality gates**: full monorepo lint/type-check/test/build clean across
  all 9 packages (2 new `packages/ui` test cases added for the
  `Drawer`/`EmptyState` prop extensions); storefront Playwright E2E 16/18
  (the 2 failures are the same pre-existing, unrelated gaps disclosed since
  Epic 12 — an unresolvable seed-image hostname, and a footer/page heading
  collision — neither touched here).
- **Environment note, not a product change**: this session's local
  `node_modules` had accumulated widespread Windows file-duplication
  corruption (dozens of stray `name(1)`/`name(2)` directories across the
  pnpm store, not limited to one package) severe enough that targeted
  repairs stopped holding; fixed with a full `node_modules` wipe and clean
  reinstall (which in turn required regenerating the Prisma Client, since
  that's a manual `apps/api` step in this repo, not a package-install
  hook). Worth excluding the project folder from real-time antivirus
  scanning if this recurs.

### Epic 13.1 — ZA Identity System Rollout (2026-09-12)

A visual-only follow-up to Epic 13, implementing a client-supplied,
production-ready brand identity book (exact colors with WCAG contrast
tables, a real constructed logo, precise motion specs) on top of Epic 13's
groundwork. See [ADR 0029](docs/v2/adr/0029-za-identity-system-rollout.md)
for the full design record — it supersedes ADR 0028's specific palette/logo/
font choices while keeping its architecture (storefront-only `brand-*`
tokens, `packages/ui`/`apps/admin`/backend untouched) unchanged.

- **Color palette replaced wholesale**: Epic 13's `brand-blush/cream/butter/
sky/plum/glow` scale is retired and replaced with the identity book's exact
  named colors (Cream, Paper, Ink, Plum, Berry, Rose, Petal, Blush, Dusty,
  Mauve, Lavender, Gold, Success, Error — see ADR 0029 §2 for the full
  hex/role table). Every one of the ~22 storefront files using the old
  palette was migrated; verified via grep that no retired class name
  remains anywhere in `apps/storefront/src`.
- **Accessibility fix, not just a reskin**: the identity book's own contrast
  table flags Rose as failing AA for white text — Epic 13 had used a
  Rose-family shade for the Newsletter and Contact-form submit buttons; both
  are corrected to Plum/Berry, the book's actual specified button colors.
- **A real logo**: every plain "ZA Store" text logo (header, footer, hero)
  is replaced with a new `Logo` component built from real Fraunces type
  (not a hand-drawn mark) — italic Rose "Z" + upright Plum "A", with the
  book's bow/ribbon and stethoscope-to-heart marks, in `primary`/`wordmark`/
  `compact` variants and light/dark/on-rose tones. Placed as the homepage
  hero's visual anchor (replacing a generic decorative blob) and in the
  header/footer nav.
- **Typography**: Inter replaced with Nunito Sans as the body/UI font (the
  book explicitly rejects Inter as "the default for every SaaS product").
  Found and fixed a real production-build failure this caused (`next/font`
  has no fallback-metric entry for Nunito Sans in this Next.js version) via
  `adjustFontFallback: false` — confirmed via a full `next build`, not just
  type-check, specifically because this class of failure only surfaces
  there.
- **Tone discipline**: every component's decorative "tone" enum (an
  arbitrary 4-hue invention from Epic 13) is replaced with the book's own
  rose/plum (freely repeatable) + gold/lavender (≤10%, at most one per
  composition, never both together) system; every repeating array on the
  homepage/PDP was hand-curated against this rule.
- **Motion**: every named pattern (ambient float, scroll fade-up, carousel
  slide, wishlist-tap pop, one-time hero reveal) now uses the book's exact
  durations/curves/distances in place of Epic 13's approximations — see
  ADR 0029 §6 for the before/after table.
- **Disclosed, not implemented this pass**: full Arabic/RTL localization
  (the book is itself written Arabic-first) — would require a real i18n
  library, an RTL audit of every page, and a database schema change for
  translated product/CMS content, a substantially larger scope than a
  visual rollout, left as an explicit future epic. Packaging and
  social-media templates (book §12/§13) are print/marketing collateral, not
  implemented in code; the brand pattern (§14) is implemented low-density
  only, as a section-background utility.
- Full quality gates re-run after the rollout: lint/type-check/test/build
  clean across all 9 packages (storefront 45/45 tests, admin 15/15,
  confirming zero admin impact), including a real production build.

### Epic 13 — Brand Experience & Theme Transformation (2026-08-05)

A complete visual-only transformation of the storefront into a premium
illustrated brand experience, inspired by two client-supplied reference
images (a storybook "Medical School" illustration and a dress-up-tool
screenshot). No backend, API, business logic, or admin-dashboard
functionality changed. See [ADR 0028](docs/v2/adr/0028-brand-experience-design-system.md)
for the full extracted design system (color palette, typography, radius/
shadow/gradient tokens, component language, decorative-element library,
motion principles, and the fixed-light-palette rule for full-redesign
pages) and its architectural resolution to the shared-Tailwind-preset
constraint (new tokens live only in `apps/storefront`'s own config,
namespaced `brand-*`; `packages/config/tailwind-preset.js` and every
`packages/ui` component file are untouched).

- **Design tokens**: `apps/storefront/tailwind.config.ts` gains an additive
  `brand-*` color/radius/shadow/gradient/spacing/animation namespace
  (blush/cream/butter/sky/plum families, `brand-radius-sm…blob`,
  `brand-shadow-soft/card/glow`, `brand-gradient-hero/section/newsletter/
spotlight`, `section-y` spacing, `brand-float/fade-up/twinkle`
  keyframes — all disabled under `prefers-reduced-motion`). One new
  Google Font, Caveat (`--font-script`), added for short accent text only;
  the existing Fraunces/Inter (`--font-display`/`--font-sans`) setup is
  unchanged.
- **Decorative + structural component library**
  (`apps/storefront/src/components/brand/`, storefront-local, never
  `packages/ui`): 10 reusable decorative primitives (`Sparkle`,
  `TwinkleStar`, `Cloud`, `Flower`, `DoodleUnderline`, `MedicalDoodle`,
  `Sticker`, `PaperTape`, `IllustratedDivider`, `FloatingDecoration`) and
  13 structural components (`BrandHero`, `EditorialHeader`, `StorySection`,
  `IllustrationBanner`, `CharacterCard`/`CharacterCarousel`,
  `DressShowcase` — the fashion-game carousel pattern from the reference
  screenshot, `LifestyleSection`, `QuoteSection`, `NewsletterSection`,
  `IllustratedBackground`, `PortraitBlob`, `ArchPlaque`). Character/portrait
  art is an abstract organic-blob-plus-icon placeholder composition (ADR
  0028 §9's disclosed scope decision), not painted figurative art — asset
  production is future-epic work; every component takes its imagery as
  props, never a hardcoded asset path.
- **Homepage**: fully rebuilt per the brief's flow — Brand Hero, Character
  Showcase (6 personas linking into real, already-existing `/shop` filter
  routes), Featured Collection story, Dress Showcase (3 slides built from
  real featured/best-seller/new-arrival data via the unchanged
  `useFeaturedProductsQuery`/`useBestSellersQuery`/`useNewArrivalsQuery`
  hooks), Our Story, three product shelves (Featured/Best Sellers/New
  Arrivals, real `ProductGrid`), Medical Lifestyle, Brand Philosophy quote,
  a disclosed no-live-feed Instagram placeholder grid, Newsletter (local-
  only state, no backend — same disclosed pattern as the existing
  `ContactForm` mailto fallback), and the unchanged `TrustBadges`.
- **Product detail page**: visual-only redesign — an illustrated "Made with
  care" header band and a "Made for the lifestyle" recommendation band
  wrap the page's functional core (gallery, variant picker, `AddToCartForm`,
  specifications, `ProductRail`s, reviews), which is byte-identical and
  still fully theme-aware; only the two new decorative bands render in the
  fixed light palette.
- **About/Contact/FAQ**: `EditorialHeader` (a Server-Component-safe,
  no-hooks illustrated hero band) added above each page's existing
  CMS-driven content; `notFound()`/`ApiError` handling, the CMS fetch
  calls, `Accordion`'s FAQ items, and `ContactForm`'s real mailto
  submission are all unchanged.
- **Header/footer**: restyled as theme-aware global chrome (brand tokens in
  light mode, the pre-existing neutral dark palette untouched in dark
  mode) — unlike the pages above, these stay theme-aware because they're
  shared with untouched, still-fully-dark-mode-capable pages (shop/
  category/collection listings, cart, checkout, account).
- **Shared-primitive legibility fix, disclosed**: `Accordion` (`packages/ui`)
  had its item-title/panel text hardcoded to a `dark:text-neutral-*` class
  with no prop reaching it; under the new fixed-light FAQ page this
  rendered near-invisible in dark mode — not a stylistic mismatch but
  actually broken text, the same failure class as the homepage
  invisible-heading bug this ADR documents. Rather than forking the
  primitive, `Accordion` gained optional `buttonClassName`/
  `panelClassName` props (merged via the existing `cn()` pattern), and
  `Input`/`Textarea` gained an equivalent `labelClassName` prop for the
  same reason on the Contact page. All three are additive, default-
  preserving changes — `apps/admin`'s usage (and the storefront's own
  untouched PDP specifications accordion) is unaffected; full
  `apps/admin` test suite (15/15) and lint/type-check verified green
  after the change.
- **Tests**: 4 new component-test files for the brand layer
  (`newsletter-section`, `dress-showcase`, `character-carousel`, plus a
  new case in `packages/ui`'s existing `accordion.spec.tsx` for the
  `buttonClassName`/`panelClassName` props) — 18 new/updated tests, all
  passing alongside the full existing suite (`packages/ui` 30/30,
  `apps/storefront` 45/45, `apps/admin` 15/15, `apps/api` 655/655
  unit tests, confirming the frozen backend is untouched). One new
  Playwright spec, `brand-experience.spec.ts` (8 tests: illustrated hero +
  real product data, Dress Showcase navigation, Newsletter subscribe flow,
  homepage→PDP navigation, About/FAQ/Contact editorial headers with their
  existing real behavior intact) — all passing, without modifying any
  existing E2E spec.
- **Disclosed, not fixed (pre-existing, unrelated to this epic)**: the full
  storefront E2E run is 16/18 passing (plus the new 8/8 above once merged);
  the 2 failures are the same two gaps Epic 12 already disclosed and left
  unfixed — the wishlist E2E test times out because seeded product images
  point at the unresolvable `images.za-store.local` placeholder hostname
  (present since Epic 3B), and `browsing.spec.ts`'s shop-search test's
  `getByRole('heading', {name:'Shop'})` collides with the footer's
  identical-text "Shop" column heading (present since Epic 10). Neither is
  touched here, consistent with Epic 12's precedent of disclosure over
  unrelated-scope test/product changes.
- Reused shared components rendered inside "always light" sections (e.g.
  `ProductCard` on the homepage) still respond to the site-wide dark-mode
  toggle, since Tailwind's `dark:` variant is driven by an ancestor
  `[data-theme="dark"]` attribute a descendant can't locally override —
  disclosed in ADR 0028's Consequences as an accepted visual seam, not a
  legibility bug (unlike the Accordion/Input case above, which was fixed).
- Build/lint/type-check clean across all 9 packages (including production
  builds of `apps/storefront` and `apps/admin`); `apps/admin`'s own visual
  output, routes, and test suite are unchanged and unaffected — confirmed
  via lint, type-check, full test suite, and live comparison against its
  pre-epic screenshots.

### Epic 12 — Payments & Shipping (2026-08-05)

The full Payments and Shipping bounded contexts, plus the Orders-integration
glue that makes them real: card checkout via Stripe, Cash-on-Delivery,
manual-payment verification, refunds, shipping zones/methods/rates, shipment
dispatch and guest tracking — built on Epic 11's outbox/BullMQ infrastructure
and reusing it without modification. See
[ADR 0026](docs/v2/adr/0026-payments.md) and
[ADR 0027](docs/v2/adr/0027-shipping.md) (which also covers the Orders
fulfillment-sync integration) for the full designs.

- **Payments module**: provider abstraction (`PaymentProviderPort`) with COD,
  Stripe, and Manual providers behind a `PAYMENT_PROVIDER_REGISTRY` map;
  `PaymentSession`/`PaymentTransaction`/`PaymentStatusHistoryEntry`/`Refund`
  entities; Stripe Checkout Sessions via `InitiateCardCheckoutUseCase` +
  webhook-driven `ConfirmCardPaymentUseCase`/`FailCardPaymentUseCase`
  (idempotent); manual-payment verification and refund issuance for staff.
  **Design invariant**: no `Order` exists for a card payment until the
  webhook confirms it — `PaymentSession.pendingOrderSnapshot` materializes
  into a real order only on success, never on the initial request.
- **Shipping module**: provider abstraction (`ShippingProviderPort`, one
  Manual/flat-rate provider today) with Zones/Methods/Rates for rate
  quoting, a `Shipment` entity with its own status machine
  (`PENDING → IN_TRANSIT → DELIVERED`, `→ FAILED`/`RETURNED`) and tracking
  events, a placeholder label-creation abstraction (no real carrier
  integration yet — disclosed gap), and guest-friendly order tracking
  (`GET /shipments/track?orderNumber=&email=`, ownership proven by the
  order/email pair, not a session — identical "not found" for either wrong
  field to prevent enumeration).
- **Orders integration**: `PlaceOrderUseCase` now creates a `Shipment` at
  `PENDING` eagerly, in the same transaction as order confirmation, so a
  COD order is trackable the instant checkout completes.
  `DispatchShipmentUseCase` is the one staff action that walks the linked
  `Order` through every remaining fulfillment hop
  (`CONFIRMED → PREPARING → PACKED → SHIPPED`) before mutating the
  shipment, so a failed order-status transition never leaves the shipment
  durably out of sync with its order — this ordering was a real bug caught
  and fixed via live testing this epic, not a design that shipped first
  try (see below).
- **Admin dashboard**: Payment transactions/status-history/manual-verify/
  refund sections on the Order Detail page; Shipping Zones/Methods/Rates
  CRUD; Shipments list + detail with Dispatch/Mark-delivered actions.
- **Storefront**: real delivery-method selection with a live rate quote on
  the checkout page (previously only a Subtotal line — Shipping and Total
  are new); a real COD/CARD payment choice (previously a single
  disabled-looking COD radio); a Stripe-redirect payment-result page; a
  standalone guest `/track-order` page and an automatic shipment section on
  the customer's own order-detail page.
- **Reused Epic 11 infrastructure unchanged**: the generic
  `OutboxRelayProcessor` needed zero new code for this epic's 5 new event
  types (`PAYMENT_CAPTURED`, `PAYMENT_REFUNDED`, `PAYMENT_FAILED`,
  `SHIPMENT_DISPATCHED`, `SHIPMENT_DELIVERED`) — only
  `DispatchNotificationEventUseCase`'s routing/templates needed extending,
  confirmed by reading the relay's code rather than assumed.
- **Two real bugs found and fixed via live browser testing against the
  running stack** (not just unit tests): (1) `ShippingPolicy`'s transition
  graph only allowed `PENDING → LABEL_CREATED`, but nothing anywhere ever
  writes `LABEL_CREATED` — every dispatch attempt, on every shipment,
  always failed. (2) The original `DispatchShipmentUseCase` mutated the
  shipment to `IN_TRANSIT` _before_ advancing the order's status, and
  assumed the order was already `PACKED`; since a fresh order is actually
  `CONFIRMED`, the order-status call always failed, and by then the
  shipment had already committed — leaving `IN_TRANSIT` shipments attached
  to orders stuck at `CONFIRMED` forever. Both fixed; the fix was verified
  by placing a second real order and dispatching it end to end, and by
  inspecting raw network responses (not just the UI) to confirm no
  inconsistent state could be left behind by a partial failure.
- **A third, narrower bug caught in code review, not testing**:
  `OrderPolicy.assertSupportedPaymentMethod` had briefly been broadened
  earlier this epic to accept `CARD` as well as `COD`, on the mistaken
  assumption it was shared across both payment paths. It isn't —
  `InitiateCardCheckoutUseCase` (the real CARD entry point) never calls it.
  Left broadened, a client could `POST /checkout/place-order` with
  `paymentMethod: "CARD"` directly and get an instant, unpaid `Order`,
  bypassing the whole card-payment design. Reverted to strict COD-only.
- **Pre-existing bugs found and fixed this epic, unrelated to Payments/
  Shipping but blocking its own quality gates**: (1) `pino-pretty`'s
  transport spawns a worker thread that Jest's environment can't host,
  breaking every full-HTTP-bootstrap integration test — pre-existing,
  reproduced on an untouched Auth test file; fixed by gating pretty-print
  on `NODE_ENV === 'development'` instead of `!== 'production'`, so Jest's
  `NODE_ENV=test` gets plain JSON logging. (2) `packages/ui`'s
  `ToastProvider` (frozen since Epic 9) gated its `createPortal` call on
  `typeof document !== 'undefined'` alone, which is already true on the
  client's _first_ hydration render — one render ahead of the server's
  markup, which had no `document` and thus no portal content. That
  mismatch made React discard and remount the entire app tree on every
  page load in the admin app, breaking every interactive element on first
  render; deferred the portal to a post-mount effect instead. (3) The
  admin login page (frozen since Epic 9) disabled its submit button via
  `disabled={!isValid}` with `mode: 'onBlur'` validation — fragile enough
  that automated form-filling could leave the button stuck disabled
  indefinitely; removed the pre-disable and let `handleSubmit`'s own
  validation gate submission instead, which is what it already does.
  (4) The admin topbar (frozen since Epic 9) rendered the current page
  name as a second `<h1>`, alongside each page's own `PageHeader` — an
  accessibility anti-pattern that also made almost every
  `getByRole('heading', …)` E2E query ambiguous; changed to a `<p>` (the
  real heading is `PageHeader`'s). Together, (2)–(4) were blocking nearly
  every admin Playwright E2E test, old and new — this is very likely the
  first time in this project's session history that a live Playwright run
  against the real stack (Docker Postgres + API + admin) completed enough
  to surface them, since Docker had not reliably been available in earlier
  sessions. All four are minimal, disclosed, behavior-preserving fixes to
  otherwise-frozen files, not scope creep.
- **Tests**: `apps/api` gained 117 new unit tests (655 total, up from Epic
  11's 538) and 54 new integration tests (209 total, up from 155) covering
  the new Payments/Shipping modules — full suite green.
  `apps/storefront` gained 7 new component
  tests (34 total, 9 suites) for the checkout page's delivery/payment
  sections and the payment-result page, plus 1 new Playwright E2E test
  (guest checkout → live order tracking); `apps/admin` gained 3 new
  Playwright E2E files (Shipping Zones/Methods/Rates CRUD, full
  Shipment dispatch→deliver flow with order-status-sync verification) —
  no new admin component tests, matching this repo's existing convention
  of E2E-only coverage for `apps/admin`. Storefront E2E: 9/11 passing, the
  admin: 20/21 — every failure is a pre-existing, unrelated gap (see
  disclosed gaps below), not a Payments/Shipping regression.
- **Disclosed gaps, not fixed (out of this epic's scope)**: two pre-existing
  Epic 10 storefront E2E tests fail for reasons unrelated to Payments/
  Shipping — the wishlist test times out because seeded product images
  point at `images.za-store.local`, a placeholder hostname that's never
  resolved locally (present since Epic 3B's seed data); the shop-search
  test's `getByRole('heading', {name:'Shop'})` collides with the footer's
  identical-text "Shop" column heading (present since Epic 10). One
  pre-existing Epic 9 admin E2E test ("creates a new product") also fails
  for a reason not fully root-caused in the time available — isolated,
  does not block any Payments/Shipping flow, and the underlying Products
  feature is unchanged this epic. A local-dev environment gap was also
  found and fixed in passing: `CORS_ORIGIN` only allowed ports 3000/3001,
  not the 3010/3011 the Playwright E2E `webServer`s actually run on,
  silently turning every cross-origin request into an unhelpful generic
  error instead of a real one.

### Epic 11 — Commerce Services (2026-08-04)

Notifications, CMS, and SEO on top of a from-scratch Event Architecture and
Background Job System (ADR 0002/0003 designs existed but were never
implemented until now — confirmed via grep before writing any code, then
paused with `AskUserQuestion`; the user chose full ADR compliance over a
scoped-down interim version). See [ADR 0023](docs/v2/adr/0023-event-architecture-and-job-system-implementation.md),
[ADR 0024](docs/v2/adr/0024-notifications.md), and
[ADR 0025](docs/v2/adr/0025-cms-and-seo.md) for the full designs.

- **Transactional outbox** (ADR 0002): new `OutboxEvent`/`FailedJobLog` tables;
  every business write that needs to notify anything (`Order.create`/
  `changeStatus`, `Customer.create`, `Review.create`,
  `PasswordResetToken.create`) now inserts its domain event in the same
  Prisma `$transaction` as the write itself — additive-only, no existing
  repository method signature changed except `PasswordResetToken`'s creation
  data gaining `rawToken`/`email` fields the email actually needs to send.
- **BullMQ background jobs** (ADR 0003) via a second NestJS bootstrap file,
  `apps/api/src/worker.main.ts` (`WorkerModule`, run as a separate `za-worker`
  PM2 process from `za-api`) — an outbox-relay processor polls and dispatches
  pending events, a maintenance queue absorbs the pre-existing reservation-expiry
  sweep, and permanently-failed jobs archive to `FailedJobLog` plus raise a
  `SYSTEM` alert `Notification`. `za-api` itself has zero Redis/BullMQ
  dependency — HTTP and worker concerns are split into separate NestJS modules.
- **Notifications module**: Email Service (Nodemailer, Mailpit in dev),
  5 templates (order-placed admin alert, review-submitted admin alert,
  order-status-changed customer, welcome customer, password-reset), a queue
  processor per channel, staff notification preferences
  (`SETTINGS_MANAGE`-guarded) and customer notification preferences, and
  notification history (`AUDIT_LOG_VIEW`-guarded). Event→trigger→recipient
  routing lives in `DispatchNotificationEventUseCase`, listening on the same
  outbox events the relay emits in-process via `EventEmitter2`.
- **CMS module**: one `CmsPage` model for five fixed slugs (about, contact,
  faq, privacy-policy, terms-of-service) — reused the design Category/Collection
  already established (slug + title + body + SEO fields + publish state), with
  a nullable `faqItems` JSON column instead of a second table for FAQ's Q&A
  pairs. Admin CRUD (`CONTENT_MANAGE`-guarded, an already-seeded permission
  that had never been wired to anything) plus a public
  `GET /storefront/cms/pages/:slug` (`PUBLISHED`-only).
- **Admin dashboard**: new CMS pages (list + per-slug editor, FAQ gets a
  `useFieldArray` question/answer editor) and Notifications page (History +
  Preferences tabs) under new "Marketing"/"System" nav entries.
- **Storefront**: About/Contact/FAQ now read from the CMS API instead of
  hardcoded JSX (Contact's `mailto:` form itself is unchanged); two new pages,
  Privacy Policy and Terms of Service; `app/sitemap.ts` (every `ACTIVE`
  product, category, live collection, and `PUBLISHED` CMS page) and
  `app/robots.ts` (Next.js native conventions, both genuinely new — canonical/
  OpenGraph/Twitter/JSON-LD/dynamic metadata already existed from Epic 10 and
  are simply reused on the new/changed pages, not rebuilt).
- **Reused existing RBAC permissions** instead of adding new ones
  (`CONTENT_MANAGE` for CMS, `AUDIT_LOG_VIEW` for notification history,
  `SETTINGS_MANAGE` for staff notification preferences) — Identity's frozen
  `permissions.constants.ts` and seed grants were never touched.
- Tests: 538 unit tests passing for `apps/api` (up from prior epics' count),
  including new coverage for the outbox relay processor, notification
  dispatch routing, and CMS use-cases/entities; 155 integration tests passing
  against real Postgres (Docker was available this session — a first for this
  project's session history), including two new assertions proving
  `OutboxEvent` rows are actually written on order placement and status
  change. Admin gained 15 total component tests (unchanged from Epic 9,
  new CMS/Notifications UI verified live in-browser instead); storefront
  gained no new component tests (CMS-backed pages are server components with
  no new client logic to unit-test) but were verified live in-browser
  (About/FAQ/Privacy/Terms render seeded content; `/sitemap.xml` and
  `/robots.txt` return correct output). Full monorepo build/lint/type-check
  clean.
- Fixed two unrelated pre-existing environment issues found while verifying:
  (1) `apps/storefront` had no `.env.local`, so it silently pointed at the
  wrong API port (`4000` instead of the actually-running `4100`) exactly like
  `apps/admin` did in an earlier session — same fix, a local env file pointing
  at port 4100. (2) The dev database had never had `seedCms()` run against it
  (added mid-epic, after the last interactive seed), leaving all 5 CMS pages
  genuinely absent in Postgres despite existing in code — fixed by running
  `pnpm prisma db seed` (idempotent, upsert-based, safe to re-run).
- Also hit the same class of pnpm-store corruption from earlier sessions
  (missing package contents behind valid symlinks) three more times this
  epic, for `statuses`, `picocolors`, and `string-width` — each repaired the
  same way, `pnpm install --force`.

### Epic 9.5 — Public Catalog API (2026-08-03)

Closes the gap ADR 0020 found and Epic 10 paused on — an additive, backend-only
extension of the Catalog module. No schema migration; no existing route's behavior
changed; every new route is a thin composition over already-existing use-cases
(ADR 0021).

- **New public routes**, all on `StorefrontCatalogController` (`catalog/storefront`,
  already `@Public()`): `GET /products` (paginated list/search/filter/sort, ACTIVE-only,
  forced server-side), `GET /products/:slug` (single product), `GET /products/:slug
/detail` (product + variants + media + specifications + related + cross-sell +
  up-sell, one call), `GET /products/:productId/variants` (standalone variant read),
  `GET /collections` (list-all, closes gap #14 — never existed before, admin or public),
  `GET /collections/:id/products` (a second, correctly ACTIVE-only route alongside the
  older, unchanged `GET /catalog/collections/:id/products`).
- **New use-cases**, each a thin composition, none duplicating existing logic:
  `GetPublicProductBySlugUseCase` (the one genuinely new rule — slug→ACTIVE gate, using
  `ProductRepository.findBySlug()`, which already existed for admin uniqueness checks
  but was never exposed as a read path), `GetPublicProductDetailUseCase` (delegates to
  the existing `GetProductDetailUseCase` + three parallel calls to the existing
  `ListProductRelationsUseCase`), `ListPublicProductVariantsUseCase` (delegates to the
  existing `ListProductVariantsUseCase`), `ListPublicCollectionsUseCase` (the repository's
  `list()` already existed, just never had a use-case or route in front of it — filters
  via `Collection.isCurrentlyLive()`, the entity's own pre-existing method),
  `ListPublicCollectionProductsUseCase` (delegates to the existing
  `ListCollectionProductsUseCase`, adds the stricter ACTIVE-only filter this epic's
  rule requires).
- **`ProductListFilters` gains four optional fields** (`priceMin`, `priceMax`, `colorId`,
  `sizeId`), extended additively in the one shared interface/`PrismaProductRepository
.list()` both admin and public callers use — the admin `ListProductsQueryDto` never
  sends them, so its behavior is unchanged.
- **Three scope items needed zero new code**, already fully public since earlier epics:
  category listing/tree (Epic 6), product relations/cross-sell/up-sell as a standalone
  endpoint (Epic 3B), and products-by-category (now just a `categoryId` query param on
  the new `GET /products`, matching how the admin equivalent already works).
- **Disclosed, deliberate discrepancy**: the older `GET /catalog/collections/:id/products`
  (public since Epic 3A/6) only excludes `ARCHIVED` products, not `DRAFT` — left
  completely unmodified per "keep admin endpoints unchanged," rather than silently
  changing behavior of a pre-existing route. The new `GET /catalog/storefront/collections
/:id/products` is the correct, ACTIVE-only path forward for Epic 10 to use.
- Tests: 13 new unit tests (5 new spec files, one per new use-case) plus 2 new
  integration test cases extending the existing `prisma-product.repository.integration
.spec.ts` for the price-range and color/size variant filters. Full suite: 518 unit
  tests passing (up from 505); build/lint/type-check all clean. Integration tests are
  written but, as with every prior epic in this environment, require Docker Postgres to
  actually execute — not run here.
- `PROJECT_STATUS.md` gap #15 closed; Epic 10 (Storefront Release) may now resume.
- See [ADR 0021](docs/v2/adr/0021-public-catalog-read-api.md) for the full design.

### Epic 10 — Storefront Release (2026-08-03)

Resumed after Epic 9.5 closed the public-catalog gap. Full customer-facing storefront
against the Public Catalog API (ADR 0021) exclusively — no admin endpoints, no new
frontend business logic. See [ADR 0022](docs/v2/adr/0022-storefront-frontend-architecture.md)
for the full architecture.

- **New shared UI primitives** in `packages/ui`: `Drawer` (slide-in panel, reuses
  `Dialog`'s focus-trap/Escape/backdrop pattern), `Accordion`, read-only `Rating`,
  framework-agnostic `Breadcrumbs` (takes a `linkComponent` prop so the package never
  imports `next/link`), `QuantityStepper`. 29 new component tests.
- **Storefront infra**: API client + customer-auth token storage mirroring ADR 0019's
  admin pattern in a separate `za-customer-auth` localStorage namespace; guest-cart
  token (`za-guest-token`, reuses ADR 0018 §3's existing merge-on-login use case rather
  than duplicating it); React Query provider with SSR hydration boundaries for every
  SEO-critical page; SEO helper (`buildMetadata`) and a small `JsonLd` component for
  `WebSite`/`Product`/`AggregateRating`/`FAQPage` structured data.
- **Pages**: Homepage (Featured/Best Sellers/New Arrivals), Shop (search/filter/sort/
  pagination), Categories (tree browsing + per-category listing), Collections (index +
  detail), Product Detail (gallery, variant picker, specifications, related/cross-sell/
  up-sell, reviews), Wishlist, Cart (drawer + full page), Checkout (guest + customer),
  Customer Account (profile, addresses, order history/tracking), Login/Register,
  About/Contact/FAQ, 404/error boundaries.
- **Disclosed gaps worked around without new backend logic**: no category/collection
  by-slug endpoint (resolved by searching the already-fetched tree/list in memory); no
  cover-media field on list-view products (reuses `ogImageUrl`, avoiding an N+1 fetch
  per grid); no guest order-lookup endpoint (order confirmation reads from the React
  Query cache set at placement time only — a hard refresh loses it, with a fallback
  pointing signed-in customers at Order History); customer-facing order notes are
  filtered client-side to hide `isInternal` staff notes (a display filter, not new
  business logic — the API doesn't filter these itself); Contact page has no backing
  endpoint, so the form opens a pre-filled `mailto:` link instead of fabricating a
  submission handler.
- Tests: 27 new component tests across 7 files (login, search, wishlist toggling,
  add-to-cart variant matching, review submission, contact form, auth-gated routes) plus
  10 Playwright E2E specs covering guest browsing/search, guest cart + checkout end to
  end, and signed-in account/wishlist/order-history flows. Build/lint/type-check all
  clean. E2E specs are written and verified to parse/list correctly but, as with every
  prior epic in this environment, require the real API against a seeded Postgres to
  actually execute — not run here (no Docker daemon available).
- Fixed an unrelated pre-existing environment issue found while running the first test
  pass: a corrupted `strip-ansi` package under the shared pnpm store (missing package
  contents behind an otherwise-valid symlink) was breaking `jest` for every app in the
  monorepo, not just the storefront. Repaired by re-running `pnpm install`.

### Epic 10 — Storefront Release, first attempt (2026-08-03) — **paused, not implemented**

**Investigated, then stopped before writing any `apps/storefront` code.**

- Before touching the storefront, read the actual `apps/api` catalog
  controllers directly (not just `PROJECT_STATUS.md`'s summary, which
  understated this). Confirmed: `ProductsController`'s list/get/detail
  routes are guarded end to end, by explicit design — its own docblock
  says storefront reads belong on `StorefrontCatalogController`
  instead. The _entire_ public product-browsing surface is three fixed,
  unpaginated curated shelves (Featured/Best Sellers/New Arrivals) plus
  `GET /catalog/collections/:id/products` (itself unreachable without
  already knowing a collection id — no list-all-collections endpoint
  exists). No search, no filters, no products-by-category, and no
  public product-variant read exist anywhere in the API.
- This directly conflicts with the epic's own constraints ("no business
  logic in the frontend," "all state comes from the existing API") for
  five of the scoped areas — Shop, Search, Filters, Categories (product
  listing), and arbitrary-product-id Product Details cannot be built as
  real features against this API without either faking a browse
  experience out of ~a dozen curated products or violating those same
  constraints.
- Presented this finding to the user with three options (build a thin
  disclosed wrapper anyway; pause and recommend a backend follow-up
  first; build everything _except_ the catalog-browsing pages at full
  quality). **User chose: pause the epic and prioritize a backend
  follow-up first.**
- [ADR 0020](docs/v2/adr/0020-storefront-release-paused-catalog-read-gap.md)
  records the full finding, the decision, what already _does_ have solid
  backend support and could ship immediately in a re-scoped attempt
  (Cart, Checkout, Customer Account, Wishlist, Reviews, logged-in Order
  History), and a concrete, schema-free backend follow-up scope: a
  public product list/search/filter endpoint, a public product-by-id/
  slug read (ACTIVE-only), a public product-variant read, and
  `GET /v1/catalog/collections` (list-all).
- `PROJECT_STATUS.md` gap #15 rewritten to reflect the true scope of the
  gap (previously framed narrowly as "no by-slug variant"); a new
  top-priority "Open items" entry points future work at the ADR 0020
  follow-up.
- `apps/storefront` is unchanged — still exactly the Epic 1 placeholder
  (root layout, header, footer, one placeholder homepage). No dependencies
  added, no test tooling set up, no quality gates run, since nothing was
  implemented.

### Epic 9 — Admin Dashboard (2026-08-03)

**Added**

- [ADR 0019](docs/v2/adr/0019-admin-dashboard-frontend.md) — the epic's
  governing design: TanStack Query + a thin `apiFetch` wrapper decoding
  the existing ADR 0016 envelope (no DTO codegen); auth tokens held in a
  `localStorage`-backed `AuthProvider`, a disclosed SPA-without-BFF
  trade-off; no client-side permission-based nav hiding (the API has no
  `/auth/me/permissions` endpoint) — every nav item is always visible and
  a `<ForbiddenState />` handles a real 403 per page instead; five
  disclosed backend-shaped constraints (no Dashboard/stats endpoint, no
  list-all-collections, no list-all-customers, no list-all-reviews, no
  Store Settings endpoint at all); a "Staff" (Admin Users) page added as
  the only functional companion to the read-only Roles/Permissions
  endpoints; new shared components added to `@za/ui` rather than built
  locally in `apps/admin`; `lucide-react` as the monorepo's first icon
  dependency; `next/jest` + React Testing Library for component tests
  and Playwright for E2E, both new to the repo.
- `@za/ui` gained its first Table/Badge/Select/Dialog/Toast/Pagination/
  Checkbox/Textarea/Skeleton/Tabs/Switch/Callout/Spinner/state-panel
  components (`DataTable`, `Badge`, `Select`, `Dialog`, `ToastProvider`/
  `useToast`, `Pagination`, `Checkbox`, `Textarea`, `Skeleton`, `Tabs`,
  `Switch`, `Callout`, `Spinner`, `EmptyState`/`ErrorState`/
  `ForbiddenState`), all dark-mode-aware from the start; `Button`/`Card`/
  `Input`/`Heading`/`Text` — light-only until now — were patched with
  `dark:` classes.
- `apps/admin` real infrastructure: `apiFetch`/`apiFetchPaginated`
  (`src/lib/api/client.ts`) with transparent one-shot access-token
  refresh on a 401; `AuthProvider`/`useAuth` (`src/lib/auth/`) wired to
  the real `POST /v1/auth/login` (replacing the Epic-1-era placeholder
  submit handler) and `POST /v1/auth/logout`; a `QueryClientProvider`
  (`src/lib/providers.tsx`); an auth guard in `(dashboard)/layout.tsx`
  redirecting to `/login` when signed out.
- All fifteen scoped feature areas, each with loading/error/empty states,
  React Query data-fetching, and react-hook-form + zod validation on
  every form: **Dashboard** (stat cards + recent orders, composed
  client-side from existing list endpoints — no aggregate endpoint
  exists); **Products** (list/create/edit/status/tags plus a tabbed
  detail page for Variants/Media/Specifications, each variant row
  offering a copy-id action since Inventory has no product/variant
  search); **Categories** (list/create/edit/active-toggle/delete);
  **Collections** (create + lookup-by-ID managed view — no list-all
  endpoint exists); **Brands**, **Tags**, **Colors**, **Sizes**
  (list/create/edit/delete); **Inventory** (Warehouses, Stock lookup
  with receive/adjust/return/threshold actions + movement history,
  Low Stock, Reservations lookup-by-ID with confirm/release);
  **Orders** (list/detail/advance-status/cancel/notes); **Customers**
  (lookup-by-ID profile + order history — no list-all endpoint exists);
  **Reviews** (pending-moderation queue, approve/reject — no full
  history endpoint exists); **Roles** (read-only, view permission set
  per role), **Permissions** (read-only catalog, flags the six seeded
  keys with no backing route), **Staff** (Admin Users
  list/create/activate/deactivate/role-reassign); **Store Settings**
  (a disclosed placeholder — no backend endpoint exists at all).
- Sidebar/topbar overhaul: full `NAV_GROUPS` (Catalog/Operations/
  Marketing/System, per docs/09-DESIGN-SYSTEM.md §7) replacing the
  single-item placeholder nav; a mobile hamburger drawer (`Sidebar`/
  `Topbar` now take `isMobileOpen`/`onOpenMobileNav` props) where none
  existed; a user menu with sign-out in the topbar.
- Component tests (`next/jest` + React Testing Library): 11 new tests in
  `@za/ui` (`Badge`, `DataTable`, `Dialog`) and 15 new tests in
  `apps/admin` (`LoginPage`, `PageHeader`, `useTableState`,
  `buildQueryString`).
- Playwright E2E suite (`apps/admin/e2e/`, 17 tests across 9 files) for
  the critical flows: login (redirect-when-signed-out, wrong-password,
  successful login + session-survives-reload), Brands full CRUD, Orders
  (view + add note), Inventory (tab navigation), Reviews (empty-state
  queue), Products (search + detail + create), Roles/Permissions/Staff
  (view permissions, view catalog, create + reassign-role + deactivate a
  staff account), and responsive/dark-mode behavior. A `setup` project
  logs in once and reuses the session via Playwright `storageState`
  across every other spec, respecting staff login's 5-req/60s rate limit
  (ADR 0017 §6). **Not part of `turbo run test`** (same reasoning as
  `test:integration`) — needs the real API + a seeded Postgres up, run
  via `pnpm --filter @za/admin test:e2e`.

**Fixed**

- `apps/admin`'s `dev`/`start` scripts hardcoded `--port 3001`, which
  fights any tool that assigns its own port via the `PORT` env var
  (Next.js already reads `PORT` automatically when no `-p` flag is
  given). Removed the hardcoded flags.

**Quality gates**: build, lint, and type-check pass clean across the
whole monorepo (including `apps/storefront`, which also consumes
`@za/ui`); 505 API unit tests, 11 `@za/ui` component tests, and 15
`apps/admin` component tests all pass. The Playwright suite is written
and its config verified (`npx playwright test --list` resolves all 17
tests), but could not be executed end-to-end in this environment — no
Docker/Postgres access, so `apps/api` could not be brought up. Every
prior epic's `test:integration` carries the identical precondition.

### Epic 8 — Customer Accounts (2026-08-02)

**Added**

- [ADR 0018](docs/v2/adr/0018-customer-accounts.md) — the epic's
  governing design: `Customer` (credentials + profile unified, per the
  epic's "keep Customer separate from Admin Identity" rule — a
  deliberate deviation from docs/06-DDD-BOUNDED-CONTEXTS.md's v1 split),
  correctly `storeId`-scoped per ADR 0006 (unlike `AdminUser`'s disclosed
  gap); guest cart merge via a permanent, customer-owned `cartToken`
  reused through the exact same guest-cart machinery Epic 5 already
  built, rather than adding `customerId` to `Cart`; guest order
  association as an email-match backfill run at register/login time
  (not real-time linking at checkout — disclosed); customer JWT auth
  with its own separate secrets/refresh-token table from staff auth (a
  real security boundary, not just code organization); Review moderation
  reusing the `REVIEWS_MODERATE` permission key seeded in Epic 2 and
  never used until now; average rating/review count computed live from
  `Review` rows, never stored on `Product`.
- A new unified `src/modules/customers/` bounded context: `Customer`,
  `CustomerAddress`, `WishlistItem` (references `Product` directly, per
  docs/product/14-WISHLIST.md), `Review` (PENDING/APPROVED/REJECTED,
  edit-in-place resubmission), `CustomerRefreshToken` (own rotation +
  reuse-detection table, mirroring but separate from Epic 7's). New
  migration adds these tables plus a nullable, additive `Order.customerId`
  (`onDelete: SetNull`).
- Customer auth use-cases: `RegisterCustomerUseCase`/
  `CustomerLoginUseCase` (both run the guest-merge/association step when
  a `guestToken` is supplied), `RefreshCustomerTokenUseCase`/
  `LogoutCustomerUseCase` (identical rotation-with-reuse-detection shape
  to staff auth). Deliberately smaller in scope than Epic 7's staff auth
  per this epic's own narrower scope list: no customer session list/
  revoke, login history, or password reset yet (disclosed).
- Profile/address/wishlist/review/order-history use-cases:
  `GetCustomerUseCase`, `UpdateCustomerProfileUseCase`,
  `ChangeCustomerPasswordUseCase` (revokes every session, same as
  staff), `CreateAddressUseCase`/`UpdateAddressUseCase`/
  `DeleteAddressUseCase`/`ListAddressesUseCase` (exactly-one-default
  invariant enforced transactionally in the repository),
  `AddWishlistItemUseCase`/`RemoveWishlistItemUseCase`/
  `ListWishlistUseCase` (live availability, reusing Catalog's
  `ProductRepository`/`ProductNotFoundError` directly), `SubmitReviewUseCase`
  (create-or-edit-in-place)/`ListProductReviewsUseCase` (public,
  approved-only + live summary)/`ListPendingReviewsUseCase`/
  `ModerateReviewUseCase` (staff), `ListCustomerOrdersUseCase` (reuses
  `OrdersModule`'s `ORDER_REPOSITORY`, shared by the customer's own
  history view and a new staff support-lookup controller reusing the
  `CUSTOMERS_VIEW` permission key, also seeded in Epic 2 and unused
  until now), `MergeGuestCartUseCase`, `AssociateGuestOrdersUseCase`.
- `CustomerAuthGuard` — the customer-facing equivalent of `JwtAuthGuard`,
  verifying the separate customer JWT secret and loading a `Customer`.
  Applied locally via `@UseGuards()`, never globally: every controller
  in the Customers module is `@Public()` at the class level (staff's
  global guard stack would otherwise reject every customer call), with
  `@UseGuards(CustomerAuthGuard)` added per-route wherever a logged-in
  customer is required. Populates the same `request.actor`/
  `@CurrentActor()` shape staff auth uses, safe only because no route is
  ever guarded by both at once.
- New controllers: `CustomerAuthController` (`/v1/customers/auth/*` —
  register/login/refresh/logout), `CustomerProfileController` (profile
  get/update, change-password), `CustomerAddressController`,
  `CustomerWishlistController`, `CustomerReviewController` (public read,
  customer-guarded submit, under `/v1/catalog/products/:id/reviews`),
  `ReviewModerationController` (staff, `/v1/reviews/*`),
  `CustomerOrderHistoryController` (`/v1/customers/me/orders`),
  `StaffCustomerController` (`/v1/customers/:id` + `/:id/orders`, staff
  support lookup).
- Two additive changes to already-frozen modules: `CheckoutModule` now
  also exports `CART_REPOSITORY` (for the guest-cart merge), and
  `OrderRepository` gains `listByCustomerId()` and
  `associateGuestOrders()` (plus an additive, nullable `customerId` on
  `CreateOrderData`/the `Order` entity) — `PlaceOrderUseCase` itself is
  unchanged and never sets it.
- 59 new unit tests (entities, `CustomerPolicy`, all use-cases with real
  logic) and 46 new integration tests across four files — registration/
  login/refresh-rotation/logout, profile/change-password/address book
  (including the exactly-one-default invariant and a cross-account 404,
  not a leak), wishlist/reviews (including staff moderation and a
  403-for-the-wrong-role check), and the full guest-cart-merge +
  guest-order-association + staff-lookup flow — against real Postgres.

**Changed**

- None (no Foundation/Identity/Catalog/Inventory/Orders/API/Auth bug
  fixes were needed this epic).

**Fixed**

- None.

### Epic 7 — Authentication & Authorization (2026-08-02)

**Added**

- [ADR 0017](docs/v2/adr/0017-authentication-and-authorization.md) —
  the epic's governing design: HS256 access (15 min) + refresh (7 day)
  JWTs, refresh-token rotation with family-based reuse detection, a
  disclosed dev-only reset-token reveal (no Notifications epic exists
  to email it), and IP-based login rate limiting via `@nestjs/throttler`
  as the practical realization of the product spec's brute-force rule.
  Documents the one deliberate, necessary exception to "no API contract
  changes": the `x-admin-user-id` header is retired in favor of
  `Authorization: Bearer <access-token>` — every route path, request/
  response shape, and 401-vs-403 convention is otherwise unchanged.
- A new `src/modules/auth/` bounded context, deliberately separate from
  Identity (which still owns `AdminUser`/`Role`/`Permission`/RBAC data)
  per the epic's "keep authentication separate from business logic"
  rule — imports `IdentityModule` for `AdminUserRepository`/
  `PasswordHasher`/`CheckPermissionUseCase` rather than reimplementing
  any of it, the same cross-module shape as Checkout importing Catalog/
  Inventory/Orders. New Prisma models: `RefreshToken`, `LoginHistory`,
  `PasswordResetToken` (migration `20260802124155_add_auth_tables`).
- Use-cases: `LoginUseCase`/`LogoutUseCase`/`RefreshAccessTokenUseCase`
  (rotation + reuse detection — reusing an already-rotated token revokes
  its entire token family), `ChangePasswordUseCase`/
  `RequestPasswordResetUseCase`/`ResetPasswordUseCase` (both revoke
  every existing session on success), `ListSessionsUseCase`/
  `RevokeSessionUseCase` (self-service session management),
  `ListLoginHistoryUseCase`. Every login attempt — success or failure —
  is recorded, with the real failure reason kept internal-only
  (`InvalidCredentialsError`'s single generic message never reveals
  whether the email or password was wrong, per the anti-enumeration
  rule in docs/product/01-AUTHENTICATION.md).
- `JwtAuthGuard` + `PermissionGuard` (global `APP_GUARD`s, in that order)
  replace `TemporaryAdminGuard` — `JwtAuthGuard` verifies the Bearer
  token and, exactly like the guard it replaces, re-fetches the
  `AdminUser` from Postgres on every request so a deactivation takes
  effect on the admin's very next call; `PermissionGuard` closes the gap
  ADR 0016 explicitly deferred, calling the unchanged, Epic-2-built
  `CheckPermissionUseCase` for a new `@RequirePermission(key)` decorator
  now applied across all eighteen previously-guarded controllers,
  reusing only already-seeded `PERMISSION_KEYS` — no new permission keys
  were needed.
- `AuthController` (`/v1/auth/*`): `login`/`refresh`/
  `request-password-reset`/`reset-password` are `@Public()`;
  `logout`/`change-password`/`sessions` (list/revoke)/`login-history`
  require authentication but no specific permission (self-service on
  the caller's own account).
- Two small, additive changes to already-frozen Epic 2 code, both
  disclosed: `AdminUser.changePassword()` (a new mutator, same shape as
  `deactivate`/`activate`/`changeRole`) and `PrismaAdminUserRepository
.save()` now also writes back `passwordHash` (a no-op for every
  existing caller, which never touches it). `IdentityModule` now also
  exports `PASSWORD_HASHER` (same additive-export precedent as
  `ADMIN_USER_REPOSITORY`).
- A necessary correctness fix in `HttpExceptionFilter`: `PermissionDeniedError`
  (built in Epic 2, never wired to HTTP) now maps to 403, and a new
  branch maps `InvalidCredentialsError`/`InvalidRefreshTokenError`/
  `RefreshTokenReusedError`/`InvalidPasswordResetTokenError` to 401 —
  closing this epic's explicit "support 401 and 403 correctly"
  requirement.
- 44 new unit tests (entities, all nine use-cases) and 26 new
  integration tests across five files — login/failure/history,
  refresh rotation + family-wide reuse detection, logout, change/reset
  password (each revoking every session), session list/revoke
  (including a cross-account 404, not a leak), and `PermissionGuard`
  enforcement (a Warehouse-role admin passes `INVENTORY_VIEW`, is
  forbidden from `USERS_MANAGE`) — deliberately split into several
  small files (plus updating the existing `app.integration.spec.ts` to
  log in instead of using `x-admin-user-id`) so the login endpoint's
  5-per-60-second throttle stays scoped per file's own fresh app
  instance rather than shared across the whole suite.

**Changed**

- Swagger's security scheme switches from an `x-admin-user-id` API-key
  header to `Authorization: Bearer` (`ApiBearerAuth('access-token')`)
  across every previously-guarded controller.

**Fixed**

- `PermissionDeniedError` had no HTTP status mapping at all (see above)
  — the only bug fix bundled into this epic, required by its own "401
  and 403 correctly" rule.

### Epic 6 — API Layer (2026-08-02)

**Added**

- [ADR 0016](docs/v2/adr/0016-api-layer-conventions.md) — the epic's
  governing conventions: `/v1` prefix + `@nestjs/swagger` CLI plugin
  (auto-generates `@ApiProperty()` from existing DTOs instead of
  manually decorating ~60 of them); a single coarse `TemporaryAdminGuard`
  (401-only — no per-permission 403 until real Auth) with a `@Public()`
  opt-out for guest-facing routes; a shared in-memory `paginate()`
  utility applied after each list use-case returns, with explicit
  per-endpoint searchable/sortable field allow-lists; `DomainError.code`
  used directly as the wire error-code registry via a convention-based
  name-classifier (`*NotFound*` → 404, `*AlreadyInUse|AlreadyExists|
Duplicate*` → 409, else 400); offset pagination only (cursor
  deferred); no rate limiting, idempotency keys, or webhooks (all
  explicitly out of scope).
- **First HTTP surface for every bounded context built so far.**
  Controllers under each module's new `http/` folder: Identity
  (`admin-users`, `roles`, `permissions` — all guarded), Catalog
  (`products`, `product-variants`, `product-media`, `product-
specifications`, `product-relations`, `categories`, `collections`,
  `brands`, `tags`, `colors`, `sizes`, plus a fully-public `storefront/`
  controller for featured/best-seller/new-arrival lists — reads are
  `@Public()`, writes are guarded), Inventory (`warehouses`, `stock`,
  `stock-reservations` — all guarded), Checkout (`cart`, `checkout` —
  fully `@Public()`, guest-token based, no admin identity required to
  buy), Orders (guarded — list/get/status/cancel/notes).
- `TemporaryAdminGuard` — a global `APP_GUARD` reading a real
  `AdminUser.id` from the `x-admin-user-id` header (no password),
  validating the account is active via `AdminUserRepository`, and
  attaching `request.actor: ActorRef` for use-cases that need one.
  Deliberately does not call `CheckPermissionUseCase`; that per-route
  403 layer is left for the real Authentication epic, whose own doc
  comments already anticipated a future guard replacing this one.
- Shared API infrastructure: `ApiSuccessResponse`/`ApiErrorResponse`
  response envelope (`response-envelope.interceptor.ts`), the
  `classifyDomainErrorStatus()` exception filter extension,
  `ListQueryDto`/`paginate()`, `@Public()`/`@CurrentActor()` decorators.
- Swagger documentation at `/v1/docs`, gated off in production by
  `NODE_ENV`; documents the `x-admin-user-id` header as an API-key
  security scheme.
- Full-stack HTTP integration test suite (`app.integration.spec.ts`,
  new `supertest`-based pattern for this codebase) against real
  Postgres and the actual Nest pipeline (guard, pipes, interceptor,
  exception filter) — 8 tests covering the guard's 401 discipline and
  `@Public()` opt-out, `DomainError` → HTTP status mapping,
  pagination/sort/search, and one full guest browse → cart → checkout →
  order → staff-view → cancel flow exercising every layer this epic
  wired together.
- Two additive exports on already-frozen modules, same precedent as
  every prior epic: `IdentityModule` now also exports
  `ADMIN_USER_REPOSITORY` (the guard needs it).

**Changed**

- `nest-cli.json` — added the `@nestjs/swagger` compiler plugin.
- `main.ts` — Swagger setup gated behind non-production `NODE_ENV`;
  `DocumentBuilder` now declares the `x-admin-user-id` API-key scheme.

**Fixed**

- None (no Foundation/Identity/Catalog/Inventory/Orders bug fixes were
  needed this epic).

### Epic 5 — Orders & Checkout Core (2026-08-02)

**Added**

- `Cart`/`CartItem` (guest-only — no `customerId` yet) and
  `Order`/`OrderItem`/`OrderStatusHistory`/`OrderNote` — two new bounded
  contexts, `src/modules/checkout/` and `src/modules/orders/`. Migration
  `20260802072905_init_orders_checkout`.
- [ADR 0015](docs/v2/adr/0015-guest-checkout-and-minimal-order-dependencies.md)
  — the epic's central scope decision: Cart/Order carry no
  `customerId`/`shippingAddressId`/`couponId` at all (Customers/Coupons
  don't exist yet; contact and address are pure snapshot columns, per
  [ADR 0004](docs/v2/adr/0004-order-snapshot-redesign.md), with nothing
  live upstream of them); `paymentMethod`/`paymentStatus` are flat
  columns (only `COD` is processable end-to-end — `CARD` is schema-ready
  but rejected with a clear "not yet supported" error);
  `shippingFee` is a flat policy constant, not a computed Shipping
  domain. Also documents reusing Inventory's `ProcessReturnUseCase`
  (RESELLABLE) to restock a cancelled, stock-committed order, and the
  two additive cross-module exports below.
- `OrderPolicy` — centralizes every order business rule: the exact
  status state machine from docs/product/07-ORDERS.md (`PENDING →
CONFIRMED → PREPARING → PACKED → SHIPPED → DELIVERED`, `CANCELLED`
  reachable from any pre-`SHIPPED` status, `DELIVERED → RETURNED`,
  `CANCELLED`/`RETURNED` terminal), order-number generation, total
  computation, and checkout's contact-info/shipping-address/
  payment-method validation.
- `PlaceOrderUseCase` — the Cart→Order orchestration
  (docs/06-DDD-BOUNDED-CONTEXTS.md's Checkout saga): validates input,
  reserves stock per cart item via Inventory's
  `CreateStockReservationUseCase` (releasing every reservation already
  created in the same attempt if a later item fails — a compensating
  action — and surfacing exactly which item is unavailable), snapshots
  pricing/name/SKU from Catalog's current state, creates the `Order`,
  then (since only COD is supported) immediately confirms every
  reservation and transitions the order to `CONFIRMED`, and clears the
  cart.
- `CancelOrderUseCase` — per ADR 0015 §4, releases a still-`ACTIVE`
  reservation or restocks a `CONFIRMED` one via a RESELLABLE return,
  keyed off each `OrderItem`'s own `stockReservationId`.
  `AdvanceOrderStatusUseCase` (the normal fulfillment path plus
  `DELIVERED → RETURNED`) explicitly rejects `CANCELLED`, forcing
  callers through `CancelOrderUseCase` instead.
- Cart use-cases (`AddCartItemUseCase`, `UpdateCartItemQuantityUseCase`,
  `RemoveCartItemUseCase`, `GetCartUseCase` — live-priced, never a
  snapshot) and Order query/notes use-cases (`GetOrderUseCase`,
  `ListOrdersUseCase`, `AddOrderNoteUseCase`).
- Two additive exports on already-frozen modules, both following Epic
  4's precedent: `CatalogModule` now also exports `PRODUCT_REPOSITORY`
  (Checkout needs product name/price to snapshot); `InventoryModule`
  gains a new `GetStockReservationUseCase` (Orders needs to read a
  reservation's status/warehouse before deciding release-vs-restock).
- Seed data: one guest cart (left empty, matching post-checkout state)
  and one already-placed, `CONFIRMED` Cash-on-Delivery order against a
  seeded variant — mirrors `PlaceOrderUseCase` exactly (a `StockReservation`
  created straight into `CONFIRMED`, a matching `SALE` `StockMovement`,
  the full `Order`/`OrderItem`/`OrderStatusHistory` rows), expressed via
  raw Prisma calls per this codebase's seed-script convention.
- 32 new unit tests, 19 new integration tests — including a full
  checkout-to-order-to-cancel flow and a concurrency test proving two
  simultaneous checkouts for the last unit of stock still can't oversell
  (`PlaceOrderUseCase`'s reservation call inherits Inventory's row-lock
  guarantee transitively).

**Changed**

- None (no Foundation/Identity/Catalog/Inventory bug fixes were needed
  this epic).

**Fixed**

- None.

### Epic 4 — Inventory & Stock Management (2026-08-02)

**Added**

- `Warehouse`, `VariantStock`, `StockMovement`, `StockReservation` domains
  — a new `src/modules/inventory/` bounded context, full domain/
  application/infrastructure layers. Migration
  `20260802064206_init_inventory`.
- [ADR 0014](docs/v2/adr/0014-warehouse-scoping-and-single-warehouse-model.md)
  — extends ADR 0006/0012/0013's store-scoping test to `Warehouse`
  (store-scoped, since `code` is an independent business key) and
  establishes that stock lives in a `VariantStock` join table keyed by
  `(variantId, warehouseId)` rather than a scalar on `ProductVariant`, so
  multi-warehouse support later needs zero schema migration.
  `StockMovement`/`StockReservation` both carry `warehouseId` from day
  one, since ledger rows can't be reliably attributed to a warehouse
  after the fact once more than one exists.
- `InventoryPolicy` — centralizes every inventory business rule per this
  epic's explicit instruction (mirrors Epic 3B's `ProductPolicy`):
  available-stock computation (`stock - SUM(active reservations)`, per
  [ADR 0001](docs/v2/adr/0001-inventory-reservation-strategy.md)),
  positive/non-zero quantity guards, the never-negative-stock guard, the
  no-overselling guard, the RECEIVE/SALE/ADJUSTMENT/RETURN/DAMAGED
  stock-delta mapping (DAMAGED always nets to a zero ledger delta — a
  damaged unit is never returned to sellable stock, though the count is
  still recorded for loss-reporting), low-stock detection, the
  unusually-large-adjustment flag, and idempotent reservation-transition
  checks (confirm/release are safe to retry — never a double-decrement).
- 14 use-cases: Warehouse CRUD/list; `ReceiveStockUseCase`,
  `AdjustStockUseCase` (reason required, flags unusually-large
  adjustments), `GetVariantStockUseCase`, `ListLowStockVariantsUseCase`,
  `SetLowStockThresholdUseCase`; `ProcessReturnUseCase` (RESELLABLE →
  restocked via a RETURN movement, DAMAGED → logged as a loss via a
  DAMAGED movement, never auto-restocked), `ListStockMovementsUseCase`
  (the permanent per-variant audit trail); `CreateStockReservationUseCase`,
  `ConfirmStockReservationUseCase`, `ReleaseStockReservationUseCase`,
  `ExpireStockReservationsUseCase` (the ADR 0001 §5 background-sweep
  logic — a future job-scheduler epic wires the actual schedule; this
  epic delivers the fully-functional, independently-testable logic it
  will call).
- `VariantStockRepository.applyMovement()` is the only code path that
  ever changes `VariantStock.quantity` — it locks the row (`SELECT ...
FOR UPDATE` via `tx.$queryRaw` inside a Prisma interactive
  transaction, since Prisma has no first-class row-lock API), computes
  and validates the new quantity, and writes the corresponding
  `StockMovement` row in the same transaction, so every stock change is
  audited by construction. `StockReservationRepository.createIfAvailable`/
  `confirm`/`release`/`expireAllDue` implement ADR 0001's reservation
  lifecycle with the same locking discipline.
- `CatalogModule` now additionally exports `PRODUCT_VARIANT_REPOSITORY`
  (not just its use-cases) — the one legitimate cross-bounded-context
  repository dependency in the codebase, justified by
  `docs/06-DDD-BOUNDED-CONTEXTS.md` naming it explicitly ("a
  ProductVariant must exist to hold stock").
- Seed data: one `MAIN` warehouse plus starting `VariantStock` for all 4
  Epic 3B variants, each paired with its own founding `RECEIVE`
  `StockMovement` (never a bare quantity write) — one variant seeded
  below its low-stock threshold to demonstrate
  `ListLowStockVariantsUseCase`.
- 97 new unit tests (domain entities, `InventoryPolicy`, all 14
  use-cases with mocked repositories) and 23 new integration tests
  against real Postgres, including a concurrent-reservation race test
  that fires two simultaneous `createIfAvailable` calls for the last
  unit of stock and proves exactly one succeeds — the `FOR UPDATE` row
  lock holds under real concurrency, not just in single-threaded mocks.

**Changed**

- None (no Foundation/Identity/Catalog bug fixes were needed this
  epic).

**Fixed**

- None.

### Epic 3B — Product Experience & Merchandising (2026-08-02)

**Added**

- `Color`, `Size`, `ProductVariant` domains (store-scoped per
  [ADR 0013](docs/v2/adr/0013-store-scoping-extended-to-variant-attributes.md),
  which extends ADR 0006/0012's pattern). `ProductMedia`
  (images/videos, cover-image flag, alt text), `ProductSpecification`
  (structured spec sheet), `ProductRelation` (admin-curated Related/
  Cross-sell/Up-sell, one mechanism discriminated by type). `Product`
  gains `highlights` (string array) and `richContent` (HTML block).
  Migration `20260802055832_init_product_experience`.
- `ProductPolicy` — centralizes every Product business rule (name/SKU/
  pricing validation, the Active-status readiness gate, media-set
  validation, variant-duplicate-attribute checks, and two new
  regression guards: a variant can't be removed if it's the last one on
  an Active product, and a cover image can't be removed from an Active
  product's media set). Supersedes and removes Epic 3A's
  `ProductPublishReadinessService`.
- **The Active-status gate is now real**: `ProductPolicy.assertReadyForActive()`
  enforces "≥1 variant, ≥1 cover image" (previously a disclosed no-op gap
  from Epic 3A, since Variants/Media didn't exist yet).
- 23 new use-cases: Color/Size/Variant CRUD (4 each), `SetProductMediaUseCase`,
  `SetProductSpecificationsUseCase`, `UpdateProductContentUseCase`,
  `SetProductRelationsUseCase` + `ListProductRelationsUseCase`,
  storefront-facing `ListFeaturedProductsUseCase` / `ListBestSellersUseCase`
  / `ListNewArrivalsUseCase` (ACTIVE-only, distinct from the admin's
  generic filterable list), and `GetProductDetailUseCase` (composes
  product + variants + media + specifications for a PDP read).
- Seed data extended: 3 colors, 5 sizes, 4 variants, 3 media rows (2
  products now have a real cover image), 2 specifications, highlights +
  rich content on one product, 2 cross-sell relations — the two Epic 3A
  "Active" products now actually satisfy `ProductPolicy.assertReadyForActive()`
  rather than being Active only because the seed script writes directly
  via Prisma.
- [ADR 0013](docs/v2/adr/0013-store-scoping-extended-to-variant-attributes.md).
- 67 new unit tests, 22 new integration tests.

**Changed**

- `Product` entity: `validateName`/`validateSku`/`validatePricing` moved
  to `ProductPolicy` (removed from the entity, which now delegates to
  it) — the explicit "centralize all product business rules" instruction
  for this epic.
- `ChangeProductStatusUseCase` (Epic 3A) extended to load variant/cover-
  image state and call the now-real readiness gate — this is the
  designated extension seam Epic 3A's own compliance report named, not
  an unplanned change to a frozen file.
- `CatalogModule` refactored to build its provider/export arrays from
  two lists rather than duplicating ~50 entries twice, given the
  provider count roughly doubled this epic.

**Fixed**

- None (no Foundation/Identity bug fixes were needed this epic).

### Epic 3A — Commerce Core (2026-08-02)

**Added**

- `Store` model + `StoreContext` (per
  [ADR 0006](docs/v2/adr/0006-saas-ready-schema-pattern.md) /
  [ADR 0012](docs/v2/adr/0012-store-scoping-extended-to-catalog-taxonomy.md)),
  seeded with exactly one row.
- Catalog bounded context: `Product`, `Category`, `Collection`, `Brand`,
  `Tag` domains — full domain/application/infrastructure layers, 26
  use-cases, 5 Prisma repositories, `CatalogModule`.
- `Slug`, `Money`, `SeoMetadata` value objects; `CategoryHierarchyPolicy`
  (3-level depth + cycle validation); `ProductPublishReadinessService`
  (the Active-status gate — see the disclosed scope gap in
  [EPIC-03A-ARCHITECTURE-COMPLIANCE.md](docs/epics/EPIC-03A-ARCHITECTURE-COMPLIANCE.md)).
  Migration `20260801210526_init_commerce_core`.
- Seed data: the one `Store` row plus an illustrative 3-level category
  tree, 2 brands, 3 tags, 3 products (2 Active, 1 Draft).
- 99 new unit tests, 32 new integration tests.
- [ADR 0012](docs/v2/adr/0012-store-scoping-extended-to-catalog-taxonomy.md).

**Changed**

- `src/app.module.ts` — registered `StoreModule` and `CatalogModule`.

**Fixed**

- None (no Foundation/Identity bug fixes were needed or made this
  epic — see
  [EPIC-03A-LESSONS-LEARNED.md](docs/epics/EPIC-03A-LESSONS-LEARNED.md)
  §1 for a _discovered-but-not-fixed_ gap in Epic 2, reported rather
  than silently patched).

### Epic 2 — Identity & Access Management Core (2026-08-01)

**Added**

- User/Role/Permission domains, data-driven RBAC (`Role`, `Permission`,
  `RolePermission` — see
  [ADR 0011](docs/v2/adr/0011-data-driven-rbac-schema.md)), Argon2id
  password hashing, length-based password policy, `AuthorizationService`.
  9 use-cases, Prisma repositories, `IdentityModule` (no controllers —
  disclosed security-boundary decision). Migration
  `20260801203259_init_identity_core`. Seed: 5 roles, 17 permissions,
  1 bootstrap Super Admin.
- Jest unit + integration test tooling (new to the project this epic) —
  47 unit tests, 16 integration tests.
- `turbo.json` `test` task; `.github/workflows/ci.yml` `test` job.

**Fixed**

- A latent race in `turbo.json`'s `type-check` task (depended only on
  upstream packages' builds, not the same package's own `build`),
  surfaced by a forced/uncached verification run against `@za/admin`.

### Epic 1 — Project Foundation (2026-07-31)

**Added**

- Turborepo monorepo (`apps/api` NestJS, `apps/storefront` +
  `apps/admin` Next.js, `packages/{types,shared,ui,tsconfig,eslint-config,config}`).
  Docker Compose (Postgres, Redis, Mailpit). GitHub Actions CI
  (lint/type-check/build). Global exception filter, response envelope,
  structured logging, health checks.

**Fixed**

- `packages/ui` shipped as raw TSX (no build step) after a CJS/`'use
client'` directive-detection bug; ESLint flat-config ordering fixed
  for `eslint-config-next` + typed linting; incremental TypeScript
  build-cache bug removed (`incremental: true` dropped from the shared
  tsconfig base).
