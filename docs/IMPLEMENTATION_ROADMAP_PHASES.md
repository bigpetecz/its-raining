# Multiplayer Implementation Roadmap - Phase Breakdown

## Overview

This roadmap breaks down multiplayer implementation into distinct phases, each with clear objectives, success criteria, and testing approach (TDD-first). Each phase builds on the previous one.

---

## PHASE 0: Foundation & Setup (1 week)

**Goal**: Prepare project structure and establish shared game logic package

### Why Start Here?
- Without shared logic, frontend and backend will have inconsistent game rules
- Nx monorepo makes this setup straightforward
- Prevents code duplication
- Foundation for TDD approach

### What Gets Done
1. Create `@game-rules` shared package
2. Extract and refactor frontend game logic
3. Set up testing infrastructure for shared package
4. Prepare backend project structure
5. Document APIs and contracts

### Success Criteria
- ✅ Shared package created and published internally
- ✅ All game rules (card validation, penalties, etc.) in shared package
- ✅ Frontend tests pass using shared package
- ✅ Backend and frontend can import from `@game-rules`
- ✅ Types are consistent across codebase

### Testing Focus (TDD)
```typescript
// Test suite organization
packages/game-rules/
├── src/rules/__tests__/
│   ├── card-rules.test.ts      # isValidMove, isSpecialCard
│   ├── penalty-rules.test.ts   # Draw penalty stacking
│   ├── turn-rules.test.ts      # Turn advancement
│   └── game-rules.test.ts      # Win conditions
├── src/validators/__tests__/
│   └── move-validator.test.ts  # Validation logic
└── src/actions/__tests__/
    └── card-actions.test.ts    # State transitions

// Write tests FIRST, then refactor code
```

### Deliverables
- `packages/game-rules/` with complete exports
- `packages/game-rules/package.json` with types
- Updated `apps/frontend/` to use shared package
- Test suite with 100% coverage of game rules
- ARCHITECTURE.md documenting shared package API

---

## PHASE 1: Backend Infrastructure (1.5 weeks)

**Goal**: Build core NestJS backend with database and basic services

### Why This Phase?
- Backend is the source of truth
- Solid foundation prevents rework later
- Can test services independently before integrating frontend
- TDD ensures all validation logic is tested

### What Gets Done
1. Set up NestJS application
2. Configure MongoDB connection
3. Create data models (Game, Room, User, Move)
4. Implement core services (GameService, RoomService, UserService)
5. Create database repositories
6. Add comprehensive test suite

### Success Criteria
- ✅ NestJS app runs and connects to MongoDB
- ✅ All services have unit tests
- ✅ Game state can be created, read, updated
- ✅ Move validation works (using shared package)
- ✅ Move execution works (using shared package)
- ✅ Database schema matches design
- ✅ Test coverage > 80%

### Testing Focus (TDD)
```typescript
// Test FIRST approach
describe('GameService', () => {
  describe('createGame', () => {
    it('should create game with correct initial state', async () => {
      // ARRANGE
      const players = createMockPlayers(2);
      
      // ACT
      const game = await gameService.createGame(players);
      
      // ASSERT
      expect(game.gameState.playerTurn).toBeDefined();
      expect(game.gameState.players).toHaveLength(2);
      expect(game.gameState.deck).toHaveLength(40); // 52 - 7*2 - 4
    });
  });

  describe('applyMove', () => {
    it('should reject move when not player\'s turn', async () => {
      const game = await gameService.createGame(players);
      const result = await gameService.applyMove(
        game.id,
        wrongPlayer.id,
        validCard
      );
      
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('NOT_YOUR_TURN');
    });

    it('should reject move with card not in hand', async () => {
      // Similar structure...
    });

    it('should accept valid move and update state', async () => {
      // Similar structure...
    });
  });
});
```

### Deliverables
- `apps/backend/` NestJS application
- Database models and migrations
- Service implementations
- Repository layer
- Comprehensive test suite
- `.env.example` with MongoDB connection config

---

## PHASE 2: WebSocket Layer (1.5 weeks)

**Goal**: Implement real-time communication between frontend and backend

### Why This Phase?
- Bridges backend services and frontend UI
- Handles connection/disconnection gracefully
- Foundation for multiplayer coordination
- TDD ensures all socket events are tested

