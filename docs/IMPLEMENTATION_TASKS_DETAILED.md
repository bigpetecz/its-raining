# Detailed Task Breakdown - Multiplayer Implementation

This document converts each phase into actionable, atomic tasks. Each task follows the TDD pattern: write test first, then implement.

---

## PHASE 0: Foundation & Setup (1 week)

### Task 0.1: Create @game-rules Shared Package Structure
**Objective**: Set up the Nx package that will contain shared game logic

**TDD Approach**:
1. Create package structure
2. Write test for successful package import
3. Configure package exports

**Tasks**:
- [ ] Run `nx generate @nx/js:lib --name=game-rules --projectNameAndRootFormat=as-provided --directory packages`
- [ ] Create `packages/game-rules/src/index.ts` with proper exports
- [ ] Create `packages/game-rules/tsconfig.json`
- [ ] Write test: `packages/game-rules/src/__tests__/package.test.ts`
  - Test: Can import types from package
  - Test: Can import functions from package
- [ ] Update `tsconfig.base.json` with path alias `@game-rules/*`
- [ ] Verify frontend can import: `import { Card } from '@game-rules/types'`

**Test File Template**:
```typescript
// packages/game-rules/src/__tests__/package.test.ts
describe('Game Rules Package', () => {
  it('should export Card types', () => {
    import { Card, CardColor, CardValue } from '@game-rules/types';
    expect(Card).toBeDefined();
  });

  it('should export game rules functions', () => {
    import { isValidMove, isSpecialCard } from '@game-rules/rules';
    expect(isValidMove).toBeDefined();
    expect(isSpecialCard).toBeDefined();
  });
});
```

**Acceptance Criteria**:
- ✅ `nx build game-rules` succeeds
- ✅ Both apps can import from `@game-rules`
- ✅ Types are fully typed (no `any`)
- ✅ All imports are working

---

### Task 0.2: Extract and Move Card Types to Shared Package
**Objective**: Move `Card` and `CardColor` enums from frontend to shared package

**TDD Approach**:
1. Write test for card type definitions
2. Copy/move types to shared package
3. Update imports in frontend

**Tasks**:
- [ ] Create `packages/game-rules/src/types/card.ts`
- [ ] Write test file: `packages/game-rules/src/types/__tests__/card.test.ts`
  ```typescript
  describe('CardValue Enum', () => {
    it('should have all card values', () => {
      expect(CardValue.Seven).toBe('7');
      expect(CardValue.King).toBe('K');
    });
  });

  describe('CardColor Enum', () => {
    it('should have all colors', () => {
      expect(CardColor.Hearts).toBeDefined();
      expect(CardColor.Spades).toBeDefined();
    });
  });

  describe('Card Interface', () => {
    it('should create valid card', () => {
      const card: Card = {
        symbol: { value: CardValue.Seven, numericValue: 7 },
        color: CardColor.Hearts,
        index: 0
      };
      expect(card.symbol.value).toBe('7');
    });
  });
  ```
- [ ] Copy `apps/frontend/src/type/card.ts` to `packages/game-rules/src/types/card.ts`
- [ ] Update `packages/game-rules/src/index.ts` to export card types
- [ ] Update `apps/frontend/src/type/card.ts` to import from shared package:
  ```typescript
  export { Card, CardColor, CardValue, SpecialCardType } from '@game-rules/types/card';
  ```
- [ ] Verify all frontend tests still pass

**Acceptance Criteria**:
- ✅ `packages/game-rules/src/types/card.ts` exists and has tests
- ✅ Frontend imports from `@game-rules`
- ✅ All frontend tests pass
- ✅ No duplicate card type definitions

---

### Task 0.3: Extract and Move Player Types to Shared Package
**Objective**: Move `Player` interface from frontend to shared package

**TDD Approach**:
1. Write test for player interface
2. Create shared player types
3. Update frontend imports

**Tasks**:
- [ ] Create `packages/game-rules/src/types/player.ts`
- [ ] Write test: `packages/game-rules/src/types/__tests__/player.test.ts`
  ```typescript
  describe('Player Interface', () => {
    it('should have required fields', () => {
      const player: Player = {
        id: '1',
        name: 'Alice',
        color: 'red',
        inHand: []
      };
      expect(player.id).toBe('1');
    });
  });
  ```
- [ ] Copy `apps/frontend/src/type/player.ts` to `packages/game-rules/src/types/player.ts`
- [ ] Update `packages/game-rules/src/index.ts` to export player types
- [ ] Update frontend to import from shared package
- [ ] Run all frontend tests

**Acceptance Criteria**:
- ✅ Player types moved to shared package
- ✅ Frontend imports from `@game-rules`
- ✅ No circular dependencies
- ✅ All tests pass

---

### Task 0.4: Extract and Move GameContext to Shared Package
**Objective**: Move `GameContext` interface from frontend to shared package

