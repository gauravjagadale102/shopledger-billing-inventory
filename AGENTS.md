# Repository Guidelines

## Project Structure

This is a small Node.js and Express application. `server.js` wires middleware, routes, and the printable invoice endpoint; `config.js` holds runtime, shop, tax, and inventory settings. Put business logic in `lib/` (for example, `orders.js`, `tax.js`, and `inventory.js`) and HTTP handlers in `routes/`. Browser files live in `public/` (`index.html`, `css/`, and `js/`); architecture documentation and the diagram belong in `docs/`. Persistent sample/runtime data is in `data/db.json`. There is no separate test directory currently.

## Build, Test, and Run

- `npm install` installs the dependencies declared in `package.json`.
- `npm start` starts the Express server at `http://localhost:3000` (or the port set by `PORT`).
- `npm test` is currently a placeholder that exits with an error; no test runner is configured. Do not treat it as a passing test suite.

## Coding Style

Follow the existing CommonJS JavaScript style: two-space indentation, single-quoted strings, semicolons, and `var` declarations in the older code. Use lowercase, descriptive filenames such as `lib/pricing.js`; name functions and variables in camelCase. Keep route handling in `routes/` and reusable business rules in `lib/`. No formatter or linter is configured, so keep changes consistent with nearby files.

## Testing Guidelines

No testing framework or coverage requirement is configured. For changes, run `npm start` and exercise the affected UI or API path locally; check server output and relevant behavior. If adding automated tests, use a consistent `*.test.js` naming pattern and document the chosen runner and command in `package.json`.

## Commits and Pull Requests

This checkout contains no Git metadata, so project-specific commit conventions could not be confirmed. Use a short imperative commit subject (for example, `Validate order quantities`). Pull requests should explain the user-visible change, summarize implementation, list manual or automated checks performed, and include screenshots for UI changes. Link a related issue when one exists.

## Configuration and Data

Set the listening port with `PORT`. Review `config.js` before changing shop details, tax slabs, or inventory defaults. `data/db.json` is application data: avoid committing local test records or overwriting existing data during manual checks.
