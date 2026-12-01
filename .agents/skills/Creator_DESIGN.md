---
name: Creator Campaign Marketplace
version: 1.0
product_type: two-sided creator and UGC campaign marketplace
platforms:
  - desktop web
  - tablet web
  - mobile web
colors:
  brand: "#5B5CE2"
  brand-hover: "#4B4CCB"
  brand-subtle: "#F0F0FF"
  text-primary: "#171923"
  text-secondary: "#626777"
  text-muted: "#858B9A"
  surface: "#FFFFFF"
  surface-subtle: "#F7F8FA"
  surface-raised: "#FFFFFF"
  border: "#E6E8EE"
  border-strong: "#D5D9E2"
  success: "#16845B"
  success-subtle: "#EAF7F0"
  warning: "#A96412"
  warning-subtle: "#FFF5E6"
  danger: "#C33D4B"
  danger-subtle: "#FFF0F1"
typography:
  font-family: "Inter, Geist, system-ui, sans-serif"
  display:
    size: 32px
    weight: 650
    line-height: 1.15
  page-title:
    size: 28px
    weight: 650
    line-height: 1.2
  section-title:
    size: 20px
    weight: 600
    line-height: 1.3
  card-title:
    size: 16px
    weight: 600
    line-height: 1.35
  body:
    size: 14px
    weight: 400
    line-height: 1.5
  body-large:
    size: 16px
    weight: 400
    line-height: 1.5
  label:
    size: 12px
    weight: 500
    line-height: 1.35
  metric:
    size: 20px
    weight: 650
    line-height: 1.2
spacing:
  0: 0px
  1: 4px
  2: 8px
  3: 12px
  4: 16px
  5: 20px
  6: 24px
  8: 32px
  10: 40px
  12: 48px
  16: 64px
  page-gutter-mobile: 16px
  page-gutter-tablet: 24px
  page-gutter-desktop: 32px
  card-padding: 18px
  grid-gap: 20px
rounded:
  xs: 6px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  pill: 999px
layout:
  desktop-sidebar: 248px
  desktop-sidebar-collapsed: 72px
  topbar-height: 64px
  mobile-topbar-height: 56px
  content-max-width: 1440px
  campaign-card-min-width: 280px
  campaign-card-max-width: 380px
  breakpoints:
    sm: 640px
    md: 768px
    lg: 1024px
    xl: 1280px
    2xl: 1536px
motion:
  instant: 100ms
  fast: 150ms
  normal: 200ms
  panel: 260ms
  large-transition: 320ms
  easing-standard: "cubic-bezier(0.2, 0, 0, 1)"
  easing-enter: "cubic-bezier(0, 0, 0.2, 1)"
  easing-exit: "cubic-bezier(0.4, 0, 1, 1)"
components:
  button-primary:
    height: 44px
    padding: "0 16px"
    rounded: "{rounded.md}"
    backgroundColor: "{colors.brand}"
    textColor: "#FFFFFF"
  button-secondary:
    height: 40px
    padding: "0 14px"
    rounded: "{rounded.md}"
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-primary}"
  icon-button:
    size: 40px
    rounded: "{rounded.md}"
  campaign-card:
    padding: "{spacing.card-padding}"
    rounded: "{rounded.lg}"
    backgroundColor: "{colors.surface}"
  filter-chip:
    height: 34px
    padding: "0 12px"
    rounded: "{rounded.pill}"
---

# Creator Campaign Marketplace — UI Design Specification

## 1. Product and interface category

This product is a **two-sided creator / UGC campaign marketplace** with a **campaign-discovery catalog** and **SaaS-style workspaces**. It is not simply an e-commerce store. The primary objects are campaigns, creators, submissions, deliverables, and payouts rather than products and carts.

The interface has four distinct modes:

1. **Discover** — creators search, filter, compare, save, and join campaigns.
2. **Campaign detail** — creators evaluate the brief, eligibility, platforms, reward model, budget, rules, and call to action.
3. **Creator workspace** — creators track joined campaigns, submitted content, approvals, views, and earnings.
4. **Brand / agency workspace** — brands create campaigns, manage applicants, review submissions, and monitor spend and performance.

