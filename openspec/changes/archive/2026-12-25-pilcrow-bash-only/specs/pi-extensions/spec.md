# pi-extensions delta

## REMOVED Requirements

### Requirement: PH-15 · Extension tool compatibility
**Reason**: Ordinary Pi extension tools are not agent-facing in Pilcrow, and the Codemode bridge is removed.
**Migration**: Keep native extension lifecycle under PH-12–PH-14. For eligible native MCP tools continue to use PH-23 through Bash. This does not sandbox trusted extension code.
