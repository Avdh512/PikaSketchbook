# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary user is the artist-owner: one person archiving their own drawings, usually at a desk after a drawing session. They need to add a piece quickly, give it a title and story, and find it again later by date, tag, or album.

A second audience is public visitors: people who arrive from a shared link or search result and want to browse the drawings, read the stories, and understand the practice without an account.

## Product Purpose

PikaSketchbook is a private-first art archive that can also be read publicly. It stores drawings, dates, places, stories, tags, albums, and favorites in one searchable place. AI naming through a local Ollama model is available for batch imports, but the archive remains fully usable without it.

Success means the owner can capture a piece in under a minute, and a visitor can move from a search result to a meaningful drawing and story in a few seconds.

## Positioning

Most sketchbook apps are either private storage or public portfolios. PikaSketchbook is one artifact with two modes: a working archive the owner controls, and a calm public reading surface generated from the same metadata. The drawings and their stories stay local; publishing is a visibility choice, not a separate upload.

## Operating Context

- The owner runs the app on a personal machine or a small self-hosted deployment.
- Images live on disk; metadata lives in SQLite.
- Bulk import is used after a drawing session, often with several images at once.
- Tags and albums are added during import or later editing.
- The calendar is used to revisit practice over time.
- Public visitors browse, search, and open the lightbox; they do not upload, edit, favorite, or delete.

## Capabilities and Constraints

- Single upload with title, date, time, location, album, tags, and story.
- Sequential bulk upload with optional local AI naming and visible per-file fallback states.
- Gallery, journal, calendar, search, favorites, tag filters, album filters, and lightbox.
- Editing metadata and physically rotating images.
- JSON export and guarded full-archive deletion.
- Password-protected owner actions. Public read access must never expose write endpoints.
- Images and the database are runtime data and must stay out of version control.
- Public pages need real titles, descriptions, canonical URLs, structured data, and crawlable links.
- AI is an enhancement, not a dependency.
- The existing PikaSketchbook name, warm ink-and-paper character, and current artwork are part of the product.

## Brand Commitments

- Name: PikaSketchbook.
- Voice: quiet, personal, observational; not corporate or hype-driven.
- The visual world is a working sketchbook: warm paper, ink, editorial typography, and restrained color.
- Existing drawings and their stories are real content and must not be replaced with invented sample work.

## Evidence on Hand

- 13 real drawings in the local archive, dated August 2025.
- Existing titles, stories, tags, one album, and one favorited piece.
- No testimonials, customer logos, press mentions, or benchmark claims exist; future work must not invent them.

## Product Principles

1. Art first: the drawing is the primary object; chrome recedes.
2. Private control, public reading: the owner manages, everyone else browses.
3. Capture should feel like turning a page, not filling a database.
4. Metadata earns its place by helping someone find or understand a piece.
5. Local-first by default; optional services enhance the work but never gate it.

## Accessibility & Inclusion

- Target WCAG 2.2 AA for text contrast, focus visibility, keyboard operation, and touch target size.
- Respect reduced motion.
- Public browsing must work without hover and at 375 px width.