Keep creator and brand tasks distinct in navigation and page structure. Shared primitives and tokens should remain consistent, but the information density and primary actions differ by persona.

## 2. Design intent

The product should feel **credible, fast, creator-friendly, and commercially clear**. The user should understand the reward, eligibility, work required, and next action before committing.

Priorities, in order:

- Make campaign value and eligibility scannable.
- Keep the main action close to the information that justifies it.
- Make filtering and comparison easy without hiding the campaign feed.
- Reveal complex rules progressively instead of showing every field on the card.
- Make status, money, and progress unambiguous.
- Preserve consistency across all viewport sizes.

Avoid visual noise, excessive gradients, decorative motion, tiny metadata, and cards that contain too many competing actions.

## 3. Layout model

Use a fluid responsive grid inside a centered content container. Do not design for a single fixed desktop width.

### Page shell

- Desktop: persistent left sidebar, 248px wide; optional collapsed rail, 72px wide.
- Top bar: 64px high on desktop and 56px on mobile.
- Main content: maximum width 1440px; page gutter 32px on wide desktop, 24px on tablet, 16px on mobile.
- Keep the content column fluid. Do not force the main content to fill very wide monitors without a max-width.
- Use a consistent vertical rhythm: 24–32px between page sections, 16–20px between related controls, and 8–12px between a label and its value.

### Responsive breakpoints

Use these as project breakpoints, not as an assumption that every device belongs to one exact pixel width:

- `<640px`: compact mobile; one-column campaign cards; mobile navigation; filters move into a bottom sheet or full-height drawer.
- `640–767px`: large mobile / small tablet; one or two columns only when each card remains at least 280px wide.
- `768–1023px`: tablet; two-column card grid where space permits; navigation rail or drawer.
- `1024–1279px`: compact desktop; two-column campaign grid with persistent sidebar if the content area remains usable.
- `1280px+`: desktop; normally three campaign columns. A fourth column is allowed only when cards remain readable and at least 280px wide.
- `1536px+`: expand the content container up to its maximum; do not enlarge text and cards without limit.

For the campaign grid, prefer a minimum card width over hard-coded column counts:

```css
.campaign-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 20px;
}
```

If the result creates cards that are too wide, set a card max-width or constrain the grid rather than allowing sparse, stretched cards.

## 4. Navigation and information architecture

### Desktop

- Use a persistent sidebar for high-frequency sections: Discover, My campaigns, Submissions, Earnings, Messages (if core), and Profile.
- Put organization / brand administration in a separate workspace section for brand users.
- Keep account, help, and low-frequency settings in the lower sidebar area.
- Use icon + text labels in the expanded state. Icons alone are acceptable only in a collapsed rail with tooltips and accessible names.
- Active navigation must be indicated by more than color alone, such as a background tint plus a leading marker or weight change.

### Mobile

- Do not squeeze a 248px desktop sidebar into the viewport.
- For 3–5 primary creator destinations, use a bottom navigation bar with text labels and icons.
- For larger or less frequent navigation sets, use a drawer opened from the top bar.
- Use a bottom sheet or full-screen filter view for advanced filters.
- Keep the most important action reachable without requiring a long scroll where possible.

Choose navigation by viewport width and task frequency, not by visual preference alone.

## 5. Discover page structure

Recommended content order:

1. Page heading: “Discover campaigns” plus a concise explanatory line.
2. Search field with a clear placeholder and search icon.
3. High-use filter controls: platform, campaign type / reward model, category, and availability.
4. Sort control: relevance, newest, highest reward, ending soon, or budget remaining where applicable.
5. Active filter chips and a clear-all action.
6. Featured / curated campaigns only if they are genuinely differentiated from the main results.
7. Campaign card grid.
8. Pagination or accessible “Load more” behavior.

Keep search and the most commonly used filters visible on desktop. On mobile, show search first and a clearly labelled Filter button with the selected-filter count. Avoid a row of ten tiny filter controls.

Use query parameters for search, sort, and filters so that results can be shared, refreshed, and navigated with browser history.

## 6. Campaign card specification

The campaign card is a **comparison unit**. Its job is not to show the entire campaign brief; it should answer the creator's first questions quickly:

- Who is running this campaign?
- What kind of content is required?
- Which platforms are accepted?
- How is the creator paid?
- Is the campaign active and is there budget left?
- What is the next step?

