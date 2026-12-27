# Website

The website of Kai+: sign in, choose the times to watch on a day KAI Wellness has not opened yet, and see the days it has. Angular, on the forms and date picker of
[Det Fælles Designsystem](https://designsystem.dk) (`dkfds`). It is unofficial, and says so where the user signs in.

```bash
npm install
npm start                  # http://localhost:4200 on a mock backend in memory: any email, PIN 1234
npm run start:service      # the same on the service at localhost:3000 (webservice/scripts/build.sh run)
npm run build              # dist/website/browser, which the service serves with its setting appFolder

npm run format:check && npm run lint && npm test
npm run e2e                # in a browser, desktop and phone, also accessibility (npx playwright install the first time)
```

- `src/app/api/generated/` is written by `webservice/scripts/generateApi.sh`. Never edit it by hand.
- `src/app/api/mock-api.ts` is the mock backend. A new endpoint is added there too.
- `src/styles.scss` sets the colours of the design system, and has the list of its parts that are used.
