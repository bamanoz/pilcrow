## ADDED Requirements

### Requirement: PH-45 · Working-row terminal glyph presets
Pilcrow MUST honor `PILCROW_TUI_GLYPHS` only for its bundled themed working indicator.

<!-- focused-spec:id=PH-45.presets -->
#### Scenario: Each preset adapts the bundled working row
- **WHEN** an interactive session starts with the bundled theme and the unicode, nerd, or ascii preset
- **THEN** its five working cells use ▪, , or # respectively in truecolor or indexed terminals; native themes keep their own indicator.

<!-- focused-spec:id=PH-45.unicode-default -->
#### Scenario: Unset or invalid presets preserve the Unicode indicator
- **WHEN** the preset is absent, empty, or unknown
- **THEN** the bundled working row uses ▪; headless runs do not render a working row.