### Recommended card anatomy

1. **Visual / campaign thumbnail** — optional, but useful for creative campaigns. Use a consistent 16:9 crop, fixed visual height, and `object-fit: cover`. Do not let one image make cards substantially taller than others.
2. **Brand row** — brand avatar or logo (32–36px), brand / agency name, verified mark when verified, and a compact campaign status or category label.
3. **Campaign title** — maximum two lines in the grid. Preserve the full title in the detail view and provide an accessible full name.
4. **Reward block** — visually prominent rate, such as `$1.50 / 1K views`, `₹X per approved post`, or monthly retainer. Always label the model; never rely on a number alone.
5. **Budget / availability** — remaining budget or funded / total budget. Use a progress bar only when progress is meaningful; pair it with numeric text.
6. **Metadata row** — accepted platforms, content type, and closing / time information if relevant. Use small labelled chips, not a wall of icons.
7. **Primary action** — “View campaign”, “Join campaign”, or “Apply”. Use one primary action per card. The label must reflect the real next step.

### Card sizing and visual treatment

- Card min width: 280px; preferred width: 300–360px.
- Card padding: 18px desktop; 16px mobile.
- Card radius: 16px; border: 1px solid neutral border token.
- Internal vertical spacing: 12–16px between major blocks; 6–8px inside metadata groups.
- Thumbnail ratio: 16:9; avatar: 32–36px.
- Keep title line-height around 1.3–1.4 and reward value visually stronger than secondary metadata.
- Use consistent card heights within a row where practical, but do not truncate essential reward or eligibility information to force uniformity.
- Avoid placing several equally prominent buttons inside one card.

### Interaction rules

- The whole card may open the campaign detail page, but nested actions must remain independently operable and must not trigger the card navigation accidentally.
- A visible primary CTA is still recommended; do not make users discover that the card is clickable by trial and error.
- Desktop hover: subtle border / surface change and at most a 1–2px elevation shift. No large scale-up.
- Keyboard focus: use a clearly visible focus ring with sufficient contrast.
- Press state: slight color / surface shift; do not rely on animation alone to confirm activation.
- Save / bookmark is secondary and should not visually compete with the primary CTA.

## 7. Campaign detail page

Use a detail page rather than expanding every card into a very tall inline object. The detail page is where users inspect conditions before joining.

### Desktop layout

- Main column: campaign identity, creative examples, description, requirements, deliverables, and FAQs.
- Supporting column: reward model, accepted platforms, budget / availability, eligibility, campaign status, and the primary Join / Apply action.
- The supporting summary may become sticky while scrolling, but it must not cover content or create an inaccessible scroll region.
- Provide a clear back-to-results action that preserves the user's search, sort, and filter state.

### Mobile layout

- Convert to one column.
- Keep the main CTA in the content flow and consider a sticky bottom action bar only when it does not cover content or keyboard controls.
- Put secondary conditions inside clearly labelled accordions, but keep the most important requirements visible before the CTA.
- Do not hide payout model, eligibility, or minimum performance conditions in a deep accordion.

### Detail-page content hierarchy

1. Brand and campaign identity.
2. Reward model and expected deliverable.
3. Accepted platforms and eligibility.
4. Campaign brief / examples.
5. Mandatory content rules and prohibited content.
6. Budget, caps, timeline, and approval process.
7. FAQs / support.
8. Final Join / Apply action.

## 8. Creator and brand workspace patterns

The workspace is a dashboard, not a marketplace catalog. Use denser tables and status groupings where they help people manage many records.

### Creator workspace

- Overview: current earnings, pending approval, active campaigns, and recent activity.
- My campaigns: list or compact cards grouped by Active, Pending, Completed, and Rejected.
- Submissions: table / list with video preview, campaign, status, views, earnings, and review note.
- Earnings: balance, payout history, and transaction details.

### Brand / agency workspace

- Overview: campaign spend, remaining budget, approved content, submissions awaiting review, and performance.
- Campaigns: list with status, budget, paid out, submissions, and primary management action.
- Submissions review: video-first review queue with clear approve / reject actions and written reasons.
- Creators / applicants: sortable list with relevant creator fit and application status.
- Analytics: charts for views, spend, cost, approvals, and performance over time.