**TDD Approach**:
1. Write test for GameContext
2. Move context definition
3. Verify both frontend and backend can use it

**Tasks**:
- [ ] Create `packages/game-rules/src/types/game-context.ts`
- [ ] Write test: `packages/game-rules/src/types/__tests__/game-context.test.ts`
  ```typescript
  describe('GameContext', () => {
    it('should create initial context', () => {
      const context = initialGameContext;
      expect(context.players).toEqual([]);
      expect(context.playerTurn).toBeNull();
    });

    it('should have required game state properties', () => {
      const context = initialGameContext;
      expect(context.topCard).toBeDefined();
      expect(context.gameStatus).toBeDefined();
      expect(context.statusLog).toEqual([]);
    });
  });
  ```
- [ ] Copy context from `apps/frontend/src/state/context.ts` to shared package
- [ ] Update `packages/game-rules/src/index.ts` to export GameContext
- [ ] Update frontend to import from shared package
- [ ] Run tests

**Acceptance Criteria**:
- ✅ GameContext in shared package
- ✅ initialGameContext available in both frontend and backend
- ✅ All types properly defined
- ✅ Frontend tests pass

---

### Task 0.5: Extract and Move Game Rules to Shared Package
**Objective**: Move pure game rule functions to shared package

**TDD Approach**:
1. Write comprehensive tests for each rule
2. Move functions to shared package
3. Verify behavior unchanged

**Tasks**:
- [ ] Create `packages/game-rules/src/rules/card-rules.ts`
- [ ] Write test: `packages/game-rules/src/rules/__tests__/card-rules.test.ts`
  ```typescript
  describe('isSpecialCard', () => {
    it('should identify Seven as special', () => {
      const card = { symbol: { value: CardValue.Seven }, color: CardColor.Hearts };
      expect(isSpecialCard(card)).toBe(SpecialCardType.Seven);
    });

    it('should identify Queen as special', () => {
      const card = { symbol: { value: CardValue.Queen }, color: CardColor.Diamonds };
      expect(isSpecialCard(card)).toBe(SpecialCardType.Queen);
    });

    it('should return null for regular card', () => {
      const card = { symbol: { value: CardValue.Eight }, color: CardColor.Hearts };
      expect(isSpecialCard(card)).toBeNull();
    });
  });

  describe('isValidMove', () => {
    it('should allow same color', () => {
      const played = createCard(CardValue.Seven, CardColor.Hearts);
      const top = createCard(CardValue.King, CardColor.Hearts);
      expect(isValidMove(played, top)).toBe(true);
    });

    it('should allow Queen on any card', () => {
      const queen = createCard(CardValue.Queen, CardColor.Diamonds);
      const top = createCard(CardValue.Seven, CardColor.Spades);
      expect(isValidMove(queen, top)).toBe(true);
    });

    // ... many more tests
  });
  ```
- [ ] Copy `apps/frontend/src/utils/gameRules.ts` to `packages/game-rules/src/rules/card-rules.ts`
- [ ] Update `packages/game-rules/src/index.ts` to export rules
- [ ] Update frontend imports
- [ ] Run all rule tests

**Acceptance Criteria**:
- ✅ All card rule functions in shared package
- ✅ Comprehensive test coverage (100%)
- ✅ Frontend tests pass
- ✅ No behavior changes

---

### Task 0.6: Extract and Move Helper Functions to Shared Package
**Objective**: Move penalty and turn helpers to shared package

**TDD Approach**:
1. Write tests for penalty calculations
2. Write tests for turn advancement
3. Move functions to shared package

**Tasks**:
- [ ] Create `packages/game-rules/src/helpers/penalty-helpers.ts`
- [ ] Create `packages/game-rules/src/helpers/turn-helpers.ts`
- [ ] Write tests for each:
  ```typescript
  describe('calculateDrawPenalty', () => {
    it('should add 2 for Seven', () => {
      const penalty = calculateDrawPenalty(SpecialCardType.Seven, 0, false);
      expect(penalty).toBe(2);
    });

    it('should stack penalties', () => {
      const penalty = calculateDrawPenalty(SpecialCardType.Seven, 2, true);
      expect(penalty).toBe(4);
    });
  });

  describe('advanceTurn', () => {
    it('should move to next player', () => {
      const players = createMockPlayers(3);
      const context = { players, playerTurn: players[0].id };
      const next = advanceTurn(context);
      expect(next.playerTurn).toBe(players[1].id);
    });
  });
  ```
- [ ] Move functions from frontend to shared package
- [ ] Update imports
- [ ] Run tests

**Acceptance Criteria**:
- ✅ Helper functions in shared package
- ✅ Tests cover all scenarios
- ✅ Frontend still works
- ✅ No functionality changed

---

### Task 0.7: Create Move Validator Module in Shared Package
**Objective**: Create validators that can be used by both frontend and backend

**TDD Approach**:
1. Write test for move validation
2. Create validator functions
3. Verify works on both sides

