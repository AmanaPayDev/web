# AmanaPay — Visual Identity

> Algerian FinTech for secure transactions and fraud/scam prevention.
> *Amana* (أمانة) = trust, something placed in safekeeping. Every visual choice should say: **your money is safe here.**

---

## 1. Brand principles

| Principle | What it means visually |
|---|---|
| **Trust first** | Deep green dominates; calm layouts; generous whitespace. |
| **Value, not flash** | Gold is an accent, never a background wash. |
| **Clear signals** | Status colours (verified, caution, fraud) are reserved for real security events only. |
| **Rooted in Algeria** | Maghrebi arch motif, zellige-inspired geometry, Arabic and French as equals. |
| **Calm, not alarmist** | Show protection working (verified, blocked) rather than fear. |

---

## 2. Logo

- **Mark:** two interlocking arches (Maghrebi doorways = protection) with a rising arrow (growth).
- **Primary version:** gold mark + off-white wordmark on Amana green.
- **Files:** `Amanapay-logo.svg` (on green), `Amanapay-logo-transparent.svg` (no background; light wordmark, for dark backgrounds only).
- **Clear space:** at least the height of the wordmark's "A" on every side.
- **Minimum size:** 24 px icon height on screen.
- **Don't:** recolour the mark, add shadows/gradients, stretch it, or place the light wordmark on light backgrounds.

---

## 3. Colour palette

### Brand

| Name | Hex | Use |
|---|---|---|
| Amana green | `#083521` | Hero sections, footer, header on dark pages, logo background |
| Green 700 | `#14432D` | Hover on dark surfaces, secondary dark panels |
| Action green | `#1B5E3F` | Primary buttons and links on light backgrounds |
| Green tint | `#E8F1EB` | Highlight panels, selected rows, info cards |
| Amana gold | `#E4B84F` | Accent: main CTA on dark backgrounds, icons, key figures |
| Gold text | `#8A6514` | Gold-coloured text on light backgrounds |
| Off-white (logo) | `#F2F5EC` | Text and wordmark on dark green |

### Neutrals

| Name | Hex | Use |
|---|---|---|
| Ivory page | `#F7F8F3` | Default page background |
| White | `#FFFFFF` | Cards, inputs |
| Line | `#DDE3DC` | Borders, dividers |
| Slate text | `#5A6B61` | Secondary text, captions |
| Ink text | `#0F1F17` | Body text and headings |

### Security status (reserved)

| Name | Hex | Use |
|---|---|---|
| Verified | `#15803D` | Verified recipient, completed secure payment (always with shield icon) |
| Caution | `#B45309` | Unusual activity, needs review |
| Fraud alert | `#C8102E` | Confirmed/likely scam, blocked transaction |
| Info | `#1D4ED8` | Neutral information, tips, links in help content |

Tint backgrounds for status cards: Verified `#E7F5EC`, Caution `#FDF1E3`, Fraud `#FDECEE`, Info `#E8EEFC`.

### Proportions

Roughly **60%** ivory/white · **25%** green · **10%** ink/slate text · **5%** gold. Status colours appear only when an event happens.

---

## 4. Contrast and accessibility (WCAG 2.1)

| Pair | Ratio | Verdict |
|---|---|---|
| Ink `#0F1F17` on Ivory `#F7F8F3` | 16.0 : 1 | AAA |
| Off-white `#F2F5EC` on Amana green `#083521` | 12.4 : 1 | AAA |
| Green 700 `#14432D` on Ivory | 10.5 : 1 | AAA |
| Action green `#1B5E3F` on White | 7.7 : 1 | AAA |
| Amana gold `#E4B84F` on Amana green | 7.3 : 1 | AAA |
| Fraud red `#C8102E` on White | 5.9 : 1 | AA |
| Info `#1D4ED8` on White | 6.7 : 1 | AA |
| Slate `#5A6B61` on Ivory | 5.3 : 1 | AA |
| Caution `#B45309` on White | 5.0 : 1 | AA |
| Verified `#15803D` on White | 5.0 : 1 | AA |
| Gold text `#8A6514` on Ivory | 5.0 : 1 | AA |
| **Amana gold `#E4B84F` on White** | **1.9 : 1** | **Fail — never use for text** |

Rules:
1. Never put gold text on white or ivory. Use Gold text `#8A6514` instead.
2. Never communicate status with colour alone; always pair with an icon and a word.
3. Keep caution orange visibly distinct from brand gold.
4. Keep the verified green paired with a shield icon so it is not confused with brand green.

---

## 5. Typography

