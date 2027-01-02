# Divine Care Pharmacy

Appointment booking and low-stock ordering for Divine Care Pharmacy, Pesalai.

## Run locally

From a terminal, run:

```sh
git clone https://github.com/HamnaFazil/divine-care-pharmacy.git
cd divine-care-pharmacy
git switch develop
npm install
npm run dev
```

Before starting the app, copy `.env.example` to `.env.local` and add the Supabase
values shared by the team through the password manager. Never commit `.env.local`.
The app is available at [http://localhost:3000](http://localhost:3000).

Other useful commands:

```sh
npm run lint
npm run typecheck
npm run build
npm run format
```

## Branch rules

Start feature branches from `develop` and use pull requests. The intended rules
are one approval and passing CI before merge, with direct pushes, force pushes,
and deletion blocked. See the [team branch rules](./docs/team-rules.md).

## Folder ownership

- `.github/`: Hamna (pull request template and CI)
- `docs/`: Sandeepa and Suwetha (owner guide, test plan, poster). Hamna adds deployment and security notes.
- `public/`: Hamna (logo and wordmark)
- `supabase/`: Thamilini (config, migrations, seed)
- `src/proxy.ts`: Hamna (route protection)
- `src/app/layout.tsx`, `src/app/globals.css`: Hamna
- `src/app/login/`: Hamna
- `src/app/(public)/`: Suwetha
- `src/app/staff/layout.tsx`, `src/app/staff/page.tsx`: Thamilini (shell and dashboard). The temporary staff page is replaced by Thamilini.
- `src/app/staff/appointments/`: Thamilini
- `src/app/staff/products/`, `src/app/staff/stock/`: Athiethan
- `src/app/staff/low-stock/`: Sandeepa
- `src/components/ui/`: Hamna
- `src/components/auth/`: Hamna
- `src/components/shell/`: Thamilini
- `src/components/public/`, `src/components/booking/`: Suwetha
- `src/components/products/`, `src/components/stock/`: Athiethan
- `src/components/low-stock/`: Sandeepa
- `src/components/appointments/`, `src/components/dashboard/`: Thamilini
- `src/lib/supabase/`, `src/lib/auth.ts`, `src/lib/validation.ts`: Hamna
- `src/lib/format.ts`, `src/lib/appointments.ts`, `src/lib/dashboard.ts`: Thamilini
- `src/lib/services.ts`, `src/lib/slots.ts`, `src/lib/booking.ts`: Suwetha
- `src/lib/products.ts`, `src/lib/stock.ts`: Athiethan
- `src/lib/order-list.ts`: Sandeepa
- `src/types/database.ts`: Thamilini
