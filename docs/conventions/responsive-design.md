# Responsive Design

Applies to the web UI in `clinix-core-web`. The concrete mechanics (breakpoints, utility classes, framework-specific techniques) will live in the stack-specific docs once the frontend stack is confirmed.

## Principle

- Never design or implement a screen/component assuming one fixed viewport or device size. The realistic range of screen sizes for the target platform is in scope **by default** — unlike i18n, this isn't a per-project question to ask, it's a standing requirement for any UI work.
- "It looks right at the one size I happened to test" doesn't count as done. Before considering a UI task finished, verify it against the platform's real size range, not a single resolution/device.
- This applies directly to ClinixCore's two most visual-heavy screens: the reception/scheduling views and the `display`-role hallway/queue screens, which are likely to run on a variety of monitor sizes.