Use tables for comparison-heavy and operational data. Use cards for discovery, summaries, and objects with a strong visual identity. Do not force everything into cards.

## 9. Filters, search, and sorting

- Put the search box before secondary filters because search is a high-intent starting point.
- Show the most useful 3–5 filters directly; move infrequent filters into an advanced filter sheet / popover.
- Selected filters must remain visible as removable chips.
- Include “Clear all” when any filter is active.
- Show result count and useful zero-result recovery suggestions.
- Preserve filter state when opening and returning from a campaign.
- Use sensible defaults; do not require users to configure filters before seeing any campaigns.
- On touch devices, filter controls should be large enough to operate comfortably and separated from adjacent controls.

## 10. Interaction psychology and usability principles

### Fitts's law — make important actions easy to hit

The primary action should be visually obvious, physically large enough, and close to the information that motivates it. Do not make the user travel to a tiny icon in a card corner to perform the main task.

### Hick–Hyman law — reduce unnecessary choice complexity

Do not expose every possible category, filter, and secondary action at once. Group choices into meaningful categories, use good defaults, and reveal advanced options on request.

### Proximity and grouping

Keep labels close to the values they describe. Group reward with reward model; group platform icons with a visible platform label; group budget progress with the corresponding amount. Use spacing and alignment to show relationships instead of adding extra borders everywhere.

### Progressive disclosure

The campaign card should summarize. The campaign detail page should explain. Advanced filters and secondary actions should appear when requested. Do not hide information that is essential to deciding whether to join.

### Recognition over recall

Use visible labels, familiar platform logos with accessible text, clear statuses, and consistent placement. Do not make users remember what an unexplained icon or color means.

### Reduce decision friction

Use one primary CTA per region, clear reward language, visible eligibility, and predictable navigation. Track where users abandon the process and test the interface with actual creators and campaign managers.

## 11. Typography and content density

- Use one primary UI type family throughout the product.
- Use page title 28–32px desktop and 24–28px mobile.
- Use card title 16px; body 14–16px; metadata 12–13px.
- Use tabular numerals for money, views, dates, and rates where possible.
- Do not communicate important financial values using muted low-contrast text.
- Use concise labels: “$1.50 / 1K views”, “Budget left”, “Application required”. Avoid unexplained abbreviations.
- Use sentence case for navigation and button labels.

## 12. Icons

- Use one consistent icon family; Lucide React is the default recommendation.
- Standard icon sizes: 16px for inline metadata, 18–20px for controls, 20–24px for navigation.
- Keep stroke weight consistent. Do not mix filled, outlined, emoji, and multiple icon families in the same control set.
- Prefer icon + label for unfamiliar or high-impact actions. Icon-only controls require an accessible name and tooltip where appropriate.
- Use platform brand marks only when the brand itself matters; do not use generic platform logos as decorative filler.
- Animate icons only when the animation communicates a state change (loading, success, expand / collapse). Avoid continuous wiggle, bounce, or spin for ordinary navigation icons.

## 13. Motion and transitions

Motion must explain state change, preserve spatial continuity, or provide feedback. It must not delay the task.

Suggested starting durations:

- Hover / pressed feedback: 100–150ms.
- Tooltip / small popover: 120–180ms.
- Filter dropdown / menu: 150–200ms.
- Side drawer / bottom sheet: 200–280ms.
- Campaign detail transition: 220–320ms when shared-element continuity is feasible.
- Exit transitions should usually be slightly faster than entrance transitions.

Use easing that decelerates into a resting state. Avoid animating layout properties across large parts of the page when opacity / transform can communicate the transition more efficiently.

Respect `prefers-reduced-motion`. Never make an animation the only way to understand a status or action result.

## 14. Accessibility and input targets

- Aim for 44×44 CSS-pixel interaction targets for primary touch controls where layout permits.
- Never fall below WCAG 2.2 AA's 24×24 CSS-pixel minimum target-size rule without meeting a documented exception and sufficient spacing.
- Provide visible keyboard focus states and full keyboard access for menus, dialogs, cards, filters, and forms.
- Use semantic buttons and links; do not implement clickable `div` elements without keyboard and accessibility behavior.
- Pair color with text, icons, or shape to communicate statuses.
- Maintain readable contrast for text, borders, focus indicators, and disabled states.
- Give media previews descriptive accessible names and provide captions / transcripts where the content requires them.