### What Gets Done
1. Create GameGateway (WebSocket entry point)
2. Implement connection/disconnection handlers
3. Create socket event handlers (join_room, start_game, play_card, etc.)
4. Implement player manager and room manager
5. Add socket.io testing utilities
6. Create integration tests

### Success Criteria
- ✅ Clients can connect/disconnect
- ✅ Room creation works
- ✅ Room joining works
- ✅ Game moves are processed
- ✅ State updates broadcast to all clients
- ✅ Error handling works
- ✅ Integration tests pass (2+ players)

### Testing Focus (TDD)
```typescript
// Use Socket.IO test client
import { io } from 'socket.io-client';

describe('GameGateway', () => {
  let socket: Socket;
  let server: INestApplication;

  beforeAll(async () => {
    server = await app.listen(3000);
  });

  beforeEach(async () => {
    socket = io('http://localhost:3000/game');
  });

  describe('connection', () => {
    it('should connect successfully', (done) => {
      socket.on('connect', () => {
        expect(socket.connected).toBe(true);
        done();
      });
    });
  });

  describe('create_room', () => {
    it('should create room and emit room_created', (done) => {
      socket.emit('create_room', {
        roomName: 'Test Room',
        username: 'Player1',
        color: 'red'
      });

      socket.on('room_created', (data) => {
        expect(data.roomId).toBeDefined();
        expect(data.roomCode).toBeDefined();
        expect(data.members).toHaveLength(1);
        done();
      });
    });
  });

  describe('start_game', () => {
    it('should start game with 2 players', (done) => {
      // Setup 2 players in room
      // Emit start_game
      // Verify game_started event
    });
  });

  describe('play_card', () => {
    it('should broadcast game_state_updated to all players', (done) => {
      // Setup game
      // Emit play_card
      // Verify other clients receive update
    });
  });
});
```

### Deliverables
- `apps/backend/src/websocket/` module
- GameGateway implementation
- RoomManager and PlayerManager services
- Socket.IO integration tests
- Event handler implementations

---

## PHASE 3: Frontend Multiplayer Context (1.5 weeks)

**Goal**: Create React context/hooks for multiplayer game state management

### Why This Phase?
- Bridges frontend UI and backend socket connection
- Manages optimistic updates
- Handles reconnection and state sync
- TDD ensures proper state management

### What Gets Done
1. Create MultiplayerContext (or Redux/Zustand store)
2. Implement socket connection logic
3. Create hooks for room management (createRoom, joinRoom, leaveRoom)
4. Create hooks for game actions (playCard, drawCard, selectColor)
5. Implement optimistic update logic
6. Add reconnection handling
7. Add comprehensive tests

### Success Criteria
- ✅ Can create and join rooms
- ✅ Can start game
- ✅ Can play cards (with optimistic updates)
- ✅ Can rejoin on disconnect
- ✅ State syncs with backend
- ✅ Hook tests pass
- ✅ Integration with XState machine works

### Testing Focus (TDD)
```typescript
// Test hooks with mock socket
import { renderHook, act, waitFor } from '@testing-library/react';

describe('useMultiplayer', () => {
  let mockSocket: jest.Mocked<Socket>;

  beforeEach(() => {
    mockSocket = createMockSocket();
  });

  describe('createRoom', () => {
    it('should create room and return room data', async () => {
      const { result } = renderHook(() => useMultiplayer({ socket: mockSocket }));

      act(() => {
        result.current.createRoom('Test Room', 'Player1', 'red');
      });

      await waitFor(() => {
        expect(result.current.currentRoom).toBeDefined();
        expect(result.current.currentRoom?.roomName).toBe('Test Room');
      });
    });
  });

  describe('playCard', () => {
    it('should optimistically update state', async () => {
      const { result } = renderHook(() => useMultiplayer({ socket: mockSocket }));
      // Setup game state
      
      act(() => {
        result.current.playCard(mockCard);
      });

      // Should immediately show card in game pile
      expect(result.current.gameState.game).toContain(mockCard);
    });

    it('should revert on move rejection', async () => {
      // Emit play_card
      // Receive move_rejected
      // Verify state reverts
    });
  });

  describe('reconnection', () => {
    it('should restore full state on reconnect', async () => {
      // Simulate disconnect
      // Simulate reconnect
      // Verify state matches server state
    });
  });
});
```