**Tasks**:
- [ ] Create `packages/game-rules/src/validators/move-validator.ts`
- [ ] Write test: `packages/game-rules/src/validators/__tests__/move-validator.test.ts`
  ```typescript
  describe('validatePlayCard', () => {
    it('should reject if player not in game', () => {
      const result = validatePlayCard(gameState, unknownPlayer.id, card);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('PLAYER_NOT_IN_GAME');
    });

    it('should reject if not player turn', () => {
      const result = validatePlayCard(gameState, otherPlayer.id, card);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('NOT_YOUR_TURN');
    });

    it('should reject if card not in hand', () => {
      const result = validatePlayCard(gameState, currentPlayer.id, unknownCard);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('CARD_NOT_IN_HAND');
    });

    it('should reject illegal move', () => {
      const result = validatePlayCard(gameState, currentPlayer.id, illegalCard);
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('ILLEGAL_MOVE');
    });

    it('should accept valid move', () => {
      const result = validatePlayCard(gameState, currentPlayer.id, validCard);
      expect(result.isValid).toBe(true);
    });
  });
  ```
- [ ] Create validator function
- [ ] Update exports
- [ ] Test from both frontend and backend perspective

**Acceptance Criteria**:
- ✅ Validators export single validation logic
- ✅ Both frontend and backend can import
- ✅ Test coverage 100%
- ✅ Clear error codes for each failure case

---

### Task 0.8: Create Action Executors Module in Shared Package
**Objective**: Create pure state transition functions (no side effects)

**TDD Approach**:
1. Write test for state transitions
2. Refactor frontend actions to be pure
3. Move to shared package

**Tasks**:
- [ ] Create `packages/game-rules/src/actions/card-actions.ts`
- [ ] Write test: `packages/game-rules/src/actions/__tests__/card-actions.test.ts`
  ```typescript
  describe('executePlayCard', () => {
    it('should remove card from player hand', () => {
      const context = createGameState(players);
      const card = context.players[0].inHand[0];
      
      const result = executePlayCard(context, { player: players[0], card });
      
      expect(result.players[0].inHand).not.toContain(card);
    });

    it('should add card to game pile', () => {
      const context = createGameState(players);
      const card = context.players[0].inHand[0];
      
      const result = executePlayCard(context, { player: players[0], card });
      
      expect(result.game).toContain(card);
      expect(result.topCard).toEqual(card);
    });

    it('should update draw penalty for Seven', () => {
      const seven = createCard(CardValue.Seven);
      const context = createGameState(players);
      context.players[0].inHand = [seven];
      
      const result = executePlayCard(context, { player: players[0], card: seven });
      
      expect(result.consecutiveDrawCards).toBe(2);
      expect(result.mustDrawCards).toBe(true);
    });
  });
  ```
- [ ] Refactor `apps/frontend/src/state/actions/cardActions.ts`
  - Extract pure logic to shared package
  - Keep UI logging in frontend
- [ ] Move to shared package
- [ ] Update frontend to use shared version
- [ ] Run tests

**Acceptance Criteria**:
- ✅ State transitions are pure functions
- ✅ No side effects in shared code
- ✅ Frontend logging still works
- ✅ Full test coverage
- ✅ Frontend tests pass

---

### Task 0.9: Update Frontend to Use Shared Package Everywhere
**Objective**: Replace all direct imports with shared package imports

**TDD Approach**:
1. Run all frontend tests
2. Update imports incrementally
3. Verify tests still pass

**Tasks**:
- [ ] Update `apps/frontend/src/type/card.ts` to re-export from `@game-rules`
- [ ] Update `apps/frontend/src/type/player.ts` to re-export from `@game-rules`
- [ ] Update `apps/frontend/src/state/context.ts` to import from `@game-rules`
- [ ] Update `apps/frontend/src/utils/gameRules.ts` to re-export from `@game-rules`
- [ ] Update all helper imports
- [ ] Update action imports
- [ ] Run `npm test` for frontend
- [ ] Verify no TypeScript errors

**Acceptance Criteria**:
- ✅ All frontend imports from `@game-rules` (or re-exports)
- ✅ No duplication of game logic
- ✅ All tests pass
- ✅ No TypeScript errors

---

### Task 0.10: Create Documentation for Shared Package API
**Objective**: Document how to use the shared package

**TDD Approach**:
1. Write usage examples
2. Verify examples work
3. Create comprehensive README

