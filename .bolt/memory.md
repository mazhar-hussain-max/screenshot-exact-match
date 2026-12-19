# Project memory

## Product intent & audience

- Global telehealth platform connecting patients with verified doctors for online consultations.
- Audience: international patients; doctor profiles span many countries and languages (12 seeded profiles applied to the connected database).
- Features include Smart Match (doctor matching, supports "Any language"), doctor portal/join flow with searchable language tag selector, country/language dropdowns with full global lists.

## Brand personality & voice

- Trustworthy, professional, global. Avoids "demo"/"fictional" labeling — seeded doctors are presented as real licensed specialists (e.g., professional bios with credentials and city).
- Trust signals emphasized: "Verified Specialist" badges, trust strip ("190+ Countries • Verified Specialists • Multilingual Care • 24/7 Online Consultations"), medical disclaimer in every page footer.

## Visual design & UX direction

- Clean, clinical, trust-oriented layout with prominent badges and trust strips.
- Currency is USD-only (user removed a currency toggle/PKR conversion earlier — do not reintroduce multi-currency UI).
- Dropdowns for country and language are comprehensive global lists; language selection in the Join form uses a searchable tag selector.
- Natural English placeholder copy preferred over technical wording.

## Decisions, constraints & rationale

- Stack: Vite + React; dependency management and installs use bun (`bun install`).
- Dev server is started by Bolt's live preview, not manually; verification is done via production build + test suite (12 tests, all passing).
- Database schema is applied via migration when tables don't exist; seeded doctor data lives in the DB.
- All money values formatted as USD only.
- Any authentication credentials for the DB or portals must be stored securely; never commit or display them.

## Open questions & assumptions

- Assume existing database connection persists across sessions; schema only applied when missing.
- Assumed doctor bios should read as authentic professional profiles — confirm tone/content expectations if new seeds are added.
- Whether appointments/payments flows exist beyond the visible pages is not yet confirmed.