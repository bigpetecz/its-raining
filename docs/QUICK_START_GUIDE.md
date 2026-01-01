# Multiplayer Implementation - Quick Start Guide

## Documents Overview

You now have 5 comprehensive documents to guide your implementation:

### 1. **MULTIPLAYER_DESIGN.md**
- Overall architecture and system design
- Database schema
- WebSocket event protocol
- Deployment considerations
- **Use when**: Understanding how components fit together

### 2. **SHARED_GAME_LOGIC_STRATEGY.md**
- How to extract and share game logic
- Frontend/backend code reuse strategy
- Package structure
- Refactoring approach
- **Use when**: Working on shared package extraction (Phase 0)

### 3. **FRONTEND_BACKEND_RESPONSIBILITIES.md**
- Clear separation of concerns
- What each layer should handle
- Security considerations
- Error handling
- **Use when**: Making decisions about where logic should live

### 4. **IMPLEMENTATION_ROADMAP_PHASES.md**
- High-level phase breakdown
- Phase objectives and success criteria
- Testing strategy per phase
- Timeline overview
- **Use when**: Planning your work or starting a new phase

### 5. **IMPLEMENTATION_TASKS_DETAILED.md** (THIS FILE)
- Actionable tasks broken down by phase
- TDD approach with test templates
- Specific file locations and naming
- Git workflow
- **Use when**: Actually implementing features

---

## Getting Started: The Complete Flow

### Before You Code

1. Read **IMPLEMENTATION_ROADMAP_PHASES.md** - understand the phases
2. Read **FRONTEND_BACKEND_RESPONSIBILITIES.md** - understand separation
3. Read **SHARED_GAME_LOGIC_STRATEGY.md** - understand code organization
4. Read **MULTIPLAYER_DESIGN.md** - understand architecture
5. Skim **IMPLEMENTATION_TASKS_DETAILED.md** - see what's involved

### Phase 0: Foundation (Start Here!)

```bash
git checkout -b phase-0-foundation
```

1. Start with **Task 0.1**: Create @game-rules package
2. Follow TDD: Write test → Watch fail → Implement → Test passes
3. Reference **IMPLEMENTATION_TASKS_DETAILED.md** for exact steps and code
4. Use **SHARED_GAME_LOGIC_STRATEGY.md** for guidance on what to extract

### Each Phase

1. **Start Phase**: Read phase section in ROADMAP
2. **Do Tasks**: Follow detailed tasks with TDD
3. **Test Everything**: All tests must pass
4. **Review Code**: Check against RESPONSIBILITIES doc
5. **Submit PR**: Get review before merging
6. **Start Next Phase**: Merge to main, create next branch

---

## Quick Decision Matrix

When you're not sure where to put something:

```
Question: Who should handle this?

Does it affect game rules/logic?
├─ YES
│  ├─ Must validate? (Is it security-critical?)
│  │  ├─ YES → Backend validates (always!)
│  │  └─ NO → Can be frontend
│  └─ Must persist to DB? (Will we need it later?)
│     ├─ YES → Backend stores
│     └─ NO → Frontend can handle
│
└─ NO (purely visual)
   └─ Frontend handles (animations, styling)

Examples:
- "Is this card playable?" → Backend MUST validate
- "Show card animation?" → Frontend only
- "Who won the game?" → Backend detects, frontend displays
- "What's player's color preference?" → Frontend only
```

See **FRONTEND_BACKEND_RESPONSIBILITIES.md** Section 12 for full decision tree.

---

## Testing Workflow

For each task, follow this pattern:

```typescript
// 1. WRITE TEST FIRST
describe('Feature', () => {
  it('should do X', () => {
    // Arrange: Set up test data
    // Act: Call the function
    // Assert: Verify behavior
  });
});

// 2. RUN TEST - WATCH IT FAIL
npm test -- path/to/test.spec.ts
// ❌ Test fails (expected)

// 3. IMPLEMENT MINIMAL CODE
export function feature() {
  // ... implementation ...
}

// 4. RUN TEST - WATCH IT PASS
npm test -- path/to/test.spec.ts
// ✅ Test passes!

// 5. REFACTOR (IF NEEDED)
// Keep tests green while improving code

// 6. MOVE TO NEXT TASK
git add .
git commit -m "feat: implement feature with tests"
```