**Tasks**:
- [ ] Create `packages/game-rules/README.md`
  ```markdown
  # @game-rules Package

  Shared game logic for Prší card game.

  ## Usage

  ### Types
  \`\`\`typescript
  import { Card, CardColor, GameContext } from '@game-rules/types';
  \`\`\`

  ### Rules
  \`\`\`typescript
  import { isValidMove, isSpecialCard } from '@game-rules/rules';
  \`\`\`

  ### Validators
  \`\`\`typescript
  import { validatePlayCard } from '@game-rules/validators';
  \`\`\`

  ### Actions
  \`\`\`typescript
  import { executePlayCard, executeDrawCard } from '@game-rules/actions';
  \`\`\`

  ## Examples

  ### Validate a move
  \`\`\`typescript
  const result = validatePlayCard(gameState, playerId, card);
  if (!result.isValid) {
    console.error(result.error);
  }
  \`\`\`

  ### Execute a move
  \`\`\`typescript
  const newState = executePlayCard(gameState, { player, card });
  \`\`\`
  ```
- [ ] Create `packages/game-rules/src/index.ts` with clear exports
- [ ] Create `CONTRIBUTING.md` guide
- [ ] Add examples to each module

**Acceptance Criteria**:
- ✅ README.md complete with examples
- ✅ All exports clearly documented
- ✅ Examples are correct and tested
- ✅ Clear contribution guidelines

---

## Summary: Phase 0 Completion

After completing Phase 0, you should have:
- ✅ `packages/game-rules/` package with all shared logic
- ✅ All game rules in one place (single source of truth)
- ✅ Comprehensive test suite (100+ unit tests)
- ✅ Both apps can import from `@game-rules`
- ✅ Documentation for the package
- ✅ Ready for Phase 1 (backend development)

**Estimated Time**: 5-7 days

**Before Moving to Phase 1**:
- [ ] Run `npm test` - all tests pass
- [ ] Run `npm run lint` - no errors
- [ ] Check coverage report - > 80%
- [ ] Review shared package structure
- [ ] Get PR approval

---

## PHASE 1: Backend Infrastructure (1.5 weeks)

This phase creates the NestJS backend. Each task follows TDD: write failing test, implement code, verify test passes.

### Task 1.1: Create NestJS Backend Application
**Objective**: Set up basic NestJS app with database connection

**TDD Approach**:
1. Write test for app startup
2. Create app structure
3. Configure MongoDB

**Tasks**:
- [ ] Create NestJS app: `nx generate @nx/nest:app backend --frontendProject=frontend`
- [ ] Write test: `apps/backend/src/app.spec.ts`
  ```typescript
  describe('App', () => {
    it('should be defined', () => {
      expect(app).toBeDefined();
    });

    it('should listen on port 3000', async () => {
      const app = await NestFactory.create(AppModule);
      await app.listen(3000);
      expect(app.getHttpServer().listening).toBe(true);
    });
  });
  ```
- [ ] Create `AppModule`
- [ ] Create `main.ts` entry point
- [ ] Configure MongoDB connection string via `.env`
- [ ] Write test for MongoDB connection
- [ ] Test app starts successfully

**Acceptance Criteria**:
- ✅ App starts without errors
- ✅ MongoDB connection works
- ✅ Tests pass
- ✅ Environment variables configured

---

### Task 1.2: Create User Module and Service
**Objective**: User authentication and profile management

**TDD Approach**:
1. Write tests for user CRUD
2. Create User entity
3. Implement UserService
4. Write integration tests

**Tasks**:
- [ ] Create `apps/backend/src/users/` module
- [ ] Create User schema: `apps/backend/src/users/schemas/user.schema.ts`
  ```typescript
  export const UserSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    socketId: String,
    createdAt: { type: Date, default: Date.now },
    lastActivityAt: Date
  });
  ```
- [ ] Write tests: `apps/backend/src/users/users.service.spec.ts`
  ```typescript
  describe('UsersService', () => {
    describe('create', () => {
      it('should create a new user', async () => {
        const user = await usersService.create({
          username: 'alice',
          email: 'alice@test.com'
        });
        expect(user.username).toBe('alice');
      });

      it('should reject duplicate username', async () => {
        await usersService.create({ username: 'bob', email: 'bob@test.com' });
        await expect(
          usersService.create({ username: 'bob', email: 'bob2@test.com' })
        ).rejects.toThrow();
      });
    });

    describe('findById', () => {
      it('should find user by ID', async () => {
        const created = await usersService.create({...});
        const found = await usersService.findById(created.id);
        expect(found.username).toBe(created.username);
      });
    });
  });
  ```
- [ ] Implement UserService with CRUD operations
- [ ] Create UserController
- [ ] Run tests

**Acceptance Criteria**:
- ✅ User can be created
- ✅ User can be retrieved
- ✅ User can be updated
- ✅ Unique constraints work
- ✅ All tests pass

---

### Task 1.3: Create Room Module and Service
**Objective**: Room management (create, join, leave)

**TDD Approach**:
1. Write tests for room operations
2. Create Room entity
3. Implement RoomService

