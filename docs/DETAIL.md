![Conversation timeline with dots and equal-height vertical pills, with a turn list for the hovered group](preview.svg)

## Highlights

- **Expansion follows the active prompt**. Long conversations are grouped by day into equal-height vertical pills. Scrolling or jumping to a prompt in another group opens that group as individual dots and collapses the previous one.
- **Interactive day popover**: Hover any merged day bar to open a scrollable card showing the day summary, time span, turn count, and clickable `HH:MM` turn rows—seamlessly leveraging DSH's native jump & on-demand history loading.
- **Dot previews**. Hover a dot to see the prompt, response excerpt, turn counter (`83 of 84`), and timestamp. The preview renders inline Markdown such as bold, italics, and code.
- **Pure client & zero dependencies**: No host changes, no external packages, no build step; adapts natively to DSH light/dark tokens and restores the stock TurnNavigator cleanly on disable or uninstall.