---

## Architecture at a Glance

```
┌─────────────────────────────────────────────────────────────┐
│  FRONTEND (React/Next.js)                                   │
│  ├─ UI Components (RoomLobby, GameUI, etc.)               │
│  ├─ useMultiplayer Hook (connects to backend)             │
│  ├─ Optimistic Updates (snappy feel)                      │
│  └─ Cached Game State (quick access)                      │
└─────────────────────────────────────────────────────────────┘
                           ↓ Socket.IO Events ↓
┌─────────────────────────────────────────────────────────────┐
│  BACKEND (NestJS)                                           │
│  ├─ GameGateway (WebSocket handler)                        │
│  ├─ GameService (orchestration)                            │
│  ├─ RoomService (room management)                          │
│  ├─ UserService (player data)                              │
│  └─ Validators (using shared rules)                        │
└─────────────────────────────────────────────────────────────┘
                           ↓ Uses ↓
┌─────────────────────────────────────────────────────────────┐
│  @game-rules (Shared Package)                              │
│  ├─ Game Rules (isValidMove, penalties)                   │
│  ├─ Types (Card, Player, GameContext)                    │
│  ├─ Validators (validation logic)                         │
│  └─ Actions (state transitions)                           │
└─────────────────────────────────────────────────────────────┘
                           ↓ Uses ↓
┌─────────────────────────────────────────────────────────────┐
│  MongoDB                                                    │
│  ├─ Rooms Collection                                       │
│  ├─ Games Collection                                       │
│  ├─ Users Collection                                       │
│  └─ Moves Collection                                       │
└─────────────────────────────────────────────────────────────┘
```

---

## Phase Timeline

```
Phase 0: Foundation        ████░░░░░░░░░░░░░░░  1 week      ← START HERE
Phase 1: Backend           ████████░░░░░░░░░░░  1.5 weeks
Phase 2: WebSocket         ████████░░░░░░░░░░░  1.5 weeks
Phase 3: Frontend Context  ████████░░░░░░░░░░░  1.5 weeks
Phase 4: UI Components     ████████████░░░░░░░  2 weeks
Phase 5: Queue System      ████░░░░░░░░░░░░░░░  1 week
Phase 6: Reconnection      ████████░░░░░░░░░░░  1.5 weeks
Phase 7: Testing & Polish  ████████░░░░░░░░░░░  1.5 weeks
                           ─────────────────────────────
                           Total: ~11 weeks / 3 months
```

---

## Key Files You'll Create

### Phase 0
```
packages/
└── game-rules/
    ├── src/
    │   ├── types/
    │   │   ├── card.ts
    │   │   ├── player.ts
    │   │   └── game-context.ts
    │   ├── rules/
    │   │   ├── card-rules.ts
    │   │   └── penalty-rules.ts
    │   ├── actions/
    │   │   └── card-actions.ts
    │   ├── validators/
    │   │   └── move-validator.ts
    │   └── index.ts
    └── package.json
```

### Phase 1
```
apps/backend/
├── src/
│   ├── users/
│   │   ├── user.schema.ts
│   │   ├── users.service.ts
│   │   └── users.service.spec.ts
│   ├── rooms/
│   │   ├── room.schema.ts
│   │   ├── rooms.service.ts
│   │   └── rooms.service.spec.ts
│   ├── games/
│   │   ├── game.schema.ts
│   │   ├── games.service.ts
│   │   ├── games.service.spec.ts
│   │   ├── move.repository.ts
│   │   └── game-state.service.ts
│   ├── auth/
│   │   ├── auth.service.ts
│   │   └── auth.service.spec.ts
│   └── app.module.ts
├── test/
│   └── fixtures/
└── .env.example
```

### Phase 2
```
apps/backend/src/websocket/
├── game.gateway.ts
├── game.gateway.spec.ts
├── room-manager.service.ts
├── player-manager.service.ts
└── websocket.module.ts
```

### Phase 3
```
apps/frontend/src/
├── context/
│   └── MultiplayerContext.tsx
├── hooks/
│   ├── useMultiplayer.ts
│   ├── useRoom.ts
│   ├── useGameActions.ts
│   └── __tests__/ (test files)
```

