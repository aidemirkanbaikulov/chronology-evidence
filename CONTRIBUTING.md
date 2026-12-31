# Contributing

Contributions are welcome under the [MIT license](LICENSE). Start with a reproducible example using fictional data. Never post real case records.

## Reproduce before proposing a change

1. Use the included fictional case. Never copy a client file into the repository.
2. Identify the browser, operating system and build. Describe the shortest reproducible sequence with record codes.
3. For a data-model change, include a migration and a round-trip test. For reports, verify the exported file in an independent reader. For interface changes, test keyboard focus and narrow screens.
4. Run npm test, npm run build, npm run e2e and node tests/forms.js. State which environments you did not test.

Keep application behavior offline. Do not add analytics, remote fonts, external document viewers, automatic uploads, or persistence of case content without a separate design review. A record or link must never turn into an automatic legal conclusion.

For sensitive issues, use a private reporting channel agreed with the maintainer. Do not post confidential examples publicly.
