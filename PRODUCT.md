# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Responsive web app. Below 1024px it switches to a mobile layout with a bottom tab bar; there is no native app.

## Users

**Primary: front-line staff of Centro Clínico Raio Som at both units (Gravataí and Cachoeirinha).** Reception, scheduling (Agendamento), technicians, nurses and similar roles. They open the intranet mid-shift for quick lookups, often with a patient waiting or on the phone:

- a phone extension (ramal) or an internal mobile number (celular interno);
- whether a convênio covers an exam and what its authorization rule is;
- which doctor attends, where and on which days (Corpo Clínico);
- who is on call right now (sobreaviso);
- opening an external system: Webmail, PACS, Chamados, Não Conformidade, Canal de Ética, Portal de Treinamentos;
- reading notices on the Mural.

They use shared front-desk computers and their phones.

**Secondary (by role, from the permission matrix in `packages/shared/src/permissions.ts`):**

- **Superior** (supervisors) publish to the Mural, optionally on behalf of their sector ("Equipe de TI").
- **Admin** manages users and keeps the directory and external links current through the admin panel.

## Product Purpose

The internal intranet of Centro Clínico Raio Som, for internal use only. It keeps the clinic's day-to-day operational facts in one place and puts the external systems a click away. It works when staff find the answer in seconds, without asking a colleague or calling another unit.

## Positioning

It is the only place that holds Raio Som's own operational truth: extensions per unit, convênio coverage and authorization rules, the doctor schedule, the current on-call person and the clinic's internal notices. Admins maintain all of it, and it is reachable only from inside the clinic network. A generic intranet or chat tool cannot hold these facts truthfully.

## Operating Context

- Two units, Gravataí and Cachoeirinha. Many records belong to one unit (`Unidade`), or to both when the field is null.
- Access is LAN-only and on-premise. An IP allowlist (`ALLOWED_CIDRS`) runs in Nginx and in the API, and internal DNS serves `intranet.raiosom.com`. Nothing is exposed publicly.
- **Shared computers.** The Atendimento PCs are shared, so logging out has to stay easy, and the UI reminds people to log out. On mobile, "Sair" is deliberately not one tap away.
- Most browsing needs no login inside the network. Login is required for chat, publishing, the profile and the admin panel.
- Global search covers posts, convênios, doctors and extensions. It deliberately does not search people: the people list exists only inside the chat. There is also a Ctrl+K command palette.

## Capabilities and Constraints

- **Areas:** Início (greeting, banners, Acesso rápido, Mural, side cards for sobreaviso, popular extensions, internal mobiles and events), Convênios, Corpo Clínico, Serviços, Ramais e Contatos, Busca, Chat (direct and group conversations with attachments), Perfil, Administração.
- **Roles:** Funcionário, Superior and Admin. Hiding a control in the front end is UX only; the API re-checks every permission.
- **External links** live in the `external_links` table under fixed keys (`webmail`, `pacs`, `chamados`, `nc`, `etica`, `treinamentos`). Admins edit their URLs and they are never hardcoded in components. They open in a new tab.
- **Retention (LGPD):** posts expire after at most `POST_MAX_TTL_MONTHS` (6 calendar months, one semester; banners keep their 90-day limit). Chat messages are deleted after `CHAT_RETENTION_DAYS` (180 days). Users are never hard-deleted: they are disabled, and anonymized when required. The audit log keeps entries for one year.
- **Limits:** posts have a capped number of images. Chat attachments are limited by size and count (`CHAT_ATTACHMENT_MAX_MB`, `CHAT_ATTACHMENT_MAX_FILES`).
- **Theme preference** is per user (`users.theme_pref`: system, light or dark).
- **Stack (existing):** pnpm monorepo. Next.js 16 App Router with Tailwind 4 and next-themes in `apps/web`. NestJS 12 with Prisma 7 and PostgreSQL 16 in `apps/api`. `packages/shared` holds Zod schemas, the permission matrix and the theme tokens.
- **State as of 2026-10-02:** the API only serves health checks; auth, directory, posts and chat arrive in later phases. With `INTRANET_DEMO=1` the front end runs on test fixtures and a simulated login, which is forbidden in production.
- **Terminology** (UI language is Brazilian Portuguese): Mural, Convênios, Corpo Clínico, Ramais, Celulares internos, Sobreaviso, Serviços, Acesso rápido, Chamados (not "Chamados TI"), Não Conformidade, Canal de Ética, Portal de Treinamentos, unidade, setor.

## Brand Commitments

- Names: "Raio Som" and "Centro Clínico Raio Som"; the tagline on the logo is "Diagnóstico por Imagem".
- Use the official logo as delivered, with no recoloring and no CSS filters. A navy version for light backgrounds and a white version for dark backgrounds are in `apps/web/public/brand/`, along with the RS symbol in both versions.
- The logo currently carries the "50 anos" mark.
- The PADI quality seal ("Qualidade PADI acreditada pelo CBR", `apps/web/public/brand/selo-padi.png`) is shown as delivered.
- All UI copy is in Brazilian Portuguese (pt-BR).

## Evidence on Hand

- Brand assets: `apps/web/public/brand/`, with originals in `assets-originais/`.
- No real operational data is in the repository. Fixtures (`packages/fixtures`) contain only three test accounts (one per role), the sectors and the external-link keys; they contain no real convênios, doctors, extensions, posts, banners or conversations. **Never fabricate people, convênios, doctors, extensions, notices or testimonials,** not even as placeholder content in shipped screens. Use empty states instead.

## Product Principles

1. **Answer first.** Optimize for the lookup that takes seconds mid-shift; anything that slows the common lookups costs real patient time.
2. **Safe on a shared machine.** Make logging out easy and never leave personal data or sessions behind on a front-desk PC.
3. **Only true data.** Show real records or an honest empty state, never invented content.
4. **Admins own the facts.** Admins edit operational data and links in the panel, so changing a URL or an extension never needs a deploy.
5. **Equal in both themes.** Light and dark are both first-class; neither is a degraded variant.

## Accessibility & Inclusion

- WCAG 2.1 AA in both light and dark themes. Every text/background token pair must reach 4.5:1, and `packages/shared/src/tokens.test.ts` enforces it.
- Everything must work by keyboard, including a skip-to-content link and the Ctrl+K palette.
- Respect `prefers-reduced-motion`.
- Expect use on phones and on older shared desktop PCs.