## 15. Component states

Every interactive component must define these states where relevant:

- Default
- Hover (pointer devices only)
- Focus-visible
- Pressed / active
- Selected
- Disabled
- Loading
- Success
- Error
- Empty

Cards must also define: unavailable / ended campaign, application required, joined, saved, and budget exhausted states. Do not use color alone to distinguish these states.

## 16. Component architecture and implementation principles

Build components from design tokens rather than one-off values. Suggested reusable components:

- `AppShell`, `DesktopSidebar`, `MobileBottomNav`, `Topbar`
- `PageHeader`, `SearchField`, `FilterBar`, `FilterChip`, `SortMenu`
- `CampaignGrid`, `CampaignCard`, `CampaignThumbnail`, `BrandIdentity`, `RewardRate`, `BudgetProgress`, `PlatformList`, `CampaignStatus`
- `CampaignSummaryPanel`, `CampaignBrief`, `RequirementsList`, `JoinCampaignButton`
- `SubmissionCard`, `SubmissionTable`, `StatusBadge`, `MetricCard`, `EmptyState`, `SkeletonCard`

Component rules:

- Use composition and variants, not a separate component for every page-specific visual difference.
- Keep data shape separate from visual presentation.
- Use CSS Grid for card collections and Flexbox for aligned component rows.
- Prefer `minmax()` and content-driven sizing over viewport-specific fixed widths.
- Use CSS variables / design tokens as the single source of truth for colors, spacing, radii, and motion.
- Keep responsive changes in the component or layout that owns them; avoid scattering conflicting breakpoint overrides.
- Avoid deeply nested clickable elements. Use explicit link and button semantics.
- Build skeletons with the same geometry as the final card so loading does not cause layout shifts.

## 17. Do and don't

### Do

- Make reward rate, payout model, platform, and remaining budget easy to scan.
- Make card heights and content hierarchy consistent.
- Use clear empty states and filter recovery paths.
- Make mobile controls thumb-friendly.
- Use tables for operational management and cards for discovery.
- Test at narrow widths, zoomed text, keyboard-only input, and touch input.

### Don't

- Do not make every piece of information a badge.
- Do not put every filter on the first row.
- Do not rely on hover for essential actions or details.
- Do not animate every icon or card continuously.
- Do not use arbitrary margin values when a spacing token exists.
- Do not make the card's main action visually smaller than secondary decorative controls.
- Do not show budget progress without the corresponding numeric values.
- Do not use a single layout for creator discovery and brand operations.

## 18. Validation checklist

Before shipping a page or component, verify:

- Can a first-time creator identify the reward model, platforms, and next action within a few seconds?
- Can a user search and apply filters on a phone without horizontal scrolling?
- Are primary actions reachable and comfortably tappable?
- Does the grid adapt without cards becoming too narrow or too wide?
- Does returning from a detail page preserve search and filter state?
- Are empty, loading, error, unavailable, and completed states designed?
- Can the interface be used with a keyboard and screen reader?
- Does reduced-motion preference disable non-essential movement?
- Are clicks, filter use, card opens, application starts, and application completions instrumented so usability can be measured?

## 19. Measurement plan

Measure outcomes rather than assuming a spacing choice improved conversion. At minimum, instrument:

- Search usage and search-to-card-open rate.
- Filter usage and filter-to-card-open rate.
- Card impression-to-detail-open rate.
- Detail-open-to-join / apply rate.
- Join / apply completion and abandonment.
- Time to first meaningful action.
- Mobile mis-taps, rage clicks, and repeated actions where analytics tooling supports them.

Use moderated usability tests and session-level analytics to identify whether poor conversion comes from discoverability, campaign attractiveness, unclear rules, or interaction friction. Do not interpret click count alone as proof of a better design.

---

## Implementation note

The token values in this file are a practical **starting system for this product**, not measurements copied from Content Rewards, Whop, Meta, or another website. Validate them against your brand identity, actual campaign data density, responsive prototypes, and usability testing before treating them as final.
