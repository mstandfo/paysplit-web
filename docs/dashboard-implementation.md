# Dashboard implementation notes

## Reference and scope

The dashboard implementation uses the supplied `Dashboard.png` as its visual reference. It covers the shared header, welcome area, account summary cards, cash-flow and partition panels, recent activity, wallets, account profile popover, sign-out confirmation, and onboarding drawer.

The original Figma file was not accessible through the connected Figma account. The dashboard screenshot is therefore the available design reference; other screens still need their own references before they can be matched.

## Framework and libraries

- **React 19 with TypeScript**: retained the project's existing framework and typed API models. The dashboard remains composed of React components, and its data and interactions use the existing `Dashboard`, `Tx`, `Wallet`, and notification types.
- **React Router 7**: retained for navigation from dashboard actions to existing destinations such as transactions, wallets, split rules, notifications, and settings.
- **TanStack Query 5**: retained for dashboard, wallet, transaction, and notification requests. This shares cached data with the rest of the application and avoids duplicating its API state handling.
- **Existing API client**: used for account data and the existing CSV export endpoint. No backend behavior or endpoints were invented.
- **Existing modal component and native HTML controls**: reused the project's modal for account details, salary editing, and sign-out confirmation. Native buttons, links, inputs, tables, and selects keep visible controls accessible and functional.

## Styling and visual tools

- **Existing global CSS**: extended `src/index.css` to match the supplied reference and preserve the current responsive styling approach. No styling dependency was added.
- **Inline SVG and CSS**: used for the reference's compact icons, chart bars, and salary partition ring. These shapes are simple enough to implement directly without adding an icon or chart package.
- **No new package dependencies**: kept the implementation within the libraries already installed in the project.
- **Image inspection**: inspected the supplied dashboard reference, including a crop of its main frame, to read the component hierarchy and proportions.

## Verification

- `npm run build` passes.
- Focused ESLint checks pass for the changed React files.
- Full `npm run lint` still reports existing irregular-whitespace errors in `src/pages/AdminPrototype.tsx` and warnings in other unchanged pages.
- Browser screenshot comparison could not be completed. Chrome failed to launch in the sandbox with a system permission error, so the visual match has not been verified against a rendered browser screenshot.
