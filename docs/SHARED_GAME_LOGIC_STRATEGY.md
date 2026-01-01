# Reusing XState & Game Rules on Backend - Implementation Strategy

## Overview

Your frontend has sophisticated game logic in XState with well-tested game rules. The key challenge is **reusing this logic on the backend while maintaining a single source of truth for game rules**.

### Current Frontend Structure
```
src/
├── state/
│   ├── index.ts                 # XState machine definition
│   ├── context.ts               # GameContext type & initial state
│   ├── actions/
│   │   ├── cardActions.ts       # PLAY_CARD, DRAW_CARD logic
│   │   ├── turnActions.ts       # PROCESS_TURN, SELECT_COLOR logic
│   │   ├── gameStart.ts         # START_GAME logic
│   │   └── resetWin.ts          # Game win/reset logic
│   ├── guards/
│   │   ├── cardValidation.ts    # Move validation guard
│   │   └── gameValidation.ts    # Win condition guard
│   └── helpers/
│       ├── turnHelpers.ts       # Turn advancement logic
│       ├── penaltyHelpers.ts    # Draw penalty stacking
│       ├── playerHelpers.ts     # Player utilities
│       └── logHelpers.ts        # Status log management
└── utils/
    ├── gameRules.ts             # Core game logic (REUSABLE)
    ├── cardFormatter.ts
    └── cards.ts
```

---

## 1. Shared Code Architecture

### 1.1 Core Shareable Modules

These modules contain **pure game logic** with no UI or state management dependencies:

✅ **REUSABLE (No Dependencies)**:
- `utils/gameRules.ts` - `isValidMove()`, `isSpecialCard()`, `getDrawCount()`, `canStackSpecialCard()`
- `type/card.ts` - Card types, enums
- `type/player.ts` - Player type (with modifications for backend)
- `state/context.ts` - GameContext interface (pure data structure)
- `state/helpers/penaltyHelpers.ts` - Draw penalty logic
- `state/helpers/playerHelpers.ts` - Player utilities

⚠️ **PARTIALLY REUSABLE** (Minor adjustments):
- `state/actions/cardActions.ts` - Core logic is pure, refactor to remove log creation
- `state/actions/turnActions.ts` - Core logic is pure, refactor to remove log creation
- `state/helpers/turnHelpers.ts` - Turn advancement is pure logic
- `state/helpers/logHelpers.ts` - Only needed on frontend, but structure is portable

❌ **NOT REUSABLE** (UI/State Management):
- `state/index.ts` - XState machine (frontend only)
- `state/actions/gameStart.ts` - Depends on React/UI
- Anything using React hooks or XState directly

---

## 2. Recommended Approach: Shared Library Package

### 2.1 Create Shared Game Logic Package

```
packages/
├── game-rules/              # NEW SHARED PACKAGE
│   ├── src/
│   │   ├── types/
│   │   │   ├── card.ts
│   │   │   ├── player.ts
│   │   │   └── game-context.ts
│   │   ├── rules/
│   │   │   ├── card-rules.ts       # isValidMove, isSpecialCard
│   │   │   ├── penalty-rules.ts    # Draw penalty stacking
│   │   │   ├── turn-rules.ts       # Turn advancement
│   │   │   └── game-rules.ts       # Win condition, general rules
│   │   ├── actions/
│   │   │   ├── card-actions.ts     # REFACTORED playCard, drawCard
│   │   │   ├── turn-actions.ts     # REFACTORED processTurn
│   │   │   └── move-executor.ts    # Move application (new)
│   │   ├── validators/
│   │   │   ├── move-validator.ts   # Move validation without guards
│   │   │   └── game-validator.ts   # Game state validation
│   │   └── index.ts                # Exports
│   ├── package.json
│   └── tsconfig.json
├── frontend/                # UPDATED TO USE SHARED
└── backend/                 # NEW - USES SHARED
```

### 2.2 Package Structure Benefits

```
Frontend                          Backend
├── @game-rules/*              ├── @game-rules/*
├── XState Machine            ├── NestJS Services
├── React Components          ├── WebSocket Gateway
└── UI State                  └── Game State Persistence
```

**Advantages**:
- ✅ Single source of truth for game rules
- ✅ Can be versioned and published to npm (internal registry)
- ✅ Easy to test independently
- ✅ Can be used in mobile app, CLI, etc.
- ✅ Nx monorepo makes this seamless

---

## 3. Refactoring Frontend Code for Sharing

### 3.1 From `utils/gameRules.ts` (Already Perfect)

This file needs **NO CHANGES**. It's already shareable:

