# Family Split — UI/UX Improvements

Improve the existing Family Split app to make it prettier, simpler and easier to use on iPhones. This is a small private app for family travel expenses, so keep the implementation lightweight and avoid overengineering.

## Important: preserve existing functionality

- Do not change the database, schema, existing data, backend, authentication or permissions.
- Do not change any existing business logic, including expense splitting, families with children, adults-only expenses, participant selection, rounding, balances and settlements.
- Reuse the existing calculation functions and data integrations. Do not rewrite the app or replace its technology stack.
- Keep all existing features and support for Brazilian Portuguese (PT-BR), English (EN) and German (DE).
- If an improvement requires changing protected logic or the database, skip it and explain why.

## Navigation and layout

Replace the current long scrolling page with a simple, mobile-first layout and a persistent bottom navigation bar:

- **Home:** personal balance, pending payments involving the current user, recent expenses and a compact group overview.
- **Activity:** expense and payment history, with existing filters and expandable transaction details.
- **Add:** prominent central action opening a dedicated expense form.
- **Balances:** everyone's balances and pending settlements, with the current user's payments shown first.
- **Profile:** language, light/dark mode, password change and sign out.

Move the monthly spending chart into a secondary section on Home. Avoid showing everything at once.

## Visual design

Make the app feel like a modern iOS expense-sharing app, inspired by Splitwise and Tricount. Keep the existing teal accent if it fits the design.

- Use consistent typography, spacing, rounded corners and a cohesive icon set.
- Make the personal balance the main visual focus, with clear labels for money owed or to receive.
- Use compact transaction rows, category icons and simple avatars or initials.
- Reduce excessive cards, borders, empty space, repetitive labels and unnecessary progress bars.
- Keep both light and dark modes visually consistent.
- Use clear touch targets, readable contrast and subtle transitions.

## Expense and payment experience

- Make the amount field prominent and use an appropriate decimal keyboard.
- Simplify the expense form while keeping all existing fields and options.
- Make the participant selector easy to understand, especially the difference between everyone including children, adults only and any existing custom selection options.
- If straightforward, show a split preview using the existing calculation logic.
- Show full payer names and expense details without unnecessary truncation.
- Add a clear confirmation before recording a payment, and prevent repeated taps from submitting the same request while it is pending.
- Provide simple loading, success and error feedback.

## iPhone and PWA experience

Everyone using the app is on iOS. Focus on making it feel good in Safari and when added to the iPhone home screen.

- Review the existing PWA setup, app icon, manifest and standalone display settings.
- Respect iPhone safe areas, including the bottom home indicator.
- Ensure the bottom navigation and form buttons work correctly when the keyboard opens.
- Avoid horizontal scrolling, unnecessary page reloads and heavy animations.
- Improve loading speed where easy, using the existing architecture.
- Cache static assets safely if appropriate, but do not introduce offline financial transactions, stale balances presented as current, or unsafe caching of private data.

## Languages

Keep PT-BR, EN and DE fully supported, including all new navigation labels, buttons, messages and form text. Reuse the existing translation system and ensure longer German and Portuguese labels fit on mobile.

Format dates, numbers and currency appropriately for each language. The currency must remain BRL (R$), regardless of the selected language. Do not change stored values or translate user-entered descriptions.

## Implementation and quick verification

Inspect the existing app before making changes. Work within its current architecture and keep the changes focused on the frontend. Do not assume or change its hosting, deployment or version-control setup.

After implementing the improvements, do a quick check that navigation, expense creation, participant selection, balances, payment recording, language switching and dark mode still work. Compare a few existing split calculations, including families with children and adults-only expenses, to confirm the results remain identical. Do not create test expenses or payments in the live database.

No elaborate testing infrastructure, major architectural refactoring or extensive performance audits are needed. Summarize the changes and mention any limitations.

**The goal is a prettier, faster and more intuitive app for the family to use during this trip — not a new product. Change the presentation, not the financial logic or existing data.**