**Tasks**:
- [ ] Create `apps/backend/src/rooms/` module
- [ ] Create Room schema
- [ ] Write tests: `apps/backend/src/rooms/rooms.service.spec.ts`
  ```typescript
  describe('RoomsService', () => {
    describe('createRoom', () => {
      it('should create room with unique code', async () => {
        const room = await roomsService.createRoom({
          roomName: 'Test Room',
          createdBy: userId,
          settings: { isPublic: true }
        });
        
        expect(room.roomCode).toBeDefined();
        expect(room.roomName).toBe('Test Room');
        expect(room.members).toHaveLength(1);
      });

      it('should generate unique room codes', async () => {
        const room1 = await roomsService.createRoom({...});
        const room2 = await roomsService.createRoom({...});
        expect(room1.roomCode).not.toBe(room2.roomCode);
      });
    });

    describe('joinRoom', () => {
      it('should add player to room', async () => {
        const room = await roomsService.createRoom({...});
        const updated = await roomsService.joinRoom(room.id, playerId, 'Player2');
        expect(updated.members).toHaveLength(2);
      });

      it('should reject if room full', async () => {
        const room = await roomsService.createRoom({...});
        room.maxPlayers = 1;
        await expect(roomsService.joinRoom(room.id, playerId)).rejects.toThrow();
      });
    });

    describe('leaveRoom', () => {
      it('should remove player from room', async () => {
        const room = await roomsService.createRoom({...});
        const updated = await roomsService.leaveRoom(room.id, creatorId);
        expect(updated.members).toHaveLength(0);
      });

      it('should delete room if empty', async () => {
        const room = await roomsService.createRoom({...});
        await roomsService.leaveRoom(room.id, creatorId);
        const found = await roomsService.findById(room.id);
        expect(found).toBeNull();
      });
    });
  });
  ```
- [ ] Implement RoomService
- [ ] Create RoomController
- [ ] Run tests

**Acceptance Criteria**:
- ✅ Room creation works
- ✅ Room code generation works
- ✅ Join/leave work
- ✅ Max players limit enforced
- ✅ All tests pass

---

### Task 1.4: Create Game Module and Service
**Objective**: Game creation, state management, move execution

**TDD Approach**:
1. Write tests for game operations
2. Create Game entity
3. Implement GameService

**Tasks**:
- [ ] Create `apps/backend/src/games/` module
- [ ] Create Game schema (mirror GameContext)
- [ ] Write tests: `apps/backend/src/games/games.service.spec.ts`
  ```typescript
  describe('GamesService', () => {
    describe('createGame', () => {
      it('should create game with 2 players', async () => {
        const players = [
          { id: '1', name: 'Alice', color: 'red' },
          { id: '2', name: 'Bob', color: 'blue' }
        ];
        
        const game = await gamesService.createGame(roomId, players);
        
        expect(game.gameState.players).toHaveLength(2);
        expect(game.gameState.playerTurn).toBeDefined();
        expect(game.gameState.topCard).toBeNull();
        expect(game.gameState.deck.length).toBe(40); // 52 - 7*2 - 4
      });

      it('should set up game state correctly', async () => {
        const game = await gamesService.createGame(roomId, players);
        
        expect(game.gameState.game).toEqual([]);
        expect(game.gameState.allCards.length).toBe(52);
        expect(game.gameState.players[0].inHand.length).toBe(7);
      });
    });

    describe('validateMove', () => {
      it('should reject move when not player turn', async () => {
        const game = await gamesService.createGame(roomId, players);
        const wrongPlayer = players[1];
        const card = game.gameState.players[0].inHand[0];
        
        const result = await gamesService.validateMove(game.id, wrongPlayer.id, card);
        
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('NOT_YOUR_TURN');
      });

      it('should reject move with card not in hand', async () => {
        const game = await gamesService.createGame(roomId, players);
        const player = players[0];
        const unknownCard = createCard(CardValue.Eight, CardColor.Diamonds);
        
        const result = await gamesService.validateMove(game.id, player.id, unknownCard);
        
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('CARD_NOT_IN_HAND');
      });

      it('should reject illegal move', async () => {
        const game = await gamesService.createGame(roomId, players);
        const player = players[0];
        const illegalCard = createIllegalCard(game.gameState.topCard);
        game.gameState.players[0].inHand = [illegalCard];
        
        const result = await gamesService.validateMove(game.id, player.id, illegalCard);
        
        expect(result.isValid).toBe(false);
        expect(result.error).toBe('ILLEGAL_MOVE');
      });

      it('should accept valid move', async () => {
        const game = await gamesService.createGame(roomId, players);
        const player = players[0];
        const validCard = game.gameState.players[0].inHand[0];
        
        const result = await gamesService.validateMove(game.id, player.id, validCard);
        
        expect(result.isValid).toBe(true);
      });
    });

    describe('applyMove', () => {
      it('should execute valid move and update state', async () => {
        const game = await gamesService.createGame(roomId, players);
        const player = game.gameState.players[0];
        const card = player.inHand[0];
        
        const result = await gamesService.applyMove(game.id, player.id, card);
        
        expect(result.gameState.topCard).toEqual(card);
        expect(result.gameState.game).toContain(card);
        expect(result.gameState.players[0].inHand).not.toContain(card);
      });

      it('should advance turn after move', async () => {
        const game = await gamesService.createGame(roomId, players);
        const firstPlayer = game.gameState.players[0];
        const secondPlayer = game.gameState.players[1];
        
        const result = await gamesService.applyMove(game.id, firstPlayer.id, card);
        
        expect(result.gameState.playerTurn).toBe(secondPlayer.id);
      });

      it('should return error for invalid move', async () => {
        const result = await gamesService.applyMove(game.id, wrongPlayer.id, card);
        expect(result.error).toBeDefined();
      });

      it('should persist to database', async () => {
        const result = await gamesService.applyMove(game.id, player.id, card);
        const saved = await gamesService.getGameState(game.id);
        expect(saved.topCard).toEqual(card);
      });
    });

    describe('getGameState', () => {
      it('should retrieve game state', async () => {
        const game = await gamesService.createGame(roomId, players);
        const state = await gamesService.getGameState(game.id);
        expect(state).toEqual(game.gameState);
      });
    });

    describe('hasWinner', () => {
      it('should detect when player has no cards', () => {
        const gameState = { ...initialGameContext };
        gameState.players[0].inHand = [];
        
        expect(gamesService.hasWinner(gameState)).toBe(true);
      });

      it('should return false when all players have cards', () => {
        const gameState = { ...initialGameContext };
        gameState.players[0].inHand = [createMockCard()];
        gameState.players[1].inHand = [createMockCard()];
        
        expect(gamesService.hasWinner(gameState)).toBe(false);
      });
    });
  });
  ```