### Deliverables
- `apps/frontend/src/context/MultiplayerContext.tsx`
- `apps/frontend/src/hooks/useMultiplayer.ts`
- `apps/frontend/src/hooks/useRoom.ts`
- `apps/frontend/src/hooks/useGameActions.ts`
- Comprehensive hook tests
- Mock socket utilities

---

## PHASE 4: UI Components (2 weeks)

**Goal**: Build React components for multiplayer features

### Why This Phase?
- Converts backend/context logic into user-facing features
- TDD ensures components work correctly with different states
- Can be developed in parallel with Phase 3

### What Gets Done
1. Create RoomLobby component
2. Create CreateRoomModal
3. Create JoinRoomModal
4. Create PlayerStatusIndicator
5. Create GameQueuePosition
6. Create ReconnectBanner
7. Create NetworkStatus indicator
8. Integrate with existing GameUI
9. Add comprehensive component tests

### Success Criteria
- ✅ All components render correctly
- ✅ Room creation works end-to-end
- ✅ Room joining works end-to-end
- ✅ Status indicators show correct info
- ✅ Reconnection flow works
- ✅ Component tests pass (React Testing Library)
- ✅ Storybook stories created for each component

### Testing Focus (TDD)
```typescript
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

describe('RoomLobby', () => {
  it('should display room name and members', () => {
    const mockRoom = {
      roomName: 'Test Room',
      members: [{ id: '1', username: 'Player1' }]
    };

    render(<RoomLobby room={mockRoom} />);

    expect(screen.getByText('Test Room')).toBeInTheDocument();
    expect(screen.getByText('Player1')).toBeInTheDocument();
  });

  it('should show start button for room creator', () => {
    const mockRoom = createMockRoom({ createdBy: currentUserId });
    
    render(<RoomLobby room={mockRoom} isCreator={true} />);
    
    expect(screen.getByRole('button', { name: /start game/i })).toBeInTheDocument();
  });

  it('should disable start button if only 1 player', () => {
    const mockRoom = createMockRoom({ members: [{ id: '1', username: 'P1' }] });
    
    render(<RoomLobby room={mockRoom} isCreator={true} />);
    
    const startButton = screen.getByRole('button', { name: /start game/i });
    expect(startButton).toBeDisabled();
  });
});

describe('ReconnectBanner', () => {
  it('should show when reconnecting', () => {
    render(<ReconnectBanner status="reconnecting" />);
    expect(screen.getByText(/reconnecting/i)).toBeInTheDocument();
  });

  it('should hide when connected', () => {
    const { rerender } = render(<ReconnectBanner status="connected" />);
    expect(screen.queryByText(/reconnecting/i)).not.toBeInTheDocument();
    
    rerender(<ReconnectBanner status="connected" />);
    expect(screen.queryByText(/reconnecting/i)).not.toBeInTheDocument();
  });
});
```

### Deliverables
- `apps/frontend/src/components/multiplayer/`
  - `RoomLobby.tsx`
  - `CreateRoomModal.tsx`
  - `JoinRoomModal.tsx`
  - `PlayerStatusIndicator.tsx`
  - `GameQueuePosition.tsx`
  - `ReconnectBanner.tsx`
  - `NetworkStatus.tsx`
- Storybook stories for each
- Comprehensive component tests

---

## PHASE 5: Game Queue System (1 week)

**Goal**: Implement waiting queue and next game flow

### Why This Phase?
- Enables joining mid-game
- Manages player transitions between games
- TDD ensures queue logic is correct

### What Gets Done
1. Create QueueManager service (backend)
2. Implement auto-promotion logic
3. Add queue position tracking
4. Create estimated wait time calculation
5. Implement next game initialization
6. Create queue UI components
7. Add comprehensive tests

### Success Criteria
- ✅ Players can join while game in progress
- ✅ Players move to waiting queue
- ✅ Queue position updates broadcast
- ✅ Auto-promote to next game works
- ✅ Estimated wait time calculated correctly
- ✅ Queue UI shows correct state
- ✅ Integration tests (3+ players, multiple games)

