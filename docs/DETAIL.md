![Side conversation timeline keeping DSH's native right-aligned horizontal bars while automatically merging busy days into vertically thickened bars with interactive turn lists](preview.svg)

## Highlights

- **Native DSH bar style with automatic day-level folding**: Preserves DSH's native right-aligned horizontal tick design (expanding leftward on hover and active state, never turning them into circles). Once a conversation grows past the threshold (default 12 turns), turns on the same calendar day merge into a vertically thickened horizontal bar (`5px`–`11px` scaling smoothly with that day's turn count).
- **Interactive day popover**: Hover any merged day bar to open a scrollable card showing the day summary, time span, turn count, and clickable `HH:MM` turn rows—seamlessly leveraging DSH's native jump & on-demand history loading.
- **Native thin ticks for recent turns**: The latest turns stay unfolded as DSH's native `2px` ticks at the bottom of the rail; hovering a tick reveals the prompt, assistant preview, turn counter (`83 of 84`), and full timestamp.
- **Pure client & zero dependencies**: No host changes, no external packages, no build step; adapts natively to DSH light/dark tokens and restores the stock TurnNavigator cleanly on disable or uninstall.
