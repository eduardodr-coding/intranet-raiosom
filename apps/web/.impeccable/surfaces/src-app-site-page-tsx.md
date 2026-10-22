---
version: 1
slug: 'src-app-site-page-tsx'
primary_target: 'src/app/(site)/page.tsx'
related_targets: ['src/features/feed/post-card.tsx', 'src/features/feed/composer-card.tsx']
---

## Scope

Home (Início) and the Mural feed. Visitor mode: Operate. Front-line staff skim the clinic's notices, react, and jump to systems mid-shift; supervisors/admins publish. Structure pinned by the brief: LinkedIn-style three-column feed (identity card + compact quick access / composer + filters + feed / on-call, extensions, mobiles, agenda + PADI seal). lg: left column folds into a top strip; mobile: single column, quick access 3×3 (user-confirmed, no orphan), composer, feed, bottom tab bar.

## Direction contract

THESIS: The feed is the clinic's front desk bulletin, not a social network: every post reads as an official notice from a named colleague, with the institution's identity carried by the badge card and the orbit. Refuses the flat list of identical bordered boxes and the generic social-feed look (no brand-blue clones, no gradient chrome).

OWN-WORLD: Azul Raio Som (#041F5A) carries action and selection; cinza-azulado (#979CB9) is the accent and the cover band's fade. Cool ground (bg < surface < raised in dark), soft layered navy-tinted shadows, 10px cards, Manrope for titles and author names over Inter body. One signature move: the logo's elliptical orbit drawn as a hairline arc across the badge cover and echoed as the ring that frames the author avatar on hover.

STORY: The visitor sees who they are (badge), what's new (feed), who to call (right column) and where to go (quick access) within one viewport; they read, react with Curtir/Amei, comment, copy a link, and open a system.

FIRST VIEWPORT: xl: left 240px badge card (cover band 72px with orbit + RS watermark, 64px avatar overlapping, name, cargo · setor, Ver perfil) above the quick-access list; centre fluid composer card (48px avatar + pill + 4 coloured shortcuts) then filter chips then the first posts; right 320px Sobreaviso and Ramais mais usados. The primary action (Comece uma publicação…) sits at the top of the centre column.

FORM: LinkedIn feed anatomy, brief-pinned (no concept roll); seed key: none (pinned by brief).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- Edit/Delete post and comments persist only from Fase 4 (API); the menu validates and explains.
- Real post images come from the API; the dev preview uses labelled example rasters.