### Testing Focus (TDD)
```typescript
describe('RoomQueueService', () => {
  describe('addToWaitingQueue', () => {
    it('should add player to queue', () => {
      const queue = service.addToWaitingQueue(roomId, player);
      expect(queue).toContain(player);
    });

    it('should maintain order', () => {
      service.addToWaitingQueue(roomId, player1);
      service.addToWaitingQueue(roomId, player2);
      
      const queue = service.getWaitingQueue(roomId);
      expect(queue[0]).toBe(player1);
      expect(queue[1]).toBe(player2);
    });
  });

  describe('promoteWaitingPlayers', () => {
    it('should promote all waiting players to next game', async () => {
      // Setup 3 players in queue
      const newGame = await service.createNextGame(roomId);
      
      expect(newGame.players).toHaveLength(3);
      expect(service.getWaitingQueue(roomId)).toHaveLength(0);
    });
  });

  describe('getQueuePosition', () => {
    it('should return correct position', () => {
      service.addToWaitingQueue(roomId, player1);
      service.addToWaitingQueue(roomId, player2);
      
      expect(service.getQueuePosition(roomId, player1.id)).toBe(1);
      expect(service.getQueuePosition(roomId, player2.id)).toBe(2);
    });
  });
});
```

### Deliverables
- `apps/backend/src/queue/` module
- RoomQueueService implementation
- Queue promotion logic
- Queue UI components
- Queue integration tests

---

## PHASE 6: Reconnection & State Recovery (1.5 weeks)

**Goal**: Handle disconnection gracefully and restore game state

### Why This Phase?
- Critical for UX in unreliable networks
- TDD ensures all edge cases handled
- Grace period logic is complex and error-prone

### What Gets Done
1. Implement grace period logic
2. Create reconnection handler
3. Implement state restoration
4. Add timeout management
5. Create disconnection tests
6. Add network simulation tests
7. Update UI for disconnection states

### Success Criteria
- ✅ Players marked disconnected after socket loss
- ✅ 15-second grace period works
- ✅ Reconnect within grace period works
- ✅ Auto-remove after grace period
- ✅ Full state sent on reconnect
- ✅ UI shows connection status
- ✅ Edge cases tested (rapid disconnect/reconnect, etc.)

### Testing Focus (TDD)
```typescript
describe('PlayerManager - Disconnection', () => {
  describe('grace period', () => {
    it('should mark player disconnected on socket disconnect', () => {
      const player = playerManager.registerPlayer(userId, socketId);
      socket.emit('disconnect');
      
      expect(playerManager.getPlayerStatus(userId)).toBe('disconnected');
    });

    it('should remove player after grace period expires', async () => {
      socket.emit('disconnect');
      
      jest.advanceTimersByTime(GRACE_PERIOD_MS + 1000);
      
      expect(playerManager.getPlayer(userId)).toBeNull();
    });

    it('should cancel removal on reconnect', async () => {
      socket.emit('disconnect');
      jest.advanceTimersByTime(GRACE_PERIOD_MS / 2);
      
      socket.emit('reconnect');
      jest.advanceTimersByTime(GRACE_PERIOD_MS);
      
      expect(playerManager.getPlayer(userId)).toBeDefined();
    });
  });

  describe('reconnection', () => {
    it('should restore socket mapping', () => {
      const oldSocketId = socket.id;
      socket.emit('disconnect');
      
      const newSocket = createMockSocket();
      socket.emit('reconnect', newSocket.id);
      
      expect(playerManager.getPlayerSocket(userId)).toBe(newSocket.id);
    });

    it('should send full game state on reconnect', (done) => {
      socket.emit('disconnect');
      const newSocket = createMockSocket();
      
      gateway.handleReconnect(newSocket, { userId, roomId, gameId });
      
      newSocket.on('game_state', (state) => {
        expect(state).toEqual(expectedGameState);
        done();
      });
    });
  });
});
```

### Deliverables
- Updated GameGateway with disconnection handlers
- PlayerManager grace period logic
- State restoration logic
- Reconnection UI components
- Edge case tests

---

## PHASE 7: Testing & Polish (1.5 weeks)

**Goal**: E2E testing, performance optimization, documentation

### Why This Phase?
- Ensures full flow works (not just unit tests)
- Identifies performance bottlenecks
- Creates documentation for deployment

### What Gets Done
1. Create E2E tests (Playwright)
2. Performance testing and optimization
3. Security audit
4. Network stress testing
5. Create deployment guide
6. Document API
7. Load testing