### Phase 4
```
apps/frontend/src/components/multiplayer/
├── RoomLobby.tsx
├── CreateRoomModal.tsx
├── JoinRoomModal.tsx
├── PlayerStatusIndicator.tsx
├── GameQueuePosition.tsx
├── ReconnectBanner.tsx
├── NetworkStatus.tsx
└── __tests__/ (component tests)
```

---

## Important Commands

```bash
# Start backend
nx serve backend

# Start frontend
npm start

# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run tests with coverage
npm test -- --coverage

# Build shared package
nx build game-rules

# Lint
npm run lint

# Type check
npm run type-check

# E2E tests (Phase 7+)
npm run e2e
```

---

## Testing Coverage Requirements

After each phase:
- ✅ Unit tests: > 80% coverage
- ✅ Integration tests: > 60% coverage
- ✅ All tests passing
- ✅ No TypeScript errors
- ✅ No ESLint warnings

Use: `npm test -- --coverage`

---

## Common Gotchas & Solutions

### Issue: Frontend still using old code
**Solution**: Verify imports use `@game-rules` package, not local files

### Issue: Tests can't find shared package
**Solution**: Run `nx build game-rules` before running other tests

### Issue: MongoDB connection fails in tests
**Solution**: Check .env.test has correct MONGODB_URI

### Issue: Socket.IO client not connecting
**Solution**: Verify backend is running and CORS is configured

### Issue: State not syncing between players
**Solution**: Check backend is broadcasting to all clients in room

### Issue: Tests pass locally but fail in CI
**Solution**: Check environment variables and dependencies

---

## Git Commit Message Template

```
feat: descriptive title

Longer description if needed.

- Specific change 1
- Specific change 2
- Tests added/updated: X/Y
- Coverage: >80%

Fixes #issue-number (if applicable)
```

---

## Review Checklist Before PR

- [ ] All tests pass: `npm test`
- [ ] No TypeScript errors: `npm run type-check`
- [ ] No lint issues: `npm run lint`
- [ ] Coverage > 80%: `npm test -- --coverage`
- [ ] Follows design docs
- [ ] Code review guidelines met
- [ ] Commit messages clear
- [ ] Tests are comprehensive

---

## When You Get Stuck

1. **Check the design docs** in this order:
   - FRONTEND_BACKEND_RESPONSIBILITIES.md (for architecture)
   - SHARED_GAME_LOGIC_STRATEGY.md (for code organization)
   - MULTIPLAYER_DESIGN.md (for system design)

2. **Review the tests** for similar features:
   - Look at test templates in IMPLEMENTATION_TASKS_DETAILED.md
   - Find similar test in codebase
   - Copy structure, adapt to your case

3. **Check previous phases** for patterns:
   - Phase 0 tests show TDD approach
   - Phase 1 tests show backend patterns
   - Phase 2 tests show socket testing

4. **Ask for help** with:
   - Unclear requirements
   - Architecture questions
   - Debugging test failures

---

## Success Criteria Per Phase

### Phase 0 ✅
- Shared package created and working
- All game rules extracted
- No duplication
- Frontend & backend can both import

### Phase 1 ✅
- Backend running
- All services have unit tests
- Game state persists
- Move validation works

### Phase 2 ✅
- Socket connection works
- Room events work
- Game events work
- State broadcasts to all clients

### Phase 3 ✅
- Hooks created and tested
- Optimistic updates work
- State syncs with backend
- Reconnection works

### Phase 4 ✅
- All UI components created
- Components tested
- Room flow works end-to-end
- Storybook stories created

### Phase 5 ✅
- Queue system works
- Players can join mid-game
- Auto-promotion works
- Position tracking works

### Phase 6 ✅
- Disconnection handling works
- Grace period works
- State restoration works
- Reconnection works

### Phase 7 ✅
- E2E tests cover main flows
- Performance acceptable
- Security audit passed
- Documentation complete

---

## You're Ready!

Start with **IMPLEMENTATION_TASKS_DETAILED.md**, Task 0.1: Create @game-rules Package.

Remember:
1. **Write test FIRST**
2. **Watch it fail**
3. **Implement code**
4. **Watch it pass**
5. **Move to next task**

Good luck! 🚀
