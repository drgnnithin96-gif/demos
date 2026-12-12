# Community health programme monitoring tools (demo)

A working demo of the monitoring tools I built for community health programmes run by a nonprofit in India. Everything here runs on **dummy data**: names, schools, vendors, places, numbers and photos are made up. This copy is not an official tool of any organisation.

**Live demo:** open `index.html` through GitHub Pages (see "Run it" below). No sign-in is needed.

## What is in it

| Tool | Path | What it does |
| --- | --- | --- |
| Programme MIS | `/` | One view of reach across programmes, by year, state and partner. Per-programme dashboards, report export (PDF/Word), chart export, and a Data hub that turns Excel uploads into charts. |
| SchoolTrack dashboard | `/schooltrack/dashboard/` | Review of school health sessions: activity register by class, 15-day gap rule between activities, location and duplicate-photo checks, sessions that could not be held, flagging to partner organisations. |
| SchoolTrack field app | `/schooltrack/field/` | What a coordinator uses in the school: sign in, pick the class, check in and out, record attendance and photos. Sample coordinators use PIN **1234**. |
| Vendor training dashboard | `/sfvt/dashboard/` | Street food vendor training: registration to training to three follow-up visits, blood pressure and blood sugar screening with referral, a 27-item stall checklist with Green/Yellow/Red ratings. |
| Vendor training field app | `/sfvt/field/` | QR registration and attendance, screening, and monitoring visits. Sample coordinators use PIN **1234**. |
| Funder page | `/funders/sample/` | What a funding team sees for one project: targets against achievements, updates and charts. |

## Why it was built

Field reporting used to be photos sent to a WhatsApp group, which could not show whether a coordinator was at the school or whether the numbers were right. These tools replace that with structured entries, automatic checks and a review step, and they feed one dashboard for managers, partners and funders.

## How it works

- Plain HTML, CSS and JavaScript. No build step.
- Data is kept in the browser (localStorage). The real version can use a Supabase (PostgreSQL) database so every device sees the same figures.
- Photos in the demo are drawings generated in the browser. The tools fingerprint every photo to catch the same picture being submitted twice.
- To start again with fresh sample data, open a tool, choose "Erase all data", then "Load sample data".

## Run it

1. Upload these files to a GitHub repository.
2. Settings, Pages, "Deploy from a branch", choose `main` and `/ (root)`, Save.
3. Open the address GitHub shows, usually `https://<your-username>.github.io/<repo-name>/`.

Built by Dr Nithin G N, [LinkedIn](https://www.linkedin.com/in/dr-nithin-g-n-868808218/).
