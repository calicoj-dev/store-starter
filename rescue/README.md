# Rescue versions

For anyone who falls behind in class. They are not part of the app. The person writes:
"I fell behind. Use the rescue version up to step 9."

| Folder | The app ends up with |
| --- | --- |
| `step-06` | The cart and the order |
| `step-07` | The payment, with the practice bank |
| `step-08` | The owner's orders |
| `step-09` | The stock |

## Instructions for Claude

1. Each folder has **only the files that change** from the one before. Apply the missing ones in order, up to the one the
   person asked for.
2. **Keep what they already did:** `lib/config.ts`, the two colors in `app/globals.css` and any section of their own. Merge
   the changes; don't blindly copy over `components/header.tsx`, `app/page.tsx` or `app/products/`.
3. The SQL is already in `supabase/sql/`: step 6 → `02`, step 7 → `03`, step 9 → `04`. Don't change it.
   If one says "already exists", it was already run.
4. When you answer, give the missing SQL in order, **one block per file**, and ask them to run the blocks one by one.
5. Step 8 has no SQL.
6. Run `npm run build` before you finish.