- [ ] Import `validatePlayCard` and `executePlayCard` from `@game-rules`
- [ ] Implement GameService using shared rules
- [ ] Run tests

**Acceptance Criteria**:
- ✅ Game creation works
- ✅ Move validation works (using shared rules)
- ✅ Move execution works (using shared rules)
- ✅ Game state persists
- ✅ Winner detection works
- ✅ All tests pass

---

### Task 1.5: Create Game Move Repository
**Objective**: Store and retrieve game moves for history/replay

**TDD Approach**:
1. Write tests for move storage
2. Create Move entity
3. Implement MoveRepository

**Tasks**:
- [ ] Create Move schema
- [ ] Write tests: `apps/backend/src/games/move.repository.spec.ts`
  ```typescript
  describe('MoveRepository', () => {
    describe('create', () => {
      it('should save move to database', async () => {
        const move = {
          gameId,
          playerId,
          action: 'play_card',
          payload: { card },
          timestamp: new Date()
        };
        
        const saved = await moveRepository.create(move);
        
        expect(saved.id).toBeDefined();
        expect(saved.gameId).toBe(gameId);
      });
    });

    describe('findByGameId', () => {
      it('should retrieve all moves for a game', async () => {
        await moveRepository.create({ gameId, playerId, action: 'play_card', ... });
        await moveRepository.create({ gameId, playerId, action: 'draw_card', ... });
        
        const moves = await moveRepository.findByGameId(gameId);
        
        expect(moves).toHaveLength(2);
      });

      it('should return in chronological order', async () => {
        const move1 = await moveRepository.create({ gameId, ... });
        const move2 = await moveRepository.create({ gameId, ... });
        
        const moves = await moveRepository.findByGameId(gameId);
        
        expect(moves[0].timestamp).toBeLessThanOrEqual(moves[1].timestamp);
      });
    });
  });
  ```
- [ ] Create MoveRepository with find/create operations
- [ ] Run tests

**Acceptance Criteria**:
- ✅ Moves saved to database
- ✅ Moves retrieved in order
- ✅ Move history accessible
- ✅ All tests pass

---

### Task 1.6: Create Game State Service
**Objective**: Handle game state snapshots and recovery

**TDD Approach**:
1. Write tests for state snapshots
2. Implement GameStateService
3. Test recovery

**Tasks**:
- [ ] Create GameStateService
- [ ] Write tests: `apps/backend/src/games/game-state.service.spec.ts`
  ```typescript
  describe('GameStateService', () => {
    describe('saveSnapshot', () => {
      it('should save game state snapshot', async () => {
        const snapshot = await gameStateService.saveSnapshot(gameId, gameState, moveNumber);
        
        expect(snapshot.gameId).toBe(gameId);
        expect(snapshot.moveNumber).toBe(moveNumber);
      });
    });

    describe('restoreState', () => {
      it('should restore state from snapshot', async () => {
        const saved = await gameStateService.saveSnapshot(gameId, originalState, 5);
        const restored = await gameStateService.restoreState(gameId, 5);
        
        expect(restored).toEqual(originalState);
      });
    });

    describe('getStateAtMove', () => {
      it('should get state before specific move', async () => {
        await gameStateService.saveSnapshot(gameId, state1, 1);
        await gameStateService.saveSnapshot(gameId, state2, 2);
        
        const state = await gameStateService.getStateAtMove(gameId, 1);
        
        expect(state).toEqual(state1);
      });
    });
  });
  ```