```typescript
// ✅ Keep as-is, move to shared package
export const isValidMove(
    playedCard: Card, 
    topCard: Card, 
    selectedColor?: CardColor,
    mustDrawCards = false,
    awaitingAceResponse = false
): boolean { ... }

export const isSpecialCard(card: Card): SpecialCardType | null { ... }

export const getDrawCount(topCard: Card, consecutiveDrawCards: number): number { ... }

export const canStackSpecialCard(playedCard: Card, topCard: Card): boolean { ... }
```

### 3.2 From `state/helpers/penaltyHelpers.ts`

Already pure logic:

```typescript
// ✅ Keep as-is
export const calculateDrawPenalty = (
    cardType: SpecialCardType | null,
    consecutiveDrawCards: number,
    mustDrawCards: boolean
): number { ... }

export const isPenaltyCard = (cardType: SpecialCardType | null): boolean { ... }
```

### 3.3 From `state/helpers/turnHelpers.ts`

Already pure, move to shared:

```typescript
// ✅ Refactor to pure functions (remove logging)
export const getNextPlayerIndex = (
    currentPlayerIndex: number,
    players: Player[]
): number { ... }

export const advanceTurnWithSkips = (
    currentPlayerIndex: number,
    skipCount: number,
    players: Player[]
): number { ... }
```

### 3.4 From `state/actions/cardActions.ts`

**Refactor** to separate pure logic from UI:

**BEFORE** (Current - has logging):
```typescript
export const playCardAction = (context: GameContext, event: PlayCardEvent): Partial<GameContext> => {
  // Pure logic
  const playerIndex = findIndex(context.players, { id: event.player.id });
  
  // ... state updates ...
  
  // ❌ Problem: addLogEntry here
  return { game, topCard: event.card, ... };
};
```

**AFTER** (Refactored):
```typescript
// Shared: Pure move execution (NO logging)
export const executePlayCard = (
    context: GameContext,
    event: PlayCardEvent
): Partial<GameContext> => {
  // Pure logic only
  const playerIndex = findIndex(context.players, { id: event.player.id });
  // ... return state updates ...
  return { game, topCard: event.card, ... };
};

// Frontend-only: Wrapper that adds logging
export const playCardAction = (
    context: GameContext,
    event: PlayCardEvent
): Partial<GameContext> => {
  const result = executePlayCard(context, event);
  
  // Add UI logging
  return {
    ...result,
    statusLog: addLogEntry(context, message, event.player.id)
  };
};
```

---

## 4. Backend Integration Strategy

### 4.1 Backend Game Service Architecture

```typescript
// Backend: NestJS Game Service
// Uses shared game-rules package

@Injectable()
export class GameService {
  constructor(private gameRepository: GameRepository) {}

  async applyMove(
    gameId: string,
    playerId: string,
    move: GameMove
  ): Promise<GameState | GameError> {
    // 1. Get current game state from DB
    const game = await this.gameRepository.findById(gameId);
    
    // 2. Validate move (using shared rules)
    const validation = this.validateMove(game.gameState, playerId, move);
    if (!validation.isValid) {
      return { error: validation.error };
    }
    
    // 3. Execute move (using shared actions)
    const newGameState = this.executeMove(game.gameState, move);
    
    // 4. Check for win condition (using shared rules)
    if (this.hasWinner(newGameState)) {
      return this.finishGame(gameId, newGameState);
    }
    
    // 5. Save to DB
    await this.gameRepository.updateState(gameId, newGameState);
    
    // 6. Broadcast to room
    this.gameGateway.broadcastGameState(gameId, newGameState);
    
    return { gameState: newGameState };
  }

  private validateMove(
    gameState: GameContext,
    playerId: string,
    move: GameMove
  ): ValidationResult {
    // Uses shared validators
    return validatePlayerMove(gameState, playerId, move);
  }

  private executeMove(
    gameState: GameContext,
    move: GameMove
  ): GameContext {
    // Uses shared action executors
    switch (move.action) {
      case 'play_card':
        return executePlayCard(gameState, move);
      case 'draw_card':
        return executeDrawCard(gameState, move);
      case 'select_color':
        return executeSelectColor(gameState, move);
      default:
        throw new Error(`Unknown move: ${move.action}`);
    }
  }

  private hasWinner(gameState: GameContext): boolean {
    // Uses shared validator
    return gameState.players.some(p => p.inHand.length === 0);
  }
}
```

### 4.2 Backend Move Validator

