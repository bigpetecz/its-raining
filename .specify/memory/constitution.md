<!--
## Sync Impact Report
- Version change: 0.1.0 (new constitution)
- Added sections: Core Principles, Development Practices, Architecture Guidelines, Governance
- No modified or removed principles (new document)
- TODOs: None
-->
# It's Raining Constitution

A formal declaration of architectural principles, development practices, and governance rules for the multiplayer card game platform.

## Core Principles

### I. Authoritative Backend (NON-NEGOTIABLE)
The backend is the single source of truth for all game state and validation logic.

**Rules:**
- All moves must be validated on the backend before application
- Game state changes originate from backend services only
- Frontend optimistic updates are for UX only and must be reconciled with authoritative backend state
- No game logic is trusted from client-side without server validation

**Rationale:** Prevents cheating, ensures consistency across all clients, and maintains data integrity.

### II. Shared Game Logic Package
All game rules, types, and validation logic are implemented in a shared `@game-rules/core` package used by both frontend and backend.

**Rules:**
- Game rules functions (`isValidMove`, `isSpecialCard`, etc.) are pure functions with no dependencies
- Card types (`Card`, `CardColor`, `CardValue`) are defined once and reused everywhere
- Changes to game logic require updates to the shared package first
- Both frontend and backend import from `@game-rules/core`

**Rationale:** Ensures consistency between client and server implementations, reduces code duplication, and simplifies maintenance.

### III. Test-First Development (NON-NEGOTIABLE)
Test-Driven Development (TDD) is mandatory for all new features and modifications.

**Rules:**
- Tests are written before implementation code
- Red-Green-Refactor cycle must be followed strictly
- Test coverage must exceed 80% for all packages
- Integration tests verify shared package usage on both frontend and backend
- Tests are comprehensive and cover edge cases

**Rationale:** Ensures code quality, prevents regressions, and documents expected behavior.

### IV. Security-First Validation
All user inputs are validated on the backend with zero trust of client-side data.

**Rules:**
- User authentication via JWT is required for all game actions
- Player ownership of cards must be verified before any move
- Turn order is enforced by the backend
- Rate limiting (1 move per 500ms) prevents spam
- All moves are logged for auditability

**Rationale:** Prevents cheating, ensures fair gameplay, and protects against abuse.

### V. Performance & Network Efficiency
Optimizations are implemented to minimize latency and bandwidth usage.

**Rules:**
- Only necessary data is sent over the network (deltas, not full state)
- Optimistic updates provide responsive UX while backend validates
- State synchronization happens seamlessly after validation
- Move latency must remain under 100ms
- Broadcast only changed fields, not full game state

**Rationale:** Provides responsive user experience while maintaining data integrity.

## Development Practices

### Code Organization
- **Package Structure**: `@game-rules/core` contains shared logic, frontend/backend use it
- **TypeScript**: All code is strongly typed with comprehensive interfaces
- **Nx Monorepo**: Shared package and applications are managed together
- **CSS Modules**: Component-scoped styling for maintainability

### Branch Management
- Feature branches are created from `main`
- Pull requests require code review before merging
- Commit messages follow conventional commits format
- Squash merges are used for small changes

### Documentation Requirements
- **ARCHITECTURE.md**: Detailed technical documentation per package
- **README.md**: Usage examples and quick start guides
- **TypeDoc**: API documentation generated from TypeScript comments
- **In-line Comments**: Complex logic requires explanatory comments

## Architecture Guidelines

### State Management
- **XState**: Used for frontend state machine management
- **Backend Services**: NestJS services manage authoritative game state
- **Optimistic Updates**: Frontend predicts moves for UX, backend validates
- **Reconciliation**: Client state is updated with authoritative server state

### Multiplayer Coordination
- **WebSocket**: Real-time communication via Socket.IO
- **Room Management**: Backend manages game rooms and player presence
- **Queue System**: Players can join mid-game via waiting queue
- **Reconnection**: Grace period (15 seconds) for disconnected players

### Data Flow
```
Frontend → Optimistic Update (UX) → Backend Validation → State Update → Broadcast → All Clients Sync
```

### Error Handling
- Backend returns specific error codes (`ILLEGAL_MOVE`, `NOT_YOUR_TURN`, etc.)
- Frontend displays user-friendly messages based on error codes
- Invalid moves are rejected and optimistic state is reverted
- Connection issues trigger reconnection flows

## Governance

### Amendment Procedure
1. Proposed changes are documented in GitHub issues
2. Changes require discussion and approval from maintainers
3. Updates to shared package must maintain backward compatibility where possible
4. Breaking changes require major version bump and migration guide
5. All changes must include comprehensive tests

### Versioning Policy
- **MAJOR**: Breaking changes, backward incompatible updates
- **MINOR**: New features, additional functionality
- **PATCH**: Bug fixes, documentation updates

### Compliance Review
- All pull requests are reviewed for constitution compliance
- CI/CD pipeline enforces test coverage requirements
- Architecture decision records (ADRs) document major design choices
- Technical debt is tracked and addressed regularly

**Version**: 0.1.0 | **Ratified**: 2026-09-22 | **Last Amended**: 2026-09-22