- [ ] Implement GameStateService
- [ ] Run tests

**Acceptance Criteria**:
- ✅ Snapshots saved correctly
- ✅ States can be restored
- ✅ Point-in-time recovery works
- ✅ All tests pass

---

### Task 1.7: Create Authentication Module (JWT)
**Objective**: User authentication and token validation

**TDD Approach**:
1. Write tests for JWT generation/validation
2. Implement AuthService
3. Create JWT strategy

**Tasks**:
- [ ] Create `apps/backend/src/auth/` module
- [ ] Write tests: `apps/backend/src/auth/auth.service.spec.ts`
  ```typescript
  describe('AuthService', () => {
    describe('generateToken', () => {
      it('should generate JWT', () => {
        const token = authService.generateToken({ userId: '123' });
        expect(token).toBeDefined();
      });

      it('should encode user ID in token', () => {
        const token = authService.generateToken({ userId: '123' });
        const decoded = jwt.decode(token);
        expect(decoded.userId).toBe('123');
      });
    });

    describe('validateToken', () => {
      it('should validate correct token', () => {
        const token = authService.generateToken({ userId: '123' });
        const decoded = authService.validateToken(token);
        expect(decoded.userId).toBe('123');
      });

      it('should reject invalid token', () => {
        expect(() => authService.validateToken('invalid')).toThrow();
      });

      it('should reject expired token', () => {
        // Create token with very short expiry
        // Wait for expiry
        // Expect validation to fail
      });
    });
  });
  ```
- [ ] Implement AuthService with JWT
- [ ] Create JWT strategy for Passport
- [ ] Run tests

**Acceptance Criteria**:
- ✅ Tokens generated correctly
- ✅ Tokens validated correctly
- ✅ Expiry enforced
- ✅ All tests pass

---

### Task 1.8: Set Up Test Database and Fixtures
**Objective**: Configure test MongoDB and mock data

**TDD Approach**:
1. Create fixtures for tests
2. Set up test database
3. Verify all tests use fixtures

**Tasks**:
- [ ] Create `apps/backend/test/fixtures/`
- [ ] Create player fixtures: `test/fixtures/player.fixtures.ts`
  ```typescript
  export function createMockPlayer(overrides?: Partial<Player>): Player {
    return {
      id: uuid(),
      name: 'Test Player',
      color: 'red',
      inHand: [],
      ...overrides
    };
  }

  export function createMockPlayers(count: number): Player[] {
    return Array.from({ length: count }, (_, i) => 
      createMockPlayer({ name: `Player ${i + 1}` })
    );
  }
  ```
- [ ] Create card fixtures
- [ ] Create game fixtures
- [ ] Set up test database connection
- [ ] Run all tests with test database

**Acceptance Criteria**:
- ✅ Fixtures available for all entities
- ✅ Tests use fixtures consistently
- ✅ Test database isolated from dev
- ✅ All tests pass

---

### Task 1.9: Set Up API Documentation (Swagger)
**Objective**: Document REST API endpoints

**TDD Approach**:
1. Write endpoints (with tests)
2. Add Swagger decorators
3. Generate docs

**Tasks**:
- [ ] Install Swagger: `npm install @nestjs/swagger swagger-ui-express`
- [ ] Create basic REST endpoints:
  - `POST /auth/register` - Create user
  - `POST /auth/login` - Get JWT token
  - `POST /rooms` - Create room
  - `GET /rooms/:id` - Get room
  - `POST /rooms/:id/join` - Join room
  - `POST /games/:id/move` - Apply move
  - `GET /games/:id` - Get game state
- [ ] Add Swagger decorators
- [ ] Test endpoints work
- [ ] Access Swagger UI at `/api-docs`

**Acceptance Criteria**:
- ✅ All endpoints documented
- ✅ Swagger UI accessible
- ✅ Endpoints match design
- ✅ All tests pass

---

### Task 1.10: Create .env Configuration
**Objective**: Set up environment variables

**TDD Approach**:
1. Document required variables
2. Create .env.example
3. Test configuration loads correctly

**Tasks**:
- [ ] Create `.env.example`:
  ```
  NODE_ENV=development
  PORT=3000
  
  # Database
  MONGODB_URI=mongodb://localhost:27017/itsraining
  
  # JWT
  JWT_SECRET=your-secret-key-here
  JWT_EXPIRY=24h
  
  # Socket.IO
  SOCKET_IO_PORT=3001
  CORS_ORIGIN=http://localhost:3000
  
  # Redis (optional)
  REDIS_URL=redis://localhost:6379
  ```
- [ ] Create `.env` (copy of .example) for local dev
- [ ] Create `.env.test` for test environment
- [ ] Write test for configuration loading
- [ ] Verify all services access correct config