```typescript
// Shared move validator (no UI dependencies)
export interface ValidationResult {
  isValid: boolean;
  error?: string;
  errorCode?: string;
}

export const validatePlayerMove = (
    gameState: GameContext,
    playerId: string,
    move: GameMove
): ValidationResult => {
  // 1. Verify player is in game
  const player = gameState.players.find(p => p.id === playerId);
  if (!player) {
    return { isValid: false, error: 'Player not in game', errorCode: 'PLAYER_NOT_FOUND' };
  }

  // 2. Verify it's player's turn
  if (gameState.playerTurn !== playerId) {
    return { isValid: false, error: 'Not your turn', errorCode: 'NOT_YOUR_TURN' };
  }

  // 3. Check move type specific validation
  switch (move.action) {
    case 'play_card':
      return validatePlayCard(gameState, move);
    case 'draw_card':
      return validateDrawCard(gameState, move);
    case 'select_color':
      return validateSelectColor(gameState, move);
    default:
      return { isValid: false, error: 'Unknown move', errorCode: 'UNKNOWN_MOVE' };
  }
};

export const validatePlayCard = (
    gameState: GameContext,
    move: GameMove
): ValidationResult => {
  const card = move.payload.card as Card;
  const player = gameState.players.find(p => p.id === move.playerId);

  // 1. Verify card is in player's hand
  if (!player?.inHand.find(c => c.index === card.index)) {
    return { isValid: false, error: 'Card not in hand', errorCode: 'CARD_NOT_IN_HAND' };
  }

  // 2. Use shared rule: isValidMove
  const isLegal = isValidMove(
      card,
      gameState.topCard!,
      gameState.selectedColor,
      gameState.mustDrawCards,
      gameState.awaitingAceResponse
  );

  if (!isLegal) {
    return { isValid: false, error: 'Illegal move', errorCode: 'ILLEGAL_MOVE' };
  }

  return { isValid: true };
};
```

---

## 5. Implementation Timeline

### Phase 1: Extract Shared Package (Week 1)
- [ ] Create `packages/game-rules`
- [ ] Copy pure types (card.ts, player.ts, context.ts)
- [ ] Copy pure utilities (gameRules.ts, penaltyHelpers.ts)
- [ ] Copy pure actions (refactored cardActions.ts, turnActions.ts)
- [ ] Create validators package
- [ ] Update frontend to import from shared package
- [ ] Test that frontend still works

### Phase 2: Backend Integration (Week 2)
- [ ] Create NestJS backend app
- [ ] Set up MongoDB connection
- [ ] Create game entities & repositories
- [ ] Implement game service using shared rules
- [ ] Create WebSocket gateway
- [ ] Test move validation & execution
- [ ] Integration tests for game flow

### Phase 3: Connect Frontend & Backend (Week 3)
- [ ] Update frontend to emit WebSocket events
- [ ] Update backend to broadcast game state updates
- [ ] Implement reconnection logic
- [ ] Test multiplayer flow
- [ ] E2E tests with multiple players

---

## 6. File Organization Example

### `packages/game-rules/src/types/game-context.ts`

```typescript
// Shared - no React/frontend dependencies
import { Card, CardColor } from './card';
import { Player } from './player';

export interface StatusLogEntry {
  message: string;
  topCard: Card | null;
  timestamp: number;
  playerId?: string;
}

export interface GameContext {
  players: Player[];
  allCards: Card[];
  deck: Card[];
  game: Card[];
  topCard: Card | null;
  playerTurn: string | null;
  gameStatus: string;
  mustDrawCards: boolean;
  consecutiveDrawCards: number;
  penaltyCardType?: string;
  selectedColor?: CardColor;
  awaitingColorSelection: boolean;
  awaitingAceResponse: boolean;
  skippedPlayers: number;
  winner?: Player;
  statusLog: StatusLogEntry[]; // Backend can ignore or use differently
}

export const initialGameContext: GameContext = { ... };
```

### `packages/game-rules/src/rules/card-rules.ts`

```typescript
// Shared - pure logic
import { Card, CardColor, SpecialCardType } from '../types/card';

export const isSpecialCard = (card: Card): SpecialCardType | null => { ... };

export const isValidMove = (
    playedCard: Card,
    topCard: Card,
    selectedColor?: CardColor,
    mustDrawCards = false,
    awaitingAceResponse = false
): boolean => { ... };

export const getDrawCount = (topCard: Card, consecutiveDrawCards: number): number => { ... };
```

### `packages/game-rules/src/actions/card-actions.ts`

