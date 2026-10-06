---
name: Intranet Raio Som
description: The internal intranet of Centro Clínico Raio Som, built so the answer comes first, mid-shift.
colors:
  # Light theme (default). Source of truth: packages/shared/src/tokens.ts.
  primary: '#041F5A'
  primary-dark: '#021340'
  primary-soft: '#E8EBF4'
  primary-ink: '#041F5A'
  on-primary: '#FFFFFF'
  accent: '#979CB9'
  accent-soft: '#EFF0F6'
  accent-ink: '#4A5178'
  on-accent: '#041F5A'
  bg: '#F3F5F8'
  surface: '#FFFFFF'
  raised: '#FFFFFF'
  text: '#111C2D'
  muted: '#5D6B7E'
  border: '#DFE5EC'
  border-strong: '#7A8899'
  success: '#1E8E4F'
  success-soft: '#E3F4EA'
  success-ink: '#187A43'
  warning: '#A86A12'
  warning-soft: '#FBF1DE'
  warning-ink: '#8F5A0F'
  danger: '#C0392B'
  danger-soft: '#FBE7E5'
  danger-ink: '#B03427'
  rail: '#0B2240'
  seal: '#FFFFFF'
  scrim: '#0B2240'
  # Dark theme: the same roles, swapped through [data-theme='dark'].
  dark-primary: '#3C62CE'
  dark-primary-dark: '#2A4BA8'
  dark-primary-soft: '#1A2444'
  dark-primary-ink: '#A9BDF2'
  dark-accent: '#A9AFCF'
  dark-accent-soft: '#1E2338'
  dark-accent-ink: '#B7BCD8'
  dark-on-accent: '#0C1120'
  dark-bg: '#0C1120'
  dark-surface: '#141A2C'
  dark-raised: '#1B2338'
  dark-text: '#E7EAF2'
  dark-muted: '#9AA3B8'
  dark-border: '#252D44'
  dark-border-strong: '#65718F'
  dark-success: '#4CC285'
  dark-success-soft: '#13301F'
  dark-warning: '#E0A546'
  dark-warning-soft: '#33260F'
  dark-danger: '#EF6B5E'
  dark-danger-soft: '#3A1916'
  dark-rail: '#070B16'
  dark-scrim: '#000000'
typography:
  headline:
    fontFamily: 'Manrope, Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: '32px'
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: '-0.02em'
  headline-mobile:
    fontFamily: 'Manrope, Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: '26px'
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: '-0.02em'
  title:
    fontFamily: 'Manrope, Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: '18px'
    fontWeight: 700
    lineHeight: 1.3
  title-card:
    fontFamily: 'Manrope, Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: '16px'
    fontWeight: 700
    lineHeight: 1.3
  author:
    fontFamily: 'Manrope, Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: '15px'
    fontWeight: 600
    lineHeight: 1.25
  body-post:
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: '14.5px'
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: '14px'
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: '13px'
    fontWeight: 500
    lineHeight: 1.3
  caption:
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: '12px'
    fontWeight: 400
    lineHeight: 1.4
rounded:
  segment: '4px'
  chip: '6px'
  control: '8px'
  card: '10px'
  pill: '999px'
spacing:
  xs: '4px'
  sm: '8px'
  md: '12px'
  lg: '16px'
  xl: '24px'
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
    rounded: '{rounded.control}'
    padding: '0 16px'
    height: '40px'
  button-primary-hover:
    backgroundColor: '{colors.primary-dark}'
    textColor: '{colors.on-primary}'
  button-outline:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    rounded: '{rounded.control}'
    padding: '0 16px'
    height: '40px'
  button-soft:
    backgroundColor: '{colors.primary-soft}'
    textColor: '{colors.primary-ink}'
    rounded: '{rounded.control}'
    padding: '0 16px'
    height: '40px'
  button-danger:
    backgroundColor: '{colors.danger-soft}'
    textColor: '{colors.danger-ink}'
    rounded: '{rounded.control}'
    padding: '0 16px'
    height: '40px'
  chip-active:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
    rounded: '{rounded.chip}'
    padding: '0 12px'
    height: '32px'
  chip-inactive:
    textColor: '{colors.muted}'
    rounded: '{rounded.chip}'
    padding: '0 12px'
    height: '32px'
  card:
    backgroundColor: '{colors.surface}'
    rounded: '{rounded.card}'
    padding: '16px'
  menu:
    backgroundColor: '{colors.raised}'
    textColor: '{colors.text}'
    rounded: '{rounded.card}'
    padding: '6px'
  dialog:
    backgroundColor: '{colors.raised}'
    textColor: '{colors.text}'
    rounded: '{rounded.card}'
    padding: '20px'
  input:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    rounded: '{rounded.control}'
    padding: '12px 14px'
  composer-prompt:
    textColor: '{colors.muted}'
    rounded: '{rounded.pill}'
    padding: '0 20px'
    height: '48px'
  badge:
    backgroundColor: '{colors.primary-soft}'
    textColor: '{colors.primary-ink}'
    rounded: '{rounded.chip}'
    padding: '2px 8px'
    typography: '{typography.caption}'
  badge-accent:
    backgroundColor: '{colors.accent-soft}'
    textColor: '{colors.accent-ink}'
    rounded: '{rounded.chip}'
    padding: '2px 8px'
    typography: '{typography.caption}'
  quick-access-tile:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    rounded: '{rounded.card}'
    padding: '12px 16px'
