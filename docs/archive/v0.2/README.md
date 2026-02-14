# v0.2.x Development Archive

This directory contains design documents, test plans, and implementation notes from the v0.2.0-v0.2.2 development cycle.

## Contents

### Test Documentation
- **[MANUAL_TEST.md](MANUAL_TEST.md)** - Manual test procedures for v0.2 features
  - Round-trip tests (nested/flat/alias)
  - Error handling tests (Fatal/Error/Warning)
  - UI/UX tests

- **[ROUND_TRIP_TEST.md](ROUND_TRIP_TEST.md)** - Detailed round-trip test guide
  - Import → Export → Re-import validation
  - Test results and success criteria

### Implementation Documentation
- **[PHASE2_PLUS_IMPLEMENTATION.md](PHASE2_PLUS_IMPLEMENTATION.md)** - Variable overwrite warning feature
  - Pre-import validation
  - Confirmation dialog implementation

- **[PHASE2_PLUS_TEST_PLAN.md](PHASE2_PLUS_TEST_PLAN.md)** - Test plan for overwrite warning
  - 5 test scenarios + 3 edge cases

- **[PHASE3_IMPLEMENTATION.md](PHASE3_IMPLEMENTATION.md)** - Color diff display feature
  - Before/after color visualization
  - UI improvements

### Status Tracking
- **[PROJECT_STATUS.md](PROJECT_STATUS.md)** - Historical project status snapshot
  - Feature completion status
  - Known issues and roadmap

## Release History

These documents supported the development of:
- **v0.2.0** (2026-02-09) - Test infrastructure, error handling, tab-based UI
- **v0.2.1** (2026-02-10) - Overwrite warnings, color diff display, English localization
- **v0.2.2** (2026-02-13) - Bug fixes and UI improvements

## Note

These files are kept for historical reference. For current project status and roadmap, see:
- Main project: [README.md](../../../README.md)
- Memory system: `~/.claude/projects/.../memory/MEMORY.md`