| Role | Latin (FR/EN) | Arabic | Weights |
|---|---|---|---|
| Headings | IBM Plex Sans | IBM Plex Sans Arabic | 500, 600 |
| Body & UI | IBM Plex Sans | IBM Plex Sans Arabic | 400, 500 |
| Amounts, IDs, codes | IBM Plex Mono (tabular figures) | — | 400, 500 |
| Tamazight (Tifinagh), if used | Noto Sans Tifinagh | — | 400 |

All are free on Google Fonts and designed as one family, so Arabic and Latin sit well together.

**Type scale (desktop):** Display 48 · H1 36 · H2 28 · H3 22 · Body 16 · Small 14 · Caption 12 (px).
Line height: 1.25 headings, 1.6 body. Arabic body text one step larger (17–18 px) for legibility.

**Bilingual layout:**
- Full RTL support (`dir="rtl"`); mirror layouts, icons with direction (arrows), and progress steps.
- Do not mirror the logo, numbers, or currency amounts.
- Currency format: `12 500,00 DA` (FR) · `12٬500٫00 د.ج` or Western digits per product decision (AR) — pick one and apply everywhere.

---

## 6. Shape, layout and motifs

- **Arch motif:** the logo's arch is the signature shape. Use it for hero image frames, feature illustrations, and empty states (e.g. `border-radius: 999px 999px 12px 12px`).
- **Corner radius:** 8 px for buttons and inputs, 12 px for cards, arch shape for featured media.
- **Zellige-inspired geometry:** subtle 8-point star / interlace pattern at 4–6% opacity, only on dark green hero and footer.
- **Spacing:** 8 px grid (8, 16, 24, 32, 48, 64, 96).
- **Grid:** 12 columns, max content width 1200 px.
- **Elevation:** flat surfaces with 1 px borders; soft shadow only for floating elements (menus, modals).

---

## 7. Iconography and imagery

- **Icons:** outline style, 1.5–2 px stroke, rounded joins, matching the logo's line weight (e.g. Tabler or Lucide). Core set: shield-check, lock, fingerprint, alert-triangle, ban, eye, wallet, transfer.
- **Photography:** real Algerian people and settings (shops, markets, families, small businesses); natural light; warm, calm. Avoid hacker hoodies, padlock clichés, and red-alert imagery.
- **Illustrations:** flat, two-tone (green + gold) on ivory, using the arch frame.

---

## 8. UI components (key patterns)

| Component | Spec |
|---|---|
| Primary button (light bg) | Action green `#1B5E3F` fill, white text, 8 px radius |
| Primary button (dark bg) | Amana gold `#E4B84F` fill, Amana green text |
| Secondary button | 1 px border in green (light bg) or gold (dark bg), transparent fill |
| Link | Action green, underline on hover |
| Input | White fill, Line border, focus ring 2 px Action green |
| Verified badge | Verified tint bg, Verified text, shield-check icon |
| Fraud alert card | Fraud tint bg, `#F3B7C0` border, red title with alert icon, ink body text, clear next action |

Only **one** gold CTA per screen.

---

## 9. Voice and tone

- Calm, clear, reassuring. Speak to the user as *vous* in French.
- Lead with protection: "Bénéficiaire vérifié", "Arnaque bloquée", not "Danger !".
- Short sentences, plain words, no jargon. Errors say what happened and what to do next.
- Sample hero: **Payez en toute confiance** · **ادفع بأمان، بكل ثقة**

---

## 10. Design tokens (CSS)

```css
:root {
  /* Brand */
  --amana-green: #083521;
  --green-700: #14432D;
  --action-green: #1B5E3F;
  --green-tint: #E8F1EB;
  --amana-gold: #E4B84F;
  --gold-text: #8A6514;
  --off-white: #F2F5EC;

  /* Neutrals */
  --ivory: #F7F8F3;
  --white: #FFFFFF;
  --line: #DDE3DC;
  --slate: #5A6B61;
  --ink: #0F1F17;

  /* Status */
  --verified: #15803D;  --verified-bg: #E7F5EC;
  --caution:  #B45309;  --caution-bg:  #FDF1E3;
  --fraud:    #C8102E;  --fraud-bg:    #FDECEE;
  --info:     #1D4ED8;  --info-bg:     #E8EEFC;

  /* Type */
  --font-latin: "IBM Plex Sans", system-ui, sans-serif;
  --font-arabic: "IBM Plex Sans Arabic", "IBM Plex Sans", sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, monospace;

  /* Shape */
  --radius-sm: 8px;
  --radius-card: 12px;
  --radius-arch: 999px 999px 12px 12px;
}

html[lang="ar"] body { font-family: var(--font-arabic); }
body { font-family: var(--font-latin); background: var(--ivory); color: var(--ink); }
```
