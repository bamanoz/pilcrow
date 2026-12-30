## Why

On first use the project trust selector shows Pi system colors even when chat defaults to Pilcrow. The startup host initializes themes by name before the interactive loader can register the bundled pair. PH-02 permits this fallback; this change narrows it for the built-in prompt only.

## What Changes

Use the existing bundled palette for the project trust question, selected option, borders and hints when enabled and selected, including an unconfigured profile. Preserve native fallback for other themes and unavailable resources. Do not change trust decisions, chat, session selection, extension dialogs or packages.

## Capabilities

### Modified Capabilities

- `cli-delivery`: PH-02 project trust presentation before chat.

## Impact

Only the interactive startup prompt, its tests and usage notes. No dependency, profile migration, publication or installation.