### Success Criteria
- ✅ E2E tests cover all main flows
- ✅ 2+ concurrent games work
- ✅ 4+ players per room work
- ✅ Performance acceptable (< 100ms move latency)
- ✅ Security checks pass
- ✅ Documentation complete
- ✅ Ready for production deployment

### Testing Focus (TDD)
```typescript
// E2E tests with Playwright
import { test, expect } from '@playwright/test';

test.describe('Multiplayer Game Flow', () => {
  test('should complete full game with 2 players', async ({ browser }) => {
    // Browser 1: Player A creates room
    const context1 = await browser.newContext();
    const page1 = await context1.newPage();
    await page1.goto('http://localhost:3000');
    
    const roomCode = await createRoom(page1, 'Player A', 'red');
    
    // Browser 2: Player B joins room
    const context2 = await browser.newContext();
    const page2 = await context2.newPage();
    await page2.goto('http://localhost:3000');
    
    await joinRoom(page2, roomCode, 'Player B', 'blue');
    
    // Verify both see each other
    await expect(page1.locator('text=Player B')).toBeVisible();
    await expect(page2.locator('text=Player A')).toBeVisible();
    
    // Player A starts game
    await startGame(page1);
    
    // Both receive game started
    await expect(page1.locator('text=Game started')).toBeVisible();
    await expect(page2.locator('text=Game started')).toBeVisible();
    
    // Play some cards
    await playValidCard(page1);
    await expect(page2.locator('text=Player A played')).toBeVisible();
    
    // Play until someone wins
    // ... continue game flow
  });

  test('should handle disconnection and reconnection', async ({ browser }) => {
    // Create game with 2 players
    // Disconnect player 1
    // Verify player 2 sees disconnection
    // Reconnect player 1
    // Verify game resumes
  });
});
```

### Deliverables
- E2E test suite
- Performance benchmarks
- Load testing report
- Security audit checklist
- Deployment guide
- API documentation

---

## Timeline Summary

```
Phase 0: Foundation & Setup       [████░░░░░░░░░░░] 1 week
Phase 1: Backend Infrastructure  [████████░░░░░░░] 1.5 weeks
Phase 2: WebSocket Layer         [████████░░░░░░░] 1.5 weeks
Phase 3: Frontend Context        [████████░░░░░░░] 1.5 weeks
Phase 4: UI Components           [████████████░░░] 2 weeks
Phase 5: Queue System            [████░░░░░░░░░░░] 1 week
Phase 6: Reconnection            [████████░░░░░░░] 1.5 weeks
Phase 7: Testing & Polish        [████████░░░░░░░] 1.5 weeks

Total: ~11 weeks (3 months)
```

---

## Key Principles Across All Phases

### TDD Approach
1. **Write Test First** - Define expected behavior in test
2. **Make It Fail** - Ensure test fails before implementation
3. **Implement** - Write minimal code to pass test
4. **Refactor** - Improve code while tests stay green
5. **Repeat** - For each piece of functionality

### Code Organization
- Each phase produces working, tested code
- Phases can be reviewed independently
- Easy to pause/resume development
- Clear success criteria

### Testing Pyramid
```
         ▲
        /│\
       / │ \    E2E Tests (Phase 7)
      /  │  \   Integration Tests (All Phases)
     /   │   \  Unit Tests (All Phases)
    /____│____\
```

### Git Strategy
```
main (stable)
├── phase-0-foundation (merged to main)
├── phase-1-backend (merged to main)
├── phase-2-websocket (merged to main)
├── phase-3-frontend-context (merged to main)
├── phase-4-ui-components (merged to main)
├── phase-5-queue-system (merged to main)
├── phase-6-reconnection (merged to main)
└── phase-7-testing-polish (merged to main)

Each phase = feature branch → PR → review → merge
```

---

## Success Metrics

After each phase:
- ✅ All tests pass (unit + integration)
- ✅ Code coverage > 80%
- ✅ No TypeScript errors
- ✅ No ESLint warnings
- ✅ PR reviewed and approved
- ✅ Documentation updated
- ✅ Deployable to staging

Final deliverable (end of Phase 7):
- ✅ Production-ready multiplayer game
- ✅ 100+ E2E tests
- ✅ Complete test coverage
- ✅ Performance benchmarks met
- ✅ Security audit passed
- ✅ Comprehensive documentation
- ✅ Deployment guide
