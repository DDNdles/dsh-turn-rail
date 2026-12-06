![Side conversation timeline automatically collapsing busy days into tall vertical pills with interactive turn lists while keeping recent turns as crisp dots](preview.svg)

## Highlights

- **Automatic day-level folding**: Once a conversation grows past the threshold (default 12 turns), turns on the same calendar day automatically merge into a tall vertical pill bar whose height scales smoothly with that day's turn count.
- **Interactive day popover**: Hover any day pill to open an Antigravity-style scrollable card showing the day summary, time span, turn count, and clickable `HH:MM` turn rows—seamlessly leveraging DSH's native jump & on-demand history loading.
- **Crisp dots for recent turns**: The latest turns stay unfolded as individual dots at the bottom of the rail; hovering a dot reveals the prompt, assistant preview, turn counter (`83 of 84`), and full timestamp.
- **Pure client & zero dependencies**: No host changes, no external packages, no build step; adapts natively to DSH light/dark tokens and restores the stock TurnNavigator cleanly on disable or uninstall.