**Acceptance Criteria**:
- ✅ .env files created
- ✅ Configuration loads correctly
- ✅ Secrets not committed to repo
- ✅ Environment-specific configs work

---

## Summary: Phase 1 Completion

After Phase 1, you should have:
- ✅ NestJS backend running
- ✅ MongoDB connected
- ✅ User, Room, Game services implemented
- ✅ Move validation using shared rules
- ✅ Game state persistence
- ✅ Move history tracking
- ✅ JWT authentication
- ✅ 200+ passing tests
- ✅ Ready for Phase 2 (WebSocket)

**Estimated Time**: 8-10 days

---

## PHASE 2-7 Task Breakdown

Due to length, I'll provide the structure. Phases 2-7 follow the same TDD pattern:

### PHASE 2: WebSocket Layer Tasks
- Task 2.1: Create GameGateway entry point
- Task 2.2: Implement connection/disconnection handlers
- Task 2.3: Implement room events (create, join, leave)
- Task 2.4: Implement game events (start, play_card, draw_card)
- Task 2.5: Implement state broadcast
- Task 2.6: Create RoomManager service
- Task 2.7: Create PlayerManager service
- Task 2.8: Create Socket.IO integration tests
- Task 2.9: Test with multiple clients

### PHASE 3: Frontend Context Tasks
- Task 3.1: Create MultiplayerContext
- Task 3.2: Create useMultiplayer hook
- Task 3.3: Create useRoom hook
- Task 3.4: Create useGameActions hook
- Task 3.5: Implement socket connection logic
- Task 3.6: Implement optimistic updates
- Task 3.7: Implement reconnection logic
- Task 3.8: Create hook tests
- Task 3.9: Integrate with XState machine

### PHASE 4: UI Components Tasks
- Task 4.1: Create RoomLobby component
- Task 4.2: Create CreateRoomModal
- Task 4.3: Create JoinRoomModal
- Task 4.4: Create PlayerStatusIndicator
- Task 4.5: Create GameQueuePosition
- Task 4.6: Create ReconnectBanner
- Task 4.7: Create NetworkStatus
- Task 4.8: Create component tests
- Task 4.9: Create Storybook stories

### PHASE 5: Queue System Tasks
- Task 5.1: Create RoomQueueService
- Task 5.2: Implement queue addition
- Task 5.3: Implement queue position tracking
- Task 5.4: Implement auto-promotion
- Task 5.5: Implement estimated wait time
- Task 5.6: Create queue UI components
- Task 5.7: Create integration tests
- Task 5.8: Test multi-game scenario

### PHASE 6: Reconnection Tasks
- Task 6.1: Implement grace period logic
- Task 6.2: Implement player status tracking
- Task 6.3: Implement reconnection handler
- Task 6.4: Implement state restoration
- Task 6.5: Implement timeout management
- Task 6.6: Test disconnection scenarios
- Task 6.7: Test rapid disconnect/reconnect
- Task 6.8: Create ReconnectBanner UI

### PHASE 7: Testing & Polish Tasks
- Task 7.1: Create E2E tests (basic flow)
- Task 7.2: Create E2E tests (queue scenario)
- Task 7.3: Create E2E tests (reconnection)
- Task 7.4: Performance testing
- Task 7.5: Load testing
- Task 7.6: Security audit
- Task 7.7: Create deployment guide
- Task 7.8: Final documentation

---

## How to Use This Breakdown

1. **Start with Phase 0, Task 0.1**
2. **For each task**:
   - Read the task description
   - Write the test FIRST (copy the template)
   - Watch test FAIL
   - Implement code to make test PASS
   - Run tests to verify
   - Move to next task

3. **After each phase**:
   - Run full test suite
   - Check code coverage
   - Review for any issues
   - Get PR approval
   - Merge to main

4. **When stuck**:
   - Review the related design doc
   - Check test examples
   - Look at similar tasks in same phase
   - Ask for clarification

---

## Testing Commands

```bash
# Run all tests
npm test

# Run tests for specific module
npm test -- --testPathPattern=game-rules

# Run tests with coverage
npm test -- --coverage

# Run tests in watch mode
npm test -- --watch

# Run specific test file
npm test -- packages/game-rules/src/rules/__tests__/card-rules.test.ts

# Test backend only
nx test backend

# Test frontend only
nx test frontend

# Check coverage
nx test game-rules -- --coverage
```

---

## Git Workflow per Task

```bash
# Create branch
git checkout -b feature/phase-0-task-0-1

# Make changes
# Write test
# Implement code
# Run tests

# Commit
git add .
git commit -m "feat: create game-rules package structure

- Create packages/game-rules with proper exports
- Write test for package imports
- Add tsconfig and path aliases
- Tests passing: 2/2"

# Push and PR
git push origin feature/phase-0-task-0-1
# Create PR, wait for review and merge
```

This gives you clear, actionable tasks with TDD approach throughout!
