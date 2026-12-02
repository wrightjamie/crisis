# Changelog

All notable changes to the Crisis Wargame platform are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.2] - 2026-12-02

- Use cross-platform unwritable path in bug-reports unit test

## [1.1.1] - 2026-12-02

- Install git hooks automatically in cloud environment setup

## [1.1.0] - 2026-12-02

- Add version history (CHANGELOG.md), interactive main-branch Git version hook, GHCR version tags, and global UI version/timestamp stamp

## [1.0.0] - 2026-12-02

### Added
- Real-time multi-session Crisis Wargame simulation engine with role stations, shared Leaflet tactical map, and wall display view.
- Visual Scenario Editor, Visio-style flow canvas, Facilitator command console, Admin Console, and `/reset` recovery console.
- SQLite persistence (`data/crisis.db`) with auto-synced built-in scenarios, shared image library, and per-player `outcomeMessages`.