```typescript
// Shared - pure state transitions
import { GameContext } from '../types/game-context';
import { Card } from '../types/card';
import { isSpecialCard } from '../rules/card-rules';

export interface PlayCardEvent {
  player: { id: string };
  card: Card;
}

// Pure function - no logging, no side effects
export const executePlayCard = (
    context: GameContext,
    event: PlayCardEvent
): Partial<GameContext> => {
  // Core logic only
  const playerIndex = context.players.findIndex(p => p.id === event.player.id);
  
  return {
    players: [
      ...context.players.slice(0, playerIndex),
      {
        ...context.players[playerIndex],
        inHand: context.players[playerIndex].inHand.filter(
          c => c.index !== event.card.index
        )
      },
      ...context.players.slice(playerIndex + 1)
    ],
    game: [...context.game, event.card],
    topCard: event.card,
    // ... penalty handling ...
  };
};
```

### `packages/game-rules/src/validators/move-validator.ts`

```typescript
// Shared - validation only
import { GameContext } from '../types/game-context';
import { isValidMove } from '../rules/card-rules';

export interface ValidationResult {
  isValid: boolean;
  error?: string;
  errorCode?: string;
}

export interface GameMove {
  action: 'play_card' | 'draw_card' | 'select_color';
  playerId: string;
  payload: any;
}

export const validatePlayerMove = (
    gameState: GameContext,
    playerId: string,
    move: GameMove
): ValidationResult => {
  // Validation logic
};

export const validatePlayCard = (
    gameState: GameContext,
    move: GameMove
): ValidationResult => {
  // Specific play card validation
};
```

---

## 7. Frontend Usage After Refactoring

### Current (Before)
```typescript
// Frontend uses XState + game rules
import { gameMachine } from 'state';
import { isValidMove } from 'utils/gameRules';

// Dispatch event to machine
send('PLAY_CARD', { player: { id: '123' }, card });
```

### After (With Shared Package)
```typescript
// Frontend uses shared game rules + XState
import { gameMachine } from 'state';
import { isValidMove, executePlayCard } from '@game-rules/rules';
import { validatePlayerMove } from '@game-rules/validators';

// Same usage - XState internally uses shared rules
send('PLAY_CARD', { player: { id: '123' }, card });

// Or direct validation if needed
const validation = validatePlayerMove(gameState, playerId, move);
```

---

## 8. Backend Usage Example

### NestJS Game Service

```typescript
import { Injectable } from '@nestjs/common';
import {
  GameContext,
  executePlayCard,
  executeDrawCard,
  validatePlayerMove,
  isValidMove,
  GameMove,
} from '@game-rules';

@Injectable()
export class GameService {
  constructor(private gameRepository: GameRepository) {}

  async applyMove(
    gameId: string,
    playerId: string,
    moveData: any
  ): Promise<{ gameState: GameContext; success: boolean; error?: string }> {
    // Get current state
    const game = await this.gameRepository.findById(gameId);
    if (!game) throw new NotFoundException('Game not found');

    // Build move object
    const move: GameMove = {
      action: moveData.action,
      playerId,
      payload: moveData.payload
    };

    // Validate move using SHARED validator
    const validation = validatePlayerMove(game.gameState, playerId, move);
    if (!validation.isValid) {
      return { gameState: game.gameState, success: false, error: validation.error };
    }

    // Execute move using SHARED action
    let newGameState = game.gameState;
    if (move.action === 'play_card') {
      newGameState = {
        ...newGameState,
        ...executePlayCard(newGameState, move)
      };
    } else if (move.action === 'draw_card') {
      newGameState = {
        ...newGameState,
        ...executeDrawCard(newGameState, move)
      };
    }

    // Save to DB
    await this.gameRepository.updateState(gameId, newGameState);

    // Record move in DB
    await this.moveRepository.create({
      gameId,
      move,
      timestamp: new Date(),
      gameStateAfter: newGameState
    });

    // Broadcast to room
    this.gameGateway.broadcastGameStateUpdated(gameId, newGameState);

    return { gameState: newGameState, success: true };
  }
}
```

---

## 9. Testing Strategy

### Unit Tests (Shared Package)
```typescript
// packages/game-rules/src/rules/__tests__/card-rules.test.ts
describe('isValidMove', () => {
  it('should allow same color', () => {
    const heart7 = createCard(CardValue.Seven, CardColor.Hearts);
    const heartK = createCard(CardValue.King, CardColor.Hearts);
    expect(isValidMove(heart7, heartK)).toBe(true);
  });

  it('should allow Queen on any card', () => {
    const queen = createCard(CardValue.Queen, CardColor.Diamonds);
    const spade7 = createCard(CardValue.Seven, CardColor.Spades);
    expect(isValidMove(queen, spade7)).toBe(true);
  });

  it('should not allow different color/rank', () => {
    const diamond8 = createCard(CardValue.Eight, CardColor.Diamonds);
    const spade7 = createCard(CardValue.Seven, CardColor.Spades);
    expect(isValidMove(diamond8, spade7)).toBe(false);
  });
});
```

