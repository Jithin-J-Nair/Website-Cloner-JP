# PROMPTFORGE

### One lazy sentence in. One production-ready website build spec out.

Turn a simple website idea into a detailed, structured specification for designers and developers—or AI coding tools.

## Overview

**PromptForge** is a full-stack Next.js application that transforms short website ideas into detailed, developer-oriented build specifications (“mega prompts”). The generated specification can guide an AI website builder, an AI coding assistant, or a human development team.

The project uses a **deterministic, heuristic-based enhancement engine** rather than external AI model calls. It classifies a brief against industry profiles and assembles a structured specification covering branding, design tokens, page layouts, components, interactions, SEO, accessibility, and backend considerations.

## Features

- **Prompt enhancement:** Converts a short brief into a structured website build specification.
- **Industry detection:** Uses keyword-based scoring to select from the project's industry profiles.
- **Brand and design direction:** Produces brand details, color palettes, typography, and design tokens.
- **Page and component planning:** Outlines pages, reusable components, and expected interactions.
- **SEO and accessibility guidance:** Includes these considerations in the generated specification.
- **Copy and download:** Lets users reuse the generated specification.
- **Saved specification library:** Persists generated records in PostgreSQL.
- **Permanent spec pages:** Provides a route for viewing an individual saved specification.
- **Example prompts:** Includes curated example briefs to help users get started.
- **Health endpoint:** Exposes a database-backed health check.

## Tech Stack

| Technology | Purpose |
|---|---|
| Next.js App Router | Application framework and server-side routes |
| React | User interface |
| TypeScript | Type-safe application code |
| Tailwind CSS | Styling and design tokens |
| Framer Motion | UI animation |
| Lucide React | Icons |
| PostgreSQL | Persistent storage |
| Drizzle ORM | Database access and schema management |

## Architecture

1. The user enters a short website brief.
2. The application validates the input.
3. The engine detects a likely industry and generates a specification.
4. The specification is stored in PostgreSQL.
5. The application returns the result and makes the saved record available through its spec route.

## API Reference

- `POST /api/enhance` — Generate a specification from a short brief
- `GET /api/prompts` — List saved specifications
- `GET /api/prompts/:id` — Retrieve a saved specification
- `DELETE /api/prompts/:id` — Delete a saved specification
- `GET /api/templates` — Return example briefs
- `GET /api/health` — Check database connectivity

## Security

Before making the application publicly accessible:

- Keep secrets out of Git
- Add authentication to endpoints that modify or delete data
- Add rate limiting and input-abuse protections
- Use a restricted database account in production