---

# Design System: Intranet Raio Som

## Overview

**Creative North Star: "O Balcão de Informações"**

The intranet behaves like the clinic's best-run front desk, laid out as an app: a fixed sidebar holds every destination (including the external systems) one click away, and the home opens on the search. Whatever a receptionist, technician or nurse needs mid-shift (an extension, a convênio rule, who is on call, a link to PACS) is already within reach. Nothing on the counter competes with the answer. The home puts the answers in one view: what you are looking for (the search), what is new (the Mural feed), who to call (Sobreaviso, Celulares) and what is coming up (Agenda).

The tone is **warm and approachable within a calm, institutional frame**. The two logo colors carry the identity. Azul Raio Som marks action and selection; Cinza-Azulado Raio Som is a quiet decorative fill (the fade of the badge cover, the orbit ring) and never a text color. Cards sit on a cool ground with soft navy-tinted shadows, so the page reads as layered paper rather than a grid of outlined boxes. Manrope gives titles and author names a friendly, rounded voice over compact Inter body text. Warmth also comes from plain, kind Portuguese copy, honest empty states and short, eased entrances. Density is moderate: 12–15px working text and 16–24px gutters.

Light and dark are equal citizens. Each has its own palette that passes WCAG AA, enforced by `packages/shared/src/tokens.test.ts`. Dark mode builds depth by tone in three levels (bg, surface, raised) plus deeper shadows and subtle borders. The choice follows the person (System, Light or Dark) and is rendered by the server with no flash.

**Key Characteristics:**

- Answer first: the most-used action or fact is the first thing on every screen.
- One deep navy voice for the primary action and active state; the blue-grey accent is decoration, never text.
- Cards rest on a soft navy-tinted shadow; only interactive cards lift, and only under a mouse.
- The logo's elliptical orbit is the one signature graphic.
- Manrope titles and names over compact Inter body text.
- Light and dark are designed to the same contrast bar.

## Colors

The two logo colors, a deep institutional navy and a soft blue-grey, over cool blue-tinted neutrals. Status colors are reserved for real states.

### Primary

- **Azul Raio Som** (`primary`): the logo's navy. It fills the one main action on a screen (Entrar, Publicar, Enviar), the active filter chip and segmented option, the active nav underline, the unread badges and the "Curtir" reaction dot. In dark mode it lifts to a brighter royal blue (`dark-primary`), so a filled state still stands out at 3:1 against the dark surface.
- **Azul Raio Som Profundo** (`primary-dark`): hover and pressed state of primary fills, and the middle stop of the badge cover gradient.
- **Névoa Azul** (`primary-soft`): tinted backgrounds for badges, avatars, empty-state and icon circles, the date block in Agenda, the soft button and list-row hover.
- **Tinta Azul** (`primary-ink`): navy used as text and icons (links, Acesso rápido icons, copyable numbers, the active reaction, focus rings). Identical to primary in light mode, a pale periwinkle in dark mode.

### Secondary

