# Claude Code Project Configuration

## Project Overview

Figma plugin for bidirectional conversion between W3C DTCG design tokens and Figma Variables.

**Current Version**: v0.4.0 (Released: 2026-12-30)
**Next Version**: v0.5 (Planning Phase)

## Development Guidelines

- Maintain backward compatibility
- Target test coverage >95%
- Avoid breaking changes
- Staged releases (v0.3: Scope configuration, v0.4: Output format and UI fixes, v0.5: Font types)

## Architecture

- **Core Layer**: Type conversion, orchestrators
- **Parser Layer**: W3C DTCG parsing, validation
- **Figma Layer**: Figma API integration
- **Config Layer**: Scope configuration management

## Language Policy

- **Code comments**: English
- **Documentation** (README, RELEASES.md, etc.): English
- **Commit messages**: English
- **Release notes**: English

For personal language preferences, create a `CLAUDE.local.md` file in the `.claude/` directory (not tracked by Git).
