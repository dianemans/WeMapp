---
name: design
description: Redesign or clean up a user interface so it reads as designed by a person, not generated. Use for "remove AI slop", "make this look proper", "redesign the UX", "polish the UI", or any request to improve how a screen, component or site looks and behaves. Orchestrates the impeccable skill (critique, audit, polish, harden, clarify) and ui-ux-pro-max (palettes, type pairings, UX rules), with screenshots before and after.
---

# Design: from generated to designed

Two skills do the work; this one fixes the order and the standard.

- `impeccable` (`~/.claude/skills/impeccable`): the design vocabulary and the anti-pattern checks.
  Commands: `/impeccable critique`, `audit`, `polish`, `clarify`, `harden`, `distill`, `typeset`,
  `colorize`, `layout`, `extract`, `document`, `live`.
- `ui-ux-pro-max` (`~/.claude/skills/ui-ux-pro-max`): searchable palettes, font pairings, 119 UX
  rules, contrast and touch-target checks. Use `--domain ux|color|typography` queries for facts.

## Procedure

1. **Look before touching.** Run the app and screenshot every screen the change touches at a
   laptop width (1440) and the narrowest supported width. No screenshot, no opinion.
2. **Critique first** (`/impeccable critique` on the screenshots and the CSS tokens). Write the
   findings as a short ranked list: what a person would notice first. Name the AI tells present:
   one font for everything, purple-to-blue gradients, cards nested in cards, grey text on
   coloured backgrounds, an icon tile above every heading, identical rounded corners everywhere,
   emoji as icons, placeholder-only labels, centered everything, drop shadows on flat surfaces.
3. **Keep the identity.** Palette, mark and voice stay unless the user asked for a new one.
   Redesign means hierarchy, spacing, type scale, states and copy, not a new brand.
4. **Fix in this order**, each as its own commit: tokens (type scale, spacing scale, radii,
   colour roles with contrast 4.5:1 for text, 3:1 for large text and controls); layout and
   hierarchy (one primary action per view, secondary actions quieter); components (buttons,
   inputs, cards, tables, chips, switches: one size system, real focus rings, hover that adds
   rather than removes); empty, loading, error and long-content states (`/impeccable harden`);
   copy (`/impeccable clarify`: labels say what happens, errors say what to do next).
5. **Verify** with the same screenshots after, side by side, and with `/impeccable audit` for
   accessibility, responsiveness and theming. Fonts must resolve to the intended family in the
   browser, not a fallback. No horizontal scroll at any supported width.
6. **Record** the decisions in the repo's `DESIGN.md` (`/impeccable document`) so later work
   follows the system instead of reinventing it.

## Rules

- Prefer editing tokens over sprinkling one-off values. A new hex or px in a component is a
  smell; add it to the scale or justify it in a comment.
- Native controls and CSS first; a library or animation only when it does something CSS cannot.
- Motion conveys state change and is under 200ms; respect `prefers-reduced-motion`.
- Every icon-only control has a label; every list has an empty state that says what to do.
- Do not widen scope: a design pass changes how things look and read, not what they do.
