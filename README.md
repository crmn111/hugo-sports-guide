# Hugo's Sports Guide

A public, static website to help Hugo train regularly, with gyms, clubs and activities near Konstancin-Jeziorna. It is updated every Monday alongside the weekly email.

Live site: https://crmn111.github.io/hugo-sports-guide/

Repository: https://github.com/crmn111/hugo-sports-guide

This folder, `/workspace/hugo-sports-guide/`, is the editable source. It is also what GitHub Pages serves (there is no separate `dist` or `build` folder). Edit the HTML here, then push to `main`.

The site is public. Keep personal data off it: first name only, no home address, no health information, no email addresses, and no form-admin or spreadsheet links. Business contact details for gyms, clubs, dietitians and trainers are fine.

## Site structure

- `index.html` — homepage (goal to train regularly, starter weekly gym plan, why it's worth it, top gyms, what's new teaser)
- `gyms.html` — gyms in Konstancin-Jeziorna, plus Camp4 and VOLT
- `sports.html` — martial arts, climbing, swimming, team sports, racket sports, running, cycling and water
- `coaching.html` — coaching and nutrition (dietitians and personal trainers)
- `whats-new.html` — weekly changelog
- `questionnaire.html` — explains the form and links to https://forms.gle/uddyDLhDRM2EnqLT9
- `css/styles.css`, `js/nav.js`, `favicon.svg`, `404.html`

The visual design matches [Julian's University Guide](https://crmn111.github.io/julian-university-guide/): indigo-to-teal header banner, coloured cards, tables, buttons, and the footer line `Powered by Grok Bot.` (with the full stop).

## Weekly update procedure

Do this in the same Monday run as the email, after the week's research snapshot is written.

1. Work in `/workspace/hugo-sports-guide/` (this folder is also the git working copy once the repo is cloned here).

2. Add a new weekly entry at the **top** of the timeline in `whats-new.html`. Use the heading `Week of [date]`, and copy a short teaser of the same entry into the “What's new this week” card on `index.html`.

3. Update gyms, sports, coaching and the starter plan as needed. Refresh “last update” dates in the relevant heroes. Keep euro amounts at the stated ECB reference rate, or update the rate and the conversions together if a new rate is used.

4. Standing content rules (do not relax these):
   - First name only on the public site. No home address, surnames, personal email, or health information about Hugo.
   - Keep “not published” where a price is not listed on an official public page.
   - Contact no clubs on Hugo's behalf and invent no facts.
   - Leave the footer exactly as `Powered by Grok Bot.` (with the full stop). No GConf branding.

5. Check locally, then publish:

```bash
cd /workspace/hugo-sports-guide
python3 -m http.server 8080 --bind 127.0.0.1
# then visit http://127.0.0.1:8080/

git add -A
git status
git commit -m "Weekly update: [week date], [short summary of changes]"
git push origin main
```

6. After a minute or two, curl the live URL and the pages you changed:

```bash
curl -sI https://crmn111.github.io/hugo-sports-guide/
```

GitHub Pages serves the `main` branch from the repository root. No build step is required.

7. Put the live site URL in the weekly email as a clear button or link (in addition to the questionnaire link). Do not replace the questionnaire button.

## Design

Colours match the weekly email and Julian's site: indigo `#4f46e5`, teal `#0d9488`, amber `#d97706`, gray `#6b7280`, indigo-to-teal gradient header, cards with a 4px coloured left edge, table headers `#eef2ff`.