### Integration Tests (Backend)
```typescript
// backend/src/game/game.service.spec.ts
describe('GameService', () => {
  it('should apply valid move and update game state', async () => {
    const game = await gameService.createGame(players);
    const result = await gameService.applyMove(game.id, playerId, move);
    expect(result.success).toBe(true);
    expect(result.gameState.game).toContain(move.payload.card);
  });

  it('should reject invalid move', async () => {
    const game = await gameService.createGame(players);
    const result = await gameService.applyMove(game.id, playerId, invalidMove);
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });
});
```

### E2E Tests (Full Stack)
```typescript
// e2e/multiplayer-game.e2e.ts
describe('Multiplayer Game', () => {
  it('should complete full game flow', async () => {
    // 1. Create room
    const room = await client1.emit('create_room', ...);
    
    // 2. Join room
    await client2.emit('join_room', ...);
    
    // 3. Start game
    await client1.emit('start_game', ...);
    
    // 4. Play cards
    const card = getFirstValidCard();
    const result = await client1.emit('play_card', { card });
    
    // 5. Verify state updated on both clients
    expect(client1.lastGameState.topCard).toEqual(card);
    expect(client2.lastGameState.topCard).toEqual(card);
  });
});
```

---

## 10. Migration Checklist

- [ ] **Week 1: Extract Shared Package**
  - [ ] Create `packages/game-rules` with tsconfig, package.json
  - [ ] Copy card types
  - [ ] Copy player types
  - [ ] Copy GameContext type
  - [ ] Copy pure game rules (`isValidMove`, `isSpecialCard`, etc.)
  - [ ] Copy penalty helpers (pure functions)
  - [ ] Refactor turn helpers (remove logging)
  - [ ] Refactor card actions (separate pure logic from UI)
  - [ ] Create move validator module
  - [ ] Update frontend imports
  - [ ] Run frontend tests - ensure all pass

- [ ] **Week 2: Backend Setup**
  - [ ] Create NestJS backend
  - [ ] Set up MongoDB connection
  - [ ] Create Game entity with GameContext
  - [ ] Create Game repository
  - [ ] Create GameService (using shared rules)
  - [ ] Create move validator decorator
  - [ ] Unit test GameService
  - [ ] Create WebSocket gateway (basic)

- [ ] **Week 3: Integration**
  - [ ] Implement all WebSocket events
  - [ ] Connect frontend to backend socket
  - [ ] Test move flow (frontend → backend → broadcast → frontend)
  - [ ] Implement reconnection
  - [ ] Test multi-player scenarios
  - [ ] E2E tests

---

## 11. Key Design Principles

### Single Source of Truth
```typescript
// One place for game rules, used everywhere
packages/game-rules/src/rules/card-rules.ts
└── Used by:
    ├── Frontend XState guards
    ├── Backend GameService validators
    ├── CLI tools
    └── Mobile app (future)
```

### Pure Functions
```typescript
// All shared code should be pure (no side effects)
isValidMove(card, topCard, color, draw, ace) → boolean
executePlayCard(context, event) → Partial<GameContext>
validateMove(gameState, playerId, move) → ValidationResult
```

### Separation of Concerns
```typescript
// Frontend-only (UI/XState)
state/index.ts - XState machine
component/GameUI.tsx - React components

// Shared (Game Logic)
packages/game-rules/ - All game rules

// Backend-only (Server)
backend/game.service.ts - NestJS service
backend/game.gateway.ts - WebSocket gateway
```

### Type Safety
```typescript
// Share types across frontend/backend
GameContext, Card, Player, GameMove, ValidationResult
// One definition, both use it
```

---

## 12. Common Pitfalls to Avoid

| ❌ Don't | ✅ Do |
|---------|-------|
| Store XState in shared package | Keep XState frontend-only |
| Add React dependencies to shared code | Use plain TypeScript interfaces |
| Pass logging function to shared actions | Return data, let caller add logging |
| Share frontend state management with backend | Use shared pure functions only |
| Duplicate game rules (one in frontend, one in backend) | Single source of truth in shared package |
| Skip validation on backend (trust frontend) | Always validate on backend |

---

## Summary

By extracting a `@game-rules` shared package, you get:

✅ **Single source of truth** for all game logic
✅ **Consistency** between frontend and backend validation
✅ **Reusability** for mobile apps, CLI tools, etc.
✅ **Testability** with focused unit tests
✅ **Type safety** across the full stack
✅ **Easy to maintain** - change rules in one place

The refactoring is straightforward because your current code is already well-organized with pure functions separated from UI logic!
