# Store

Your online store: customers buy from their phones and pay with Wompi, and you see every order. Made by you with help from Claude.

Practice app of the Certidemy class. Don't write real details.

## How to start

To keep this page, open each link in another tab: **Ctrl + click** (on a Mac, **Cmd + click**).

1. **Create your copy:** [click here to create your repository](https://github.com/new?template_owner=calicoj-dev&template_name=store-starter) and call it `store-` plus your business name.
2. **Publish it:** in [Vercel](https://vercel.com/new), import your copy and press **Deploy**.
3. **Open your link.** The app tells you which step is next.
4. **Later:** connect the [Supabase](https://supabase.com/dashboard) database. The app shows you where.

## Where things are

| I want to change | It is in |
| --- | --- |
| The name, city, tagline and delivery | `lib/config.ts` |
| The colors | `app/globals.css` |
| What the customer sees | `app/page.tsx` |
| What the owner runs | `app/products/` |
| The database tables | `supabase/sql/` |

You don't have to edit these files: ask Claude for the change. The rules it follows are in [`AGENTS.md`](AGENTS.md).

**Made for Colombia.** It charges in Colombian pesos with Wompi, a Colombian company. Until you connect it, it uses a practice bank that moves no money.

How is your app doing? Open `/api/status` at the end of your link.