- **Cinza-Azulado Raio Som** (`accent`): the logo's blue-grey. At 2.7:1 on white it is decorative fill only: the last stop of the badge cover gradient, the 4px brand stripe on top of Sobreaviso, and the orbit ring around the author avatar on post hover. In dark mode it is a lighter lavender-grey (`dark-accent`).
- **Névoa Cinza-Azulada** (`accent-soft`): the fill for accent avatars, the Evento category badge and accent tags.
- **Tinta Cinza-Azulada** (`accent-ink`): every accent text, icon and dot (the composer's Foto icon, Evento labels, accent status dots). Filled accent pairs with `on-accent` (navy), never white.

### Neutral

- **Cinza Gelo** (`bg`): the page background, a cool off-white; also hover tint for ghost controls and the fill behind media.
- **Branco Balcão** (`surface`): cards, header and the composer.
- **Superfície Elevada** (`raised`): menus, popovers, carousel arrows and dialogs. White in light mode (the shadow separates it); one tonal step above surface in dark mode, so the levels read bg < surface < raised.
- **Grafite Azulado** (`text`): body and heading text.
- **Cinza Ardósia** (`muted`): secondary text, metadata, idle icons, inactive chips and action-bar labels.
- **Linha Fina** (`border`): hairline card borders and dividers. Decorative, never the only thing that identifies a control.
- **Borda de Controle** (`border-strong`): outlines of inputs, textareas, selects and the composer prompt pill, at 3:1 or better.
- **Faixa Marinho** (`rail`): the deepest navy, reserved for dark bands.
- **Véu** (`scrim`): the dimming layer behind dialogs (at 50%) and the carousel counter pill (at 70%). It darkens the page in both themes.
- **Fundo do Selo** (`seal`): the fixed white disc behind the PADI seal, the same in both themes.

### Status

Success, warning and danger each come as a trio: a solid color for dots and borders, a `-soft` fill and an `-ink` for text on the fill or on surface. Post categories map onto them: Contratação success, Agenda warning, Comunicado primary, Evento accent. Danger also marks destructive actions ("Excluir", "Sair") and the "Amei" reaction dot.

### Named Rules

**The One Voice Rule.** Azul Raio Som fills at most one primary action per view, plus the current state (active chip, active tab, active reaction). Everything else is outline, ghost or soft.

**The Ink Rule.** Never set text in a fill color. Text uses `text`, `muted`, `on-primary`, `on-accent` or an `-ink` token; fills (`primary`, `accent`, status) are for backgrounds, gradients, rings, dots and borders.

**The Decorative Accent Rule.** Pure Cinza-Azulado Raio Som (`accent`) appears only as decoration: a gradient stop, the brand stripe or the orbit ring. Anything that carries meaning in the accent hue uses `accent-ink`.

**The Same Bar Rule.** Every new color pair goes into `CONTRAST_PAIRS` (4.5:1) or `NON_TEXT_CONTRAST_PAIRS` (3:1) in `tokens.ts` and must pass in both themes before it ships.

## Typography

**Display Font:** Manrope (with Inter, ui-sans-serif, system-ui, sans-serif), self-hosted through `next/font` as `--font-manrope` and exposed as the `font-titulo` family. `h1`–`h3` use it by default.
**Body Font:** Inter (with ui-sans-serif, system-ui, sans-serif), self-hosted through `next/font` as `--font-corpo`.

**Character:** Manrope's rounded, open geometry gives titles and colleagues' names a warm, human voice; Inter keeps running text, extensions and dates crisp and compact on older shared monitors. Hierarchy comes from that split plus weight and size.

### Hierarchy

- **Headline** (Manrope 700, 32px desktop / 26px mobile, 1.15, -0.02em): page titles (PageHeader, the same in the site and the admin) and the home greeting. The "Mural" title runs at 24px / 22px.
- **Title** (Manrope 700, 18px, 1.3): section titles such as "Acesso rápido" and dialog titles.
- **Title Card** (Manrope 700, 16px): card and panel headers (Sobreaviso, Celulares internos, Agenda), the ramais location groups.
- **Author** (Manrope 600, 15px): the author of a post; person names in lists use Manrope at 13.5–14px.
- **Body Post** (Inter 400, 14.5px, 1.6): post text, clamped to three lines with an inline "…mais".
- **Body** (Inter 400, 14px, 1.45): running text, list rows and form values (13.5px in compact lists).
- **Label** (Inter 500, 13px): field labels, chips, menu items and buttons (13–15px depending on size; action-bar labels are 600).
- **Caption** (Inter 400, 12px): metadata, helper text, counts and the footer (12–12.5px). Category badges in posts are 11.5px semibold; 11px is used only for the mobile tab bar labels.

### Named Rules

**The Two Voices Rule.** Manrope for titles and people's names, Inter for everything else. No third family, no italics for emphasis, and no all-caps labels.

**The Tabular Numbers Rule.** Extensions, phone numbers and counts use tabular figures, so columns of numbers line up.

## Layout

**App shell.** From `lg` (1024px) a fixed 256px sidebar on `surface` holds everything you navigate to: the logo, the search field (Ctrl+K), the consultations (Início, Ramais e Contatos, Convênios, Corpo Clínico, Chat), the six Serviços (external systems, one click from any page), Gestão (Administração, whose sections open nested under it) and, at the foot, the account menu, the theme toggle and the PADI seal (hidden on screens shorter than 860px). The chat uses the same sidebar in its 76px compact form (icon over a short label). There is no top header on desktop. Below `lg` a 56px sticky top bar (logo, search, theme, avatar or "Entrar") and a fixed bottom tab bar take over.

**Content column.** Centered at 1160px max width beside the sidebar, with 40px side gutters from `lg` (24px from `sm`, 16px on mobile) and 40px top padding. Every page opens with the same PageHeader. Pages with a side column (Início, Ramais) use `minmax(0,1fr) 320px` from `xl`, the side column sticky; at `lg` the side cards become a row above the main content; on mobile they follow it (except Sobreaviso on the home, which stays above the feed).

**Início.** The Boas-vindas band (greeting, date and the intranet search), then the Mural (title with the filter chips, composer, feed) beside Sobreaviso, Celulares internos and Agenda. Below `lg` the Acesso rápido grid sits under the band.

Vertical rhythm: 16px between blocks on mobile, 24–32px from `lg`; 12px between posts.

### Named Rules

**The No Orphan Rule.** A grid of N items uses a column count that leaves no single item alone in the last row at any breakpoint.

## Elevation & Depth

A hybrid of soft shadow and tone. In light mode every card rests on a low, layered shadow tinted with the brand navy (rgb 4 31 90), never pure black, over a hairline border; floating layers get a deeper shadow of the same tint. In dark mode the shadows are deeper and black, and tone does most of the work: bg, surface and raised step up in lightness while the subtle border keeps edges visible. The sticky header separates with a border and a 95% surface with backdrop blur, not a shadow.

### Shadow Vocabulary

- **Repouso** (`shadow-card`): every resting card, tile, empty state, the PADI seal disc and the badge-card avatar.
- **Elevado no hover** (`shadow-card-hover`): only on interactive cards (feed posts, Acesso rápido grid tiles) while a mouse hovers, together with a 2px lift.
- **Flutuante** (`shadow-raised`): menus, popovers, the status toast, carousel arrows and dialogs, always on `raised`.

Exact values per theme live in `SHADOWS` in `tokens.ts` and in the sidecar.

### Named Rules

**The One Lift Rule.** A card has one resting shadow (`shadow-card`). Only a card you can act on lifts: 2px up with `shadow-card-hover`, only under `(hover: hover) and (pointer: fine)`, 200ms on the suave curve. Touch screens never see a lift.

**The Raised Layer Rule.** Anything that floats above the page (menu, popover, dialog) sits on `raised` with `shadow-raised`. Resting content never uses `raised` or `shadow-raised`.

## Shapes

Gently rounded and consistent: cards, menus, dialogs and mention tiles use 10px corners; controls and media frames (buttons, inputs, images, carousels) use 8px; chips, badges, menu items and the Agenda date block use 6px; segmented options inside a group use 4px. Avatars, icon circles, the composer prompt, category pills on posts, reaction dots and the PADI seal are full circles or pills; the comment field and its send button use a 20px soft pill. Borders are 1px. A 2px focus outline in `primary-ink` with a 2px offset is the only thick stroke.

The recurring geometry is the logo's **elliptical orbit**: hairline, tilted ellipses (1px, 16–30% opacity) drawn across the badge cover, and echoed as a 2px ring that wraps the author avatar when a post is hovered.

## Components

The feel is **firm and quiet**: one solid navy action, softly shadowed cards everywhere else. Controls are confident without asking for attention.

### Buttons

- **Shape:** gently rounded (8px); heights 32 / 40 / 44px for sm / md / lg; lg spans the full width on forms.
- **Primary:** Azul Raio Som fill with white label and 16px side padding. Hover darkens to Azul Raio Som Profundo.
- **Outline:** surface fill, hairline border, text color; hover tints to bg.
- **Soft / Danger:** tinted fill (primary-soft or danger-soft) with ink text; hover shifts brightness slightly (down in light, up in dark).
- **Ghost:** muted text with no fill until hover. The post action bar (Curtir, Amei, Comentar, Copiar link) is a row of ghost buttons with 18px icons; an active reaction turns `primary-ink` with a filled icon.
- **Focus:** the global 2px `primary-ink` outline. Disabled controls drop to 60% opacity and ignore the pointer.

### Chips

- **Style:** filters sit in a segmented row (surface, hairline border, 8px outer corners, 4px inner padding). Each chip is 32px tall with 6px corners and a 13px medium label.
- **State:** the active chip is filled Azul Raio Som with a white label; inactive chips are muted text that tints to bg on hover. They are links with the filter in the URL, so they work without JS.

### Cards / Containers

- **Corner Style:** 10px.
- **Background:** surface on bg.
- **Shadow Strategy:** `shadow-card` at rest; interactive cards lift (see The One Lift Rule).
- **Border:** 1px `border`.
- **Internal Padding:** 16px, rising to 20px on desktop; panel headers (Manrope 16px bold title, count on the right) have a bottom divider, and list footers ("Todos os ramais →") a top divider.

### Menus and Dialogs

- **Menus:** `raised`, 10px corners, hairline border, `shadow-raised`, 6px padding, 6px-corner items that tint to bg on hover and focus. They open from the trigger's corner with the modal entrance.
- **Dialogs:** the native `<dialog>` on `raised` with `shadow-raised` above a 50% scrim; a header with a Manrope 18px title and a round close button, a scrolling body and a right-aligned footer. Modals enter with a 220ms fade, 6px rise and 0.97 → 1 scale; the backdrop fades in. The drawer variant docks to the right edge at 440px.

### Inputs / Fields

- **Style:** surface fill, 1px `border-strong` outline, 8px corners and 12×14px padding; placeholders use `muted`.
- **Focus:** the border turns Azul Raio Som, with a 2px `primary-ink` outline.
- **Error:** the border turns danger, with a 12px `danger-ink` message below announced as an alert.

### Navigation

- **Sidebar (desktop):** 36px rows, 17px icons and 13.5px medium labels in `muted`. The active row gets a `primary-soft` fill, `primary-ink` text and a 3px Azul Raio Som bar on the sidebar's left edge. Group labels (Serviços, Gestão) are 12px `muted`, sentence case. External systems reveal the up-right arrow on hover; unread chat shows a navy count pill.
- **Mobile:** a fixed bottom tab bar (Início, Ramais, Convênios, then Chat and Perfil when signed in, or Médicos and Serviços for visitors) on 90% `surface` with backdrop blur. The active tab sits in a 48×28px `primary-soft` pill, semibold `primary-ink`.
- **Admin sections:** nested under Administração in the sidebar on desktop (a hairline guide on the left, 32px rows); a scrolling row of tabs on mobile.
- **Search:** one Ctrl+K palette, mounted once in the shell and opened from any trigger (sidebar field, mobile top bar). Exact page and system matches come first, so Enter on "pacs" opens PACS; "Buscar em toda a intranet" comes last.
- **Theme:** the one-click light/dark toggle (moon in light mode, sun in dark mode, both rendered and chosen by CSS, so there is no hydration flicker). The full Sistema · Claro · Escuro radiogroup lives in the account menu and on the profile page.

### Boas-vindas (home band, signature)

The home opens on a `rail` band (the deepest navy) with a soft `primary-dark` glow from the bottom right, the two hairline orbit ellipses and the white RS symbol as a 7% watermark. On it: the date (13px, 75% white), the greeting with the first name (Manrope 26/32px bold) and the intranet search, a 48–52px `surface` field with a `shadow-raised` and an inline primary "Buscar" button (an arrow on mobile). Text stays on the dark left side of the band.

### Crachá (profile cover, signature)

On Meu perfil: a 96px `rail` cover with the orbit ellipses, the photo overlapping it with a 4px `surface` ring, the name in Manrope 21px bold and the role badge. The login page's brand panel uses the same band at full height.

### Post Card (signature)

The Mural's official notice from a named colleague. Header: 48px avatar, author name (Manrope 15px semibold), sector line, relative time · audience icon · category pill (soft fill, ink text, category icon), and a "…" menu. Body text is clamped to three lines with an inline "…mais" that expands in place. Media: one image at its own ratio (clamped 4:5 to 2:1), two to four in a grid, more than four in a snap carousel with raised arrows, a "1 de N" scrim pill and dots. Mentions show as small bordered person tiles. A social summary (stacked reaction dots, counts) sits above the ghost action bar. On mouse hover the card lifts and the orbit ring (2px `accent`, offset 2px) appears around the author avatar.

### Composer Card

"Comece uma publicação…": a 48px avatar beside a 48px pill prompt with a `border-strong` outline, above four shortcuts (Foto, Comunicado, Contratação, Agenda), each with its category's `-ink` icon. On desktop it opens the form in a 640px dialog; on mobile it goes to the full-screen form.

### Acesso rápido

Nine shortcuts (six external systems, three internal pages), on the home below `lg` only (on desktop the same destinations live in the sidebar). A 3×3 grid of surface cards with `shadow-card`, a `primary-ink` icon above a name that wraps and is never truncated, sitting beside it from 640px; hover lifts the tile and tints its border navy. External systems carry a small up-right arrow and open in a new tab. A shortcut is shown disabled (50% opacity, not-allowed cursor) only when its URL is genuinely empty.

### Ramais (directory)

The lookup the front desk makes most. A sticky toolbar (search with a "/" shortcut hint, the unit segmented control, a row of location chips that jump to each group) over cards per location, rows in two columns from `md`: name, dotted leader, copyable number. Typing filters instantly, highlights the match in `warning-soft` and keeps `?q=` in the URL; Esc clears. The form still submits by GET without JavaScript.

### Tables (admin)

Surface card with `shadow-card`; a 12px semibold `muted` header row on a `bg` tint; rows tint on hover. Per row, the common action ("Editar", ghost with an icon) is visible and the rest sit in a "…" menu, the destructive one last in `danger-ink` behind a separator, never a column of red buttons. Empty results render inside the table (icon, title, one line). On mobile the table scrolls horizontally; on desktop it does not clip, so row menus open freely (they flip upward near the bottom of the viewport).

### Toast

Feedback for a finished action ("Link copiado.", "…validado") is one toast system for the whole app: a `raised` card with `shadow-raised`, a status icon in the matching `-ink`, the message and a close button; bottom-right on desktop, above the tab bar on mobile; announced politely; gone after about 4s.

### Motion

Short and eased: 150–300ms on the suave curve (`cubic-bezier(0.22, 1, 0.36, 1)`). Posts enter with an 8px fade-and-rise, staggered 50ms each up to the sixth; reactions and the copy check pop (scale 1.3 with a slight tilt); skeletons shimmer; modals and menus scale-and-fade in; counters slide when they change. The global `prefers-reduced-motion` rule zeroes every animation and transition.

## Do's and Don'ts

### Do:

- **Do** take every color and shadow from a token (`bg-surface`, `text-muted`, `shadow-card`...). The Tailwind default palette is removed on purpose.
- **Do** add every new text/background pairing to `tokens.ts` contrast pairs and keep both themes at AA (4.5:1 text, 3:1 non-text).
- **Do** put floating layers on `raised` with `shadow-raised`, and resting cards on `surface` with `shadow-card`.
- **Do** gate hover lifts behind `(hover: hover) and (pointer: fine)` (the `elevar` utility).
- **Do** use the official logo files as delivered: navy (`logo-raiosom.png`) on light and white (`logo-raiosom-branco.png`) on dark, swapped by theme.
- **Do** keep the PADI seal on its `seal` white disc in both themes.
- **Do** show an honest empty state (icon in a primary-soft circle, a title and one helpful line) when there is no real data.
- **Do** mark external links with the up-right arrow, `target="_blank"`, `rel="noopener noreferrer"` and a screen-reader "(abre em nova aba)".
- **Do** keep motion within 150–300ms on the suave curve and let the global reduced-motion rule switch it off.

### Don't:

- **Don't** hardcode hex values, use `bg-gray-*`/`bg-white`-style classes, or use Tailwind's default black shadows (`shadow-xl`) in components.
- **Don't** recolor, invert or filter the logo, the RS symbol or the PADI seal (transparency on the watermark is the only treatment).
- **Don't** set text, icons or status dots in pure `accent`; use `accent-ink`.
- **Don't** set white or any fill color as text on `accent` or on status fills. Use the matching `on-*` or `-ink` token.
- **Don't** lift a card that does nothing when clicked, or lift on touch.
- **Don't** use `text` as a scrim or overlay. In dark mode it lightens the page; use `scrim`.
- **Don't** add a third typeface or all-caps labels.
- **Don't** fill a screen with placeholder people, convênios or notices to make it look busy.
