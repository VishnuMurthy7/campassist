# Private College Entry Verification

The public home page now accepts text without displaying any college suggestions, result cards, or code details while a visitor types.

The entry control submits only when **Open app** is activated. The resolver accepts an exact college name or exact mixed-case 10-character code, selects that college, and continues to `/help`. Partial names, partial codes, incorrectly cased codes, and empty values produce the message **No colleges found.**

Automated tests cover exact name/code acceptance and partial-value rejection. Browser verification confirmed no displayed results while entering `No Such College`, then displayed **No colleges found.** only after Open app was submitted. TypeScript, all 16 automated tests, and the production build passed.
