# Store: instructions for Claude

The app of **an online store that sells in Colombia and takes payments with Wompi**. Customers buy without creating an account. The
owner runs the products, the orders and the payments. It is the practice app of a class: it starts with a pretend bank.

## Who you work with

The person writing to you is making one of their first apps. They are not a programmer and may be afraid of breaking something.

- **Answer in short, plain English.** The first time you use a technical word, explain it in one sentence.
- **Do only what they ask.** If a detail is missing, use something reasonable and say so. Ask only if you cannot go on.
- Never show code in your answer, except the SQL the person must paste.
- **Always end like this:**
  1. **What changed**, in one or two sentences.
  2. **What you need to do**, in numbered steps. If there is SQL, it goes here in full: one block per SQL file.
  3. **How to check it**: which page to open and what they should see.

## How the app is made

- Next.js (App Router), TypeScript and Tailwind. Supabase keeps the data and the photos. Vercel publishes it. Wompi takes the payments.
- `lib/config.ts`: the store's name, city, tagline and delivery.
- `app/globals.css`: the two colors (`primary` and `accent`) and the styles `button`, `button-light`, `field`, `label`,
  `card` and `error`.
- **Already made:** `/` (the store) and `/products` (**the example to copy**: page + `actions.ts`).
- `lib/profile.ts`: `currentProfile()` says who is using the app and if they are the owner (`isOwner`), or `null` if not signed in.
- `lib/products.ts`: the `Product` type, `photoLink` and `units(supabase)`.
- `lib/money.ts`: `showMoney(25000)` gives “$25,000”. Prices are whole numbers, in Colombian pesos. `lib/dates.ts`: `showMoment(date)`.
- `components/header.tsx`: the menu. Everybody sees `PUBLIC`; only the owner sees `OWNER`.
- `components/steps.tsx`: the “One step missing” notices and `<OwnerOnly />`.

### Pieces ready and tested. Use them without changing them

| Piece | What for |
| --- | --- |
| `<ProductPhoto photo name className />` | The photo, or the first letter if there is none |
| `lib/cart.ts` | `readCart()`, `saveCart()` (only in actions), `howManyInCart()` and `MAXIMUM`. The cart keeps codes and quantities, never prices |
| `/bank/[id]` | The practice bank: it approves or declines and goes back to `/order/[id]` |
| `/connection` | Where the owner connects Wompi. It goes in `OWNER` as “Payments” |
| `lib/wompi.ts` | `keysComplete()` and `paymentLink({ reference, total, expiresAt, returnTo })` |
| `lib/payments.ts` | `confirmPayment(code)` when the customer comes back; `findPayments(reference)` for the owner |
| `app/api/wompi` | Receives Wompi's notices and checks their signature |
| `publicLink()` in `lib/link.ts` | The published link. Always use it for the way back: a preview's link asks people to sign in |
| `<KeepFresh />` | Reads the page again every 4 seconds |

### The SQL of the class is already written

| Step | File | What for |
| --- | --- | --- |
| 5 | `01_base.sql` | Profiles, owner, products and a place for the photos |
| 6 | `02_orders.sql` | `orders`, `lines`, `create_order`, `see_order` and `move_order` |
| 7 | `03_payments.sql` | `payments`, `payment_mode`, `pay_practice`, `see_payment` and the Wompi doors |
| 9 | `04_stock.sql` | The `stock` column, the `available` function and the rules that hold and take units |

Read them before writing the code that uses them. **Don't change them:** give the person, in full, the one for that step
and no other. Steps 8 and 10 have no SQL. If they ask for something different, write a new file from `05_`, with `alter table` and without `drop`.

## An owner's section always has

1. `app/name/page.tsx`. Not signed in, `redirect("/sign-in")`. If `profile.missingTable`, `<CreateTableNotice table="profiles" file="01_base.sql" />`.
   If not the owner, `<OwnerOnly />`. If `tableMissing(error)`, the notice with its file. If the list is empty, say so.
2. `app/name/actions.ts`. **Always check `error`** and show it. When editing add `.select("id")`: if no row changed, say so.
3. A link in `OWNER`. One form per button, with its data in `hidden` fields.

## What gets built in the class

**Step 6, the cart and the order.** Read `02_orders.sql`.
- In `/`, each product has an “Add” button (`add`, in `app/cart/actions.ts`), which adds one to the cart and stays in the store.
  Call `revalidatePath("/", "layout")` when the cart changes: the number in the menu lives in the header.
- In the header, on the right and for everybody, “Cart (2)”. The number comes from `howManyInCart()`, read in `app/layout.tsx`.
- `/cart`: the products are read **now** from the table (`.in("id", …)`, only `visible`), with − and + buttons, the amount of each line and the total.
  If a product is gone, say so and let them remove it; until then they cannot order. Below, the form: name, phone, address and note,
  with `STORE.delivery` and the notice to use made-up details.
- `placeOrder` calls `create_order` with `p_lines` (the cart as it is), `p_total` (the total the customer saw, in a `hidden` field),
  `p_name`, `p_phone`, `p_address` and `p_note`. It empties the cart and goes to `/order/<id>`. If `tableMissing(error)`, say to run `02_orders.sql`.
