# Orbit V11 design and UX reference

The original `prototype-v11.html` is the binding visual and interaction source, not a sketch. `tokens.css` extracts the V11 semantic palette, spacing, font families and sizes; `favicon.png` is the original embedded PNG. No separate older design files were available in this session. The original contains historical overrides; use actual final computed style. Effective root is 16px (later V7 override), not the earlier 13px/18px. Preserve this exact V11 result per latest owner instruction; do not independently resize. Do not import the prototype as production app logic.

| Token | Light | Dark |
|---|---|---|
| Page | #edefea | #121816 |
| Raised | #ffffff | #1a2220 |
| Subtle | #f5f6f2 | #1f2826 |
| Sunken | #e4e7e1 | #0e1312 |
| Primary text | #1b2724 | #e4ebe8 |
| Muted text | #4a5753 | #b0bcb8 |
| Accent | #1d6b62 | #5fc2b3 |
| Border | #d9ddd5 | #2d3835 |
| Danger | #a63d29 | #e58069 |

Use Hanken Grotesk body and Bricolage Grotesque display, with original fallback chain; preserve actual component-specific sizes and line heights. Light/dark/system, semantic colors, neutral project hash identity, P1 #DC4437, P2 #F28C00, P3 #3478E5, P4 #9CA3AF; completed accent check and muted strike-through. Preserve original outline icons and Saturn favicon. Tokens are extracted, not a complete component stylesheet. Some historical hard-coded colors and sizes remain in original; compare effective rendered appearance instead of assuming tokens cover all rules.

## UX fidelity checklist
- Desktop sidebar with profile dropdown, compact nav, workspace/projects/more, quick add and Q shortcut; no redundant top bar. Mobile bottom nav, floating capture controls and profile/settings. Keep reachable V11 navigation; standalone calendar/AI preview visibility open per product spec.
- Home date and separate counts, focus lists, upcoming schedule and compact resource chips. Today desktop 30/40/30 intent with responsive collapse; time grid with overlapping event lanes and all-day region; calendar filter popover.
- Upcoming horizontal 14-day columns, scroll snap and date navigation. Project horizontal board with reorderable section headers, independent menu buttons, resource chips and completed toggle. Keep pointer drag overlay, placeholder, auto-scroll, smooth transform and no accidental click on drop. Task drag should work on touch in production with matching feedback; native HTML drag in prototype may not fully support touch. Priority-first rules override original pure manual sort; no extra group headings or arrow controls.
- Whole card clickable, completion checkbox independent, context actions, completed styling, hover/focus/selected states. Task modal with target and reminder groups, optional time, 24h typed input plus 15-min presets, searchable project/label pickers, date picker and floating popover positioning; preserve review-before-save and Escape behavior. No redesign into different editor pattern.
- Resource manual editor retains name/URL/icon and home placement; remove approved type/category. Keep shared placement chip interactions and archive visibility. New delete/settings/auth controls use existing semantic patterns with owner review.
- Responsive breakpoints and actual effective CSS should be inspected from prototype; do not mechanically copy all legacy overrides or assume one breakpoint applies universally. Preserve layouts, scroll behavior, density and typography; accessible keyboard/focus semantics and reduced-motion accommodations may be added without changing intended design.

## Regression process
Open original HTML in isolated browser, capture stable sample data/date at representative viewports and themes, compare production screenshots and interaction tests. Document approved changes separately. No baseline screenshots or browser comparison executed during this documentation handoff. Visual verification is a coding milestone requirement.
