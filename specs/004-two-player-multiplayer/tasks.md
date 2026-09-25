---
description: "Task list for Two-Player Multiplayer feature implementation"
---

# Tasks: Two-Player Multiplayer

**Input**: Design documents from `/specs/004-two-player-multiplayer/`

**Prerequisites**: plan.md (required), spec.md (required for user stories)

**Tests**: Test tasks are included based on the feature specification.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`
- Paths shown below assume web application structure

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Create project structure per implementation plan in `/specs/004-two-player-multiplayer/plan.md`
- [X] T002 Initialize TypeScript project with NestJS dependencies
- [X] T003 [P] Configure ESLint and Prettier for TypeScript
- [X] T004 Setup WebSocket server with Socket.IO
- [X] T005 Initialize React frontend with XState for state management

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

- [X] T006 Setup JWT authentication middleware for player identification
- [X] T007 [P] Implement room state management service in `backend/src/services/room.service.ts`
- [X] T008 [P] Create game state validation service in `backend/src/services/game-validation.service.ts`
- [X] T009 Setup WebSocket connection manager in `backend/src/websockets/gateway.ts`
- [X] T010 Create in-memory cache for active game rooms
- [X] T011 Implement rate limiting middleware (1 move per 500ms)
- [X] T012 Setup game move logging system

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Create and Join Two-Player Game (Priority: P1) 🎯 MVP

**Goal**: Enable two players to connect and play against each other in real-time

**Independent Test**: Player A creates a room, Player B joins with the room code, and completes one full game round

### Tests for User Story 1 ⚠️

- [ ] T013 [P] [US1] Contract test for room creation in `backend/tests/contract/room-creation.test.ts`
- [ ] T014 [P] [US1] Contract test for room joining in `backend/tests/contract/room-joining.test.ts`
- [ ] T015 [P] [US1] Integration test for game flow in `backend/tests/integration/game-flow.test.ts`

### Implementation for User Story 1

- [ ] T016 [P] [US1] Create Room entity in `backend/src/models/room.entity.ts`
- [ ] T017 [P] [US1] Create Game entity in `backend/src/models/game.entity.ts`
- [ ] T018 [P] [US1] Create Player entity in `backend/src/models/player.entity.ts`
- [ ] T019 [US1] Implement RoomService in `backend/src/services/room.service.ts` (depends on T016)
- [ ] T020 [US1] Implement GameService in `backend/src/services/game.service.ts` (depends on T017)
- [ ] T021 [US1] Implement room creation WebSocket handler in `backend/src/websockets/gateway.ts`
- [ ] T022 [US1] Implement room joining WebSocket handler in `backend/src/websockets/gateway.ts`
- [ ] T023 [US1] Implement game start WebSocket handler in `backend/src/websockets/gateway.ts`
- [ ] T024 [US1] Create room list component in `frontend/src/components/RoomList.tsx`
- [ ] T025 [US1] Create room lobby component in `frontend/src/components/RoomLobby.tsx`
- [ ] T026 [US1] Implement room creation UI in `frontend/src/pages/CreateRoom.tsx`
- [ ] T027 [US1] Implement room joining UI in `frontend/src/pages/JoinRoom.tsx`
- [ ] T028 [US1] Add room code input field to main menu

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently

---

## Phase 4: User Story 2 - Room Management (Priority: P2)

**Goal**: Enable players to manage game rooms including creating, joining, and leaving

**Independent Test**: Create multiple rooms, join/leave them, and verify room state persistence

### Tests for User Story 2 ⚠️

- [ ] T029 [P] [US2] Contract test for room persistence in `backend/tests/contract/room-persistence.test.ts`
- [ ] T030 [P] [US2] Contract test for room leaving in `backend/tests/contract/room-leaving.test.ts`
- [ ] T031 [P] [US2] Integration test for room management in `backend/tests/integration/room-management.test.ts`

### Implementation for User Story 2

- [ ] T032 [P] [US2] Implement room persistence in `backend/src/services/room.service.ts`
- [ ] T033 [P] [US2] Implement room leaving WebSocket handler in `backend/src/websockets/gateway.ts`
- [ ] T034 [P] [US2] Implement host transfer logic when host leaves
- [ ] T035 [P] [US2] Implement room list retrieval endpoint in `backend/src/controllers/room.controller.ts`
- [ ] T036 [P] [US2] Create room management component in `frontend/src/components/RoomManagement.tsx`
- [ ] T037 [P] [US2] Add room list to main menu
- [ ] T038 [P] [US2] Implement room leaving functionality in `frontend/src/components/RoomLobby.tsx`

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently

---

## Phase 5: User Story 3 - Game State Synchronization (Priority: P3)

**Goal**: Ensure game state is synchronized in real-time between both players with server-authoritative validation

**Independent Test**: Verify that moves made by one player are correctly reflected on the other player's client

### Tests for User Story 3 ⚠️

- [ ] T039 [P] [US3] Contract test for move validation in `backend/tests/contract/move-validation.test.ts`
- [ ] T040 [P] [US3] Contract test for state synchronization in `backend/tests/contract/state-sync.test.ts`
- [ ] T041 [P] [US3] Integration test for game synchronization in `backend/tests/integration/game-sync.test.ts`

### Implementation for User Story 3

- [ ] T042 [P] [US3] Implement move validation service in `backend/src/services/move-validation.service.ts`
- [ ] T043 [P] [US3] Implement game state synchronization service in `backend/src/services/game-sync.service.ts`
- [ ] T044 [P] [US3] Implement card playing WebSocket handler in `backend/src/websockets/gateway.ts`
- [ ] T045 [P] [US3] Implement optimistic update handling in `frontend/src/services/game.service.ts`
- [ ] T046 [P] [US3] Implement special card effect handling (7, K♠, A, Q) in `backend/src/services/move-validation.service.ts`
- [ ] T047 [P] [US3] Implement turn order enforcement in `backend/src/services/game.service.ts`
- [ ] T048 [P] [US3] Implement game state snapshot creation in `backend/src/services/game.service.ts`
- [ ] T049 [P] [US3] Implement game move logging in `backend/src/services/game.service.ts`
- [ ] T050 [P] [US3] Create game board component in `frontend/src/components/GameBoard.tsx`
- [ ] T051 [P] [US3] Implement card playing UI in `frontend/src/components/GameBoard.tsx`
- [ ] T052 [P] [US3] Implement game state display in `frontend/src/components/GameBoard.tsx`

**Checkpoint**: All user stories should now be independently functional

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T053 [P] Update documentation in `/specs/004-two-player-multiplayer/`
- [ ] T054 Code cleanup and refactoring
- [ ] T055 Performance optimization across all stories
- [ ] T056 Additional unit tests in `backend/tests/unit/` and `frontend/tests/unit/`
- [ ] T057 Security hardening (input validation, error handling)
- [ ] T058 Run quickstart.md validation
- [ ] T059 Implement error handling for disconnected players
- [ ] T060 Implement game archiving when both players disconnect

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3+)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P2 → P3)
- **Polish (Final Phase)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - May integrate with US1 but should be independently testable
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - May integrate with US1/US2 but should be independently testable

### Within Each User Story

- Tests (if included) MUST be written and FAIL before implementation
- Models before services
- Services before endpoints
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- All tests for a user story marked [P] can run in parallel
- Models within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
npx jest backend/tests/contract/room-creation.test.ts
npx jest backend/tests/contract/room-joining.test.ts
npx jest backend/tests/integration/game-flow.test.ts

# Launch all models for User Story 1 together:
# (These would be implemented in separate files)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1
   - Developer B: User Story 2
   - Developer C: User Story 3
3. Stories complete and integrate independently