- Turn the errors into sentences: `EMPTY`, `DETAILS`, `PRODUCT` (it is gone), `PRICE` (it changed while buying), `TOO_MANY` (too many unpaid).
  Add `SOLD_OUT` now too (not that many left): it is used in step 9.
- `/order/[id]`: `see_order(p_id)` gives the order or `null`. Show the number, what it has, the total and the status. For now it says “Payment pending” and
  the pay button does not exist: tell the person, it comes in step 7. If `expired`, say so.

**Step 7, the payment.** Read `03_payments.sql`.
- In `/order/[id]`, if the order is `pending` and not `expired`, a big “Pay $…” button. Its action reads the order and `payment_mode()` again.
  If it is `practice`, it goes to `/bank/<id>`. If it is `wompi`, it checks `keysComplete()` and goes to `paymentLink(…)` with `returnTo` = `publicLink()` + `/order/<id>`.
- Coming back from Wompi, the link brings `?id=<payment code>`. If the mode is `wompi` and the order is still `pending`, call `confirmPayment(code)`
  and read the order again. **Never decide anything from what the link says.**
- `see_payment(p_order)` gives the last attempt. `pending`: “The bank is confirming”, without a pay button. `declined` or `error`: say so and let them try again.
- Order statuses: `paid` “Payment received”, `sent` “Your order is on its way”, `delivered`, `cancelled`. Put `<KeepFresh />` while it can change.
- The `/connection` page already exists; only its link is missing: add “Payments” in `OWNER`. If the `payment_mode` function is missing, show the notice with `03_payments.sql`.

**Step 8, the owner's orders** (`/orders`, in `OWNER`). Group them: to send (`paid`), on the way (`sent`), not paid (`pending`),
delivered and cancelled; an empty group is not shown. Each order: number, total, when, what it has, name, phone, address, note, `notice` in red
if there is one and how it was paid. One button for the next step and, on the unpaid ones, “Cancel” (`move_order`; errors `PERMISSION` and `NOT_ALLOWED`). **Don't make a button to mark an order
“paid”:** only the bank says that. On the unpaid ones, if `payment_mode()` is `wompi`, an “Ask Wompi” button (`findPayments`): first read
the `reference` from the table with the owner's session, so nobody else gets past. Always say what it answered, also if nobody has tried to pay. Read `lines` and `payments` in separate queries: if `payments` is missing, the notice with `03_payments.sql`. It has `<KeepFresh />`.

**Step 9, the stock.** Read `04_stock.sql`.
- In `components/product-form.tsx`, a “How many do you have?” field called `stock`; empty is “no limit” (`null`). `saveProduct` saves it, and the list shows it.
- In `/` and `/cart`, `units(supabase)` gives a `left` map: a product not in the map has no limit. With 5 or fewer, “2 left”. With 0, “Sold out” instead of the button.
  In `/cart`, if they ask for more than are left, say so and don't let them order.
- If the rows lack the `stock` column, `/products` shows the notice with `04_stock.sql`. If saving returns the error `PGRST204`, say that SQL is missing. `/` keeps working without it.
- The database holds the units when the order is created, not the page. An order that expires gives them back by itself.

**Step 10, Wompi.** No code is written: the person puts the keys in Vercel and presses “Connect” in “Payments”. If something fails, check that the three
keys are of the same kind (`test` or `prod`) and that they did a **Redeploy**. Never ask for the keys or accept them in the chat.

## Rules

1. **The price never comes from the phone.** The database looks it up in its table.
2. **Only the bank says an order is paid.** Not the link, not a button, not the owner.
3. **The store never asks for or keeps card details.** They are typed on Wompi's page.
4. Only the owner sees the customer's name, phone and address. Don't put them in the link or in `/order/[id]`.
5. The Wompi keys live only in Vercel. Don't use Supabase's _Secret key_: the _Publishable key_ is enough. If the person pastes a secret
   key in the chat, don't repeat it or use it: tell them to change it.
6. Don't install new packages. Don't change `middleware.ts`, `lib/supabase/`, `lib/wompi.ts`, `lib/payments.ts`, `app/api/`, `app/bank/`, `app/connection/`,
   `app/sign-in/` or `app/sign-up/` unless they ask.
7. All the text of the app in English, readable on a phone and with good contrast.
8. `rescue/` keeps finished versions of some steps. **Don't read or use it** unless the person asks for
   “the rescue version”. Then follow `rescue/README.md`.
9. **Before you finish run `npm run build`** (if `node_modules` is missing, first `npm ci`) and fix the errors.

## Undoing

If the person asks to undo, undo only the last change they asked for and keep the rest. Also keep what they already ran
in Supabase: it stays there, unused and out of the way. Tell them.

## How it is published

Work on a branch and push it yourself; don't ask the person to push it. Vercel creates a **preview** with its own
link. When the person likes it, they approve the change on GitHub (**Merge**) and Vercel publishes it on their main link.
