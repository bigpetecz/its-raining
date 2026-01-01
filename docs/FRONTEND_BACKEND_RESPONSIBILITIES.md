# Frontend vs Backend Responsibilities - Multiplayer Game Architecture

## Overview

In a multiplayer game, the line between frontend and backend responsibilities is critical for:
- **Security** (prevent cheating)
- **Performance** (reduce network traffic)
- **Consistency** (single source of truth)
- **User Experience** (responsiveness)
- **Maintainability** (clear boundaries)

---

## 1. Core Principle: Authoritative Backend

```
┌─────────────────────────────────────────────────────────────┐
│ GOLDEN RULE: Backend is the Source of Truth                │
│                                                              │
│ - Frontend optimistically updates UI (feel snappy)         │
│ - Backend validates everything (prevent cheating)          │
│ - Backend broadcasts authoritative state (resolve conflicts)│
│ - Frontend reconciles if needed (show correction)          │
└─────────────────────────────────────────────────────────────┘
```

### Why This Matters
```
Scenario: Player "cheats" to play invalid card

Frontend-Only Validation (WRONG):
1. Check if card is valid on frontend ✓
2. Allow player to play card
3. Send to server
4. Other players see the cheat ❌

Authoritative Backend (RIGHT):
1. Frontend optimistically shows card played
2. Send to server
3. Backend validates card
4. If invalid: Backend rejects, frontend reverts
5. If valid: Backend broadcasts, all clients sync
6. Cheat prevented ✓
```

---

## 2. Responsibility Matrix

### 2.1 Core Game Rules

| Aspect | Frontend | Backend | Shared |
|--------|----------|---------|--------|
| **Rule Definition** | ❌ | ✅ Authoritative | ✅ Reference copy |
| **Rule Validation** | ⚠️ Optional (UX) | ✅ Required | ✅ Same logic |
| **Card Validity** | ⚠️ Predict | ✅ Validate | ✅ isValidMove() |
| **Draw Penalties** | ⚠️ Calculate | ✅ Apply | ✅ Penalty logic |
| **Turn Advancement** | ⚠️ Predict | ✅ Execute | ✅ Turn logic |
| **Win Detection** | ⚠️ Display | ✅ Confirm | ✅ Winner check |

### 2.2 Game State Management

| Aspect | Frontend | Backend | Details |
|--------|----------|---------|---------|
| **State Storage** | ❌ Temporary | ✅ Persistent | DB only |
| **State Updates** | ⚠️ Optimistic | ✅ Authoritative | Broadcast after validation |
| **Move Replay** | ❌ | ✅ Record | For history/debugging |
| **State Snapshots** | ❌ | ✅ Save | After each move |
| **History** | ⚠️ Display | ✅ Store | Keep last 100 moves |

### 2.3 Multiplayer Coordination

| Aspect | Frontend | Backend | Details |
|--------|----------|---------|---------|
| **Room Management** | ⚠️ Display | ✅ Manage | Create/join/leave |
| **Player Presence** | ⚠️ Show | ✅ Track | Connection status |
| **Move Queue** | ⚠️ Buffer | ✅ Process | Order by timestamp |
| **Conflict Resolution** | ❌ | ✅ Resolve | Last-write-wins, etc |
| **Broadcast** | ❌ | ✅ Send | To all players |
| **Reconnection** | ⚠️ Restore | ✅ Provide | Full state on rejoin |

### 2.4 Security & Validation

| Aspect | Frontend | Backend | Details |
|--------|----------|---------|---------|
| **Auth** | ⚠️ Store token | ✅ Verify JWT | Every request |
| **Move Validation** | ⚠️ UX only | ✅ Required | Prevent cheating |
| **Player in Game** | ⚠️ Assume | ✅ Verify | Check permission |
| **Card in Hand** | ⚠️ Predict | ✅ Verify | Prevent cheating |
| **Turn Ownership** | ⚠️ Display | ✅ Verify | Only owner can move |
| **Rate Limiting** | ❌ | ✅ Enforce | 1 move per 500ms |

### 2.5 UI & Presentation

| Aspect | Frontend | Backend | Details |
|--------|----------|---------|---------|
| **Game Display** | ✅ Full control | ❌ | Render cards, players |
| **Animations** | ✅ Full control | ❌ | Smooth transitions |
| **Color Themes** | ✅ Full control | ❌ | Player preferences |
| **Status Messages** | ✅ Frontend text | ❌ | What player sees |
| **Game Log** | ✅ Display | ⚠️ Metadata | Store events, show in UI |
| **Player Names** | ⚠️ Display | ✅ Store | Canonical version |

---

## 3. Detailed Responsibility Breakdown

### 3.1 GAME RULES - Use Shared Package

#### ✅ Backend Responsibility: Authoritative Validation
```typescript
// Backend GameService - ALWAYS validates
@SubscribeMessage('play_card')
async handlePlayCard(client: Socket, data: PlayCardDto) {
  const move: GameMove = {
    action: 'play_card',
    playerId: client.data.userId,
    payload: { card: data.card }
  };

  // ✅ REQUIRED: Validate move
  const validation = validatePlayerMove(gameState, move);
  if (!validation.isValid) {
    // Reject and send error
    client.emit('move_rejected', {
      reason: validation.error,
      gameState: currentGameState // Send current state
    });
    return;
  }

  // ✅ REQUIRED: Apply move using shared logic
  const newGameState = executePlayCard(gameState, move);

  // ✅ REQUIRED: Broadcast authoritative state
  this.server.to(roomId).emit('game_state_updated', {
    gameState: newGameState,
    move: {
      playerId,
      action: 'play_card',
      timestamp: new Date()
    }
  });

  // ✅ REQUIRED: Persist to DB
  await this.gameRepository.updateState(gameId, newGameState);
}
```

#### ⚠️ Frontend Responsibility: Optimistic UX
```typescript
// Frontend - Optimistic updates for snappy feel
const handlePlayCard = (card: Card) => {
  // 1. ⚠️ OPTIONAL: Predict if move is valid (for UX feedback)
  const canPlay = isValidMove(
    card,
    gameState.topCard,
    gameState.selectedColor,
    gameState.mustDrawCards,
    gameState.awaitingAceResponse
  );

  if (!canPlay) {
    // Show error immediately (don't send to server)
    showError("That card can't be played");
    return;
  }

  // 2. ⚠️ OPTIONAL: Optimistically update local state
  // This makes UI feel responsive while waiting for server
  const optimisticState = executePlayCard(gameState, {
    player: { id: currentPlayerId },
    card
  });
  setGameState(optimisticState);

  // 3. ✅ REQUIRED: Send to server
  emit('play_card', { card });

  // 4. Handle server response
  on('game_state_updated', (update) => {
    // Check if our optimistic state matches server
    if (isStateEqual(optimisticState, update.gameState)) {
      // Great! UI already shows correct state
      console.log('Optimistic update was correct');
    } else {
      // Server state differs (shouldn't happen with good rules)
      // Update to authoritative state
      setGameState(update.gameState);
      showWarning('Game state corrected');
    }
  });

  // 5. Handle rejection
  on('move_rejected', (error) => {
    // Revert optimistic state
    setGameState(previousGameState);
    showError(`Move rejected: ${error.reason}`);
  });
};
```

### 3.2 TURN MANAGEMENT

#### ✅ Backend Responsibility: Execute Turns
```typescript
// Backend - Controls turn flow
private async advanceTurn(gameState: GameContext): Promise<GameContext> {
  // ✅ Get current player index
  const currentIndex = gameState.players.findIndex(
    p => p.id === gameState.playerTurn
  );

  // ✅ Calculate next player (handle skips)
  let nextIndex = (currentIndex + 1) % gameState.players.length;
  
  // Skip disconnected players
  while (!this.isPlayerConnected(gameState.players[nextIndex].id)) {
    nextIndex = (nextIndex + 1) % gameState.players.length;
  }

  // ✅ Apply skips from special cards
  const specialCard = isSpecialCard(gameState.topCard);
  if (specialCard === SpecialCardType.Ace) {
    nextIndex = (nextIndex + 1) % gameState.players.length;
  }

  // ✅ Return new game state
  return {
    ...gameState,
    playerTurn: gameState.players[nextIndex].id
  };
}
```

#### ⚠️ Frontend Responsibility: Display & Feedback
```typescript
// Frontend - Shows turn progression
const TurnIndicator = ({ gameState }: Props) => {
  const currentPlayer = gameState.players.find(
    p => p.id === gameState.playerTurn
  );

  // ⚠️ Predict next turn (for smooth animation)
  const predictedNext = getPredictedNextPlayer(gameState);

  return (
    <div className="turn-indicator">
      <h3>{currentPlayer?.name}'s Turn</h3>
      
      {/* ⚠️ Show predicted next (feels responsive) */}
      <p className="predicted">
        After that: {predictedNext?.name}
      </p>

      {/* ✅ Only show exact info from server */}
      {gameState.skippedPlayers > 0 && (
        <p>{gameState.skippedPlayers} players will be skipped</p>
      )}
    </div>
  );
};
```

### 3.3 GAME WINDOW STATE

#### ✅ Backend Responsibility: Store & Enforce
```typescript
// Backend - Game state is single source of truth
interface GameDocument {
  _id: ObjectId;
  roomId: ObjectId;
  
  // ✅ Authoritative state (from shared GameContext)
  gameState: GameContext;
  
  // ✅ Move history
  moves: GameMove[];
  
  // ✅ Game metadata
  startedAt: Date;
  finishedAt?: Date;
  winner?: PlayerId;
  
  // ✅ Reconnection tracking
  playerConnectionStatus: Map<PlayerId, 'connected' | 'disconnected'>;
}

// Only backend can update game state
async updateGameState(gameId: string, newState: GameContext) {
  // ✅ Validate state transition
  if (!isValidStateTransition(oldState, newState)) {
    throw new ValidationError('Invalid state transition');
  }

  // ✅ Save new state
  await gameCollection.updateOne(
    { _id: gameId },
    {
      $set: { gameState: newState },
      $push: { moves: gameMove },
      $inc: { moveNumber: 1 }
    }
  );

  // ✅ Broadcast to room
  this.server.to(gameId).emit('game_state_updated', newState);
}
```

#### ⚠️ Frontend Responsibility: Cache & Display
```typescript
// Frontend - Local cache for quick access
const useGameState = () => {
  // ⚠️ Keep cached copy for UI (but don't trust it as truth)
  const [cachedState, setCachedState] = useState<GameContext | null>(null);

  // ✅ Listen for authoritative updates from server
  socket.on('game_state_updated', (newState: GameContext) => {
    // ✅ Update cache with server state (source of truth)
    setCachedState(newState);
  });

  // ⚠️ For optimistic updates
  const playCard = (card: Card) => {
    // 1. Calculate what we think will happen
    const predicted = executePlayCard(cachedState, { card });
    
    // 2. Show it immediately
    setCachedState(predicted);
    
    // 3. Send to server and wait for confirmation
    socket.emit('play_card', { card });
  };

  return { gameState: cachedState, playCard };
};
```

### 3.4 RECONNECTION HANDLING

#### ✅ Backend Responsibility: Provide Full State
```typescript
// Backend - When player reconnects
@SubscribeMessage('reconnect_game')
async handleReconnect(client: Socket, data: ReconnectDto) {
  const { gameId, userId } = data;

  // ✅ Verify user in game
  const game = await this.gameRepository.findById(gameId);
  const player = game.gameState.players.find(p => p.id === userId);
  if (!player) {
    client.emit('error', { message: 'Not in this game' });
    return;
  }

  // ✅ Update player connection status
  game.playerConnectionStatus[userId] = 'connected';
  await this.gameRepository.save(game);

  // ✅ Send FULL game state (authoritative)
  client.emit('game_state', {
    gameState: game.gameState,
    moves: game.moves.slice(-50), // Last 50 moves for context
    roomMembers: await this.roomService.getMembers(game.roomId),
    gameHistory: game.moves.slice(-10) // For display
  });

  // ✅ Notify room
  this.server.to(gameId).emit('player_reconnected', { userId });
}
```

#### ⚠️ Frontend Responsibility: Restore UI State
```typescript
// Frontend - Restore UI from server state
const handleReconnect = async () => {
  try {
    // ✅ Request full state from server
    const { gameState, moves, roomMembers } = await socket.emitAsync('reconnect_game', {
      gameId,
      userId: currentUser.id
    });

    // ⚠️ Restore game state
    setGameState(gameState);

    // ⚠️ Restore UI context
    setRoomMembers(roomMembers);

    // ⚠️ Show recent moves for context
    setRecentMoves(moves.slice(-5));

    // ✅ Show reconnection success
    showNotification('Reconnected!');
  } catch (error) {
    showError('Failed to reconnect');
  }
};
```

### 3.5 MOVE VALIDATION

#### ✅ Backend Responsibility: Prevent Cheating
```typescript
// Backend - Strict validation (MUST run)
export const validatePlayCard = (
  gameState: GameContext,
  playerId: string,
  card: Card
): ValidationResult => {
  // ✅ Check 1: Player in game?
  const player = gameState.players.find(p => p.id === playerId);
  if (!player) {
    return { isValid: false, error: 'PLAYER_NOT_IN_GAME' };
  }

  // ✅ Check 2: Is it their turn?
  if (gameState.playerTurn !== playerId) {
    return { isValid: false, error: 'NOT_YOUR_TURN' };
  }

  // ✅ Check 3: Card in their hand?
  if (!player.inHand.find(c => c.index === card.index)) {
    return { isValid: false, error: 'CARD_NOT_IN_HAND' };
  }

  // ✅ Check 4: Move follows game rules?
  if (!isValidMove(
    card,
    gameState.topCard,
    gameState.selectedColor,
    gameState.mustDrawCards,
    gameState.awaitingAceResponse
  )) {
    return { isValid: false, error: 'ILLEGAL_MOVE' };
  }

  return { isValid: true };
};

// These checks PREVENT:
// - Playing on wrong turn
// - Playing cards not in hand
// - Playing invalid cards
// - Client-side tampering
```

#### ⚠️ Frontend Responsibility: Predict & Prevent Bad UX
```typescript
// Frontend - Quick feedback (can't prevent cheating)
const canPlayCard = (card: Card): boolean => {
  // ⚠️ Quick check for UX (helps user but doesn't prevent cheat)
  const playersTurn = gameState.playerTurn === currentUserId;
  const cardInHand = gameState.players
    .find(p => p.id === currentUserId)
    ?.inHand.find(c => c.index === card.index);
  const legalMove = isValidMove(
    card,
    gameState.topCard,
    gameState.selectedColor,
    gameState.mustDrawCards,
    gameState.awaitingAceResponse
  );

  return playersTurn && !!cardInHand && legalMove;
};

// Usage in UI
<CardButton 
  card={card}
  disabled={!canPlayCard(card)}  // ⚠️ UX feedback only
  onClick={() => playCard(card)} // ✅ Backend will validate
/>
```

### 3.6 PLAYER PRESENCE

#### ✅ Backend Responsibility: Track & Enforce
```typescript
// Backend - Source of truth for player status
@SubscribeMessage('player_action')
async handlePlayerAction(client: Socket, data: any) {
  const playerId = client.data.userId;
  const gameId = client.data.gameId;

  // ✅ Update last activity
  await this.playerManager.updateLastSeen(playerId, gameId);

  // ✅ Check if grace period expired
  const isStale = isPlayerStale(playerId, GRACE_PERIOD_MS);
  if (isStale) {
    client.emit('error', {
      message: 'Connection expired. Reconnect to rejoin.'
    });
    return;
  }

  // ✅ Process action
  // ...
}

// Grace period management
const GRACE_PERIOD_MS = 15_000; // 15 seconds

setInterval(() => {
  // Find players disconnected > grace period
  const staleConnections = players.filter(
    p => Date.now() - p.lastSeen > GRACE_PERIOD_MS
  );

  // Remove from active game, move to next game queue
  for (const player of staleConnections) {
    removeFromGame(player.id);
    addToNextGameQueue(player.id);
  }
}, 5_000);
```

#### ⚠️ Frontend Responsibility: Show Status
```typescript
// Frontend - Display player presence
const PlayerStatusBadge = ({ player, gameState }: Props) => {
  // ⚠️ Predict based on last update
  const isStale = Date.now() - player.lastSeen > STALE_THRESHOLD;

  return (
    <div className={cn(
      'player-badge',
      player.status === 'connected' && 'online',
      player.status === 'disconnected' && 'offline',
      isStale && 'stale'
    )}>
      <span className="status-dot" />
      {player.name}
    </div>
  );
};
```

---

## 4. Data Flow Examples

### 4.1 Playing a Card - Step by Step

```
FRONTEND                          BACKEND                  DATABASE
   |                                |                         |
   | 1. User clicks card           |                         |
   | ✅ Predict: canPlay?          |                         |
   | ⚠️ Optimistic update          |                         |
   |                                |                         |
   | 2. emit('play_card', card)    |                         |
   |─────────────────────────────→ | 3. Validate move      |
   |                                | ✅ In game?            |
   |                                | ✅ Your turn?          |
   |                                | ✅ Card in hand?       |
   |                                | ✅ Legal move?         |
   |                                |                         |
   |                                | 4. Execute move       |
   |                                | ✅ Remove from hand    |
   |                                | ✅ Add to game pile    |
   |                                | ✅ Update turn         |
   |                                |                         |
   |                                | 5. Save to DB         |
   |                                |──────────────────────→ | Update gameState
   |                                |                         |
   | 6. on('game_state_updated')   |                         |
   | ← ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ← | 6. broadcast()        |
   | ✅ Sync state with server     |                         |
   | ⚠️ Compare with optimistic    |                         |
   |                                |                         |

IF VALIDATION FAILED:
   |                                |                         |
   | emit('play_card', card)       |                         |
   |─────────────────────────────→ | ✅ Validate fails      |
   |                                |                         |
   | on('move_rejected', error)    |                         |
   | ← ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ← |                         |
   | ✅ Revert optimistic state    |                         |
   | ✅ Show error message         |                         |
```

### 4.2 Reconnecting - Step by Step

```
FRONTEND                          BACKEND                  DATABASE
   |                                |                         |
   | Network disconnects           |                         |
   |                                | Grace period starts    |
   | Attempts to reconnect         | (15 seconds)           |
   |                                |                         |
   | emit('reconnect_game')        |                         |
   |─────────────────────────────→ | Validate user in game  |
   |                                | Update connection status|
   |                                |──────────────────────→ | Update playerConnectionStatus
   |                                |                         |
   | on('game_state', fullState)   |                         |
   | ← ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ← |                         |
   | Restore game UI state         |                         |
   | Restore player list           |                         |
   | Continue playing              |                         |
   |                                |                         |
   | broadcast('player_reconnected')|                         |
   | ← ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ←|                         |
   | Update UI (show player back)  |                         |

IF NO RECONNECT:
   |                                |                         |
   | (Connection still down)        |                         |
   |                                | Grace period expires   |
   |                                | Remove from game       |
   |                                |──────────────────────→ | Update playerConnectionStatus
   |                                |                         |
   |                                | Add to next game queue |
   |                                |──────────────────────→ | Update room queue
   |                                |                         |
   | on('disconnected_from_game')  |                         |
   | ← ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ←|                         |
   | Show "You were removed"       |                         |
   | Show "Waiting for next game"  |                         |
```

---

## 5. State Responsibilities Summary Table

```
┌─────────────────────────────────────────────────────────────────────────┐
│ STATE ITEM                  │ OWNER      │ NOTES                        │
├─────────────────────────────────────────────────────────────────────────┤
│ Game Rules                  │ SHARED     │ Single source: @game-rules   │
│ Game Rules Validation       │ BACKEND    │ Always required              │
│ Move Execution              │ BACKEND    │ Apply after validation       │
│ Game State (game.ts)        │ BACKEND    │ Saved to DB                  │
│ Move History                │ BACKEND    │ Persisted for replay         │
│ Game Results/Winner         │ BACKEND    │ Authoritative source         │
│                             │            │                              │
│ Player Connection Status    │ BACKEND    │ Who's connected right now    │
│ Grace Period Timers         │ BACKEND    │ 15s before removal           │
│ Room Membership             │ BACKEND    │ Who can join what            │
│ Turn Queue/Order            │ BACKEND    │ Turn sequence                │
│                             │            │                              │
│ Optimistic State            │ FRONTEND   │ For snappy UI                │
│ UI Animations               │ FRONTEND   │ Card movements, transitions  │
│ Player Colors/Themes        │ FRONTEND   │ How player customizes view   │
│ Cached Game State           │ FRONTEND   │ Quick access (but not truth) │
│ Status Messages             │ FRONTEND   │ What to show user            │
│ Player Hand Display         │ FRONTEND   │ Cards only player can see    │
│ Scroll Position / UI State  │ FRONTEND   │ Pure UI state                │
│ Selected Card Preview       │ FRONTEND   │ Visual feedback              │
│ Connection Status UI        │ FRONTEND   │ "Connecting...", "Offline"   │
│ Chat/Comments               │ FRONTEND   │ User communication           │
│                             │            │                              │
│ Player Names                │ SHARED     │ Display on both             │
│ Card Definitions            │ SHARED     │ Used everywhere             │
│ Game Rules Text             │ SHARED     │ Reference implementation     │
│ Error Messages              │ SHARED     │ Backend sends codes, FE text │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Security Checklist

### ✅ Backend Must Validate
- [ ] User authentication (JWT)
- [ ] User is in the game
- [ ] Card is in player's hand
- [ ] It's player's turn
- [ ] Card move is legal
- [ ] Game state hasn't changed since move sent
- [ ] Rate limiting (1 move per 500ms)
- [ ] Move doesn't contain invalid data

### ⚠️ Frontend Should Validate (UX Only)
- [ ] Predict valid moves (before sending)
- [ ] Disable invalid card buttons
- [ ] Show "not your turn" message
- [ ] Warn if connection is bad
- [ ] Validate input is reasonable

### ❌ Frontend Should NOT Rely On
- [ ] Assuming move will be valid
- [ ] Trusting optimistic state as truth
- [ ] Skipping server validation
- [ ] Showing hand to other players
- [ ] Trusting client-provided turn order

---

## 7. Network Optimizations

### Reduce Data Sent to Backend
```typescript
// ❌ Send full card object (wasteful)
emit('play_card', {
  card: {
    symbol: { value: '7', numericValue: 7 },
    color: '♥︎',
    index: 42
  }
});

// ✅ Send only card reference (efficient)
emit('play_card', {
  cardIndex: 42  // Backend looks up card in player's hand
});
```

### Reduce Data Sent to Frontend
```typescript
// ❌ Broadcast full game state (wasteful)
broadcast('game_state_updated', {
  players: [...full player data...],
  allCards: [...all cards...],
  deck: [...all deck...],
  game: [...all played cards...]
});

// ✅ Broadcast only changed fields (efficient)
broadcast('game_state_updated', {
  topCard: Card,
  playerTurn: string,
  move: {
    playerId: string,
    action: string,
    timestamp: Date
  }
});
```

### Cache Repeated Data
```typescript
// First update: send full state
on('game_started', (gameState: FullGameState) => {
  cacheGameState(gameState);
});

// Subsequent updates: only send changes
on('game_state_updated', (delta: Partial<GameState>) => {
  updateCachedState(delta);
});
```

---

## 8. Error Handling

### Backend Errors (Security Failures)
```typescript
// ✅ Return specific error codes
move_rejected {
  code: 'ILLEGAL_MOVE' | 'NOT_YOUR_TURN' | 'CARD_NOT_IN_HAND' | ...
  message: string (for debugging)
  gameState: GameContext (current authoritative state)
}

// Frontend shows user-friendly message
const errorMessages = {
  'ILLEGAL_MOVE': "That card can't be played",
  'NOT_YOUR_TURN': "Wait for your turn",
  'CARD_NOT_IN_HAND': "You don't have that card",
};
```

### Frontend Errors (UX Issues)
```typescript
// ✅ Handle gracefully
if (gameState === null) {
  // Not connected yet
  return <LoadingScreen />;
}

if (!isPlayerInGame(currentPlayerId, gameState)) {
  // Player left or got removed
  return <ReconnectPrompt />;
}

if (isConnectionUnstable()) {
  // Show warning
  return <WarningBanner message="Connection unstable" />;
}
```

---

## 9. Testing Strategy

### Backend Tests (Critical)
```typescript
describe('GameService', () => {
  // ✅ Test move validation
  it('rejects play_card when not your turn', async () => {
    const result = await gameService.validateMove(...);
    expect(result.isValid).toBe(false);
    expect(result.error).toBe('NOT_YOUR_TURN');
  });

  // ✅ Test move execution
  it('applies valid move and updates state', async () => {
    const newState = await gameService.applyMove(...);
    expect(newState.topCard).toEqual(card);
    expect(newState.game).toContain(card);
  });

  // ✅ Test persistence
  it('saves move to database', async () => {
    await gameService.applyMove(...);
    const saved = await gameRepository.find(...);
    expect(saved.gameState).toEqual(expectedState);
  });
});
```

### Frontend Tests (User Experience)
```typescript
describe('GameUI', () => {
  // ⚠️ Test optimistic updates
  it('shows card played immediately', async () => {
    user.click(cardButton);
    expect(screen.getByText('Your card played')).toBeInTheDocument();
  });

  // ⚠️ Test error handling
  it('reverts optimistic state on rejection', async () => {
    mockServer.rejectMove();
    user.click(cardButton);
    await waitFor(() => {
      expect(cardInHand()).toBeInTheDocument();
    });
  });

  // ⚠️ Test reconnection
  it('restores game state after reconnect', async () => {
    simulateNetworkDisconnect();
    simulateNetworkReconnect();
    mockServer.sendFullState();
    expect(gameState).toEqual(serverState);
  });
});
```

---

## 10. Common Pitfalls

| ❌ Don't | ✅ Do | Why |
|---------|-------|-----|
| Trust frontend validation | Always validate on backend | Prevent cheating |
| Send unencrypted tokens | Use JWT/HTTPS | Security |
| Trust player's reported turn | Verify on backend | Prevent cheating |
| Send full deck to client | Only send hand & top card | Performance |
| Store game state only in frontend | Persist to database | Reconnection |
| Broadcast full state every move | Send only deltas | Network efficiency |
| Let frontend calculate winner | Validate on backend | Prevent cheating |
| Ignore network failures | Handle gracefully | User experience |
| Send sensitive info to client | Filter before sending | Security |
| Skip rate limiting | Enforce per player | Prevent spam |

---

## 11. Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React)                             │
├────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌─────────────────┐  ┌─────────────────┐  ┌──────────────────┐  │
│  │   Game UI       │  │ Optimistic State│  │  Cached State    │  │
│  │ - Cards         │  │ - Predict valid │  │ - Last received  │  │
│  │ - Players       │  │   moves         │  │   from server    │  │
│  │ - Animations    │  │ - Show feedback │  │ - Quick access   │  │
│  │ - Status        │  │ - Revert errors │  │ - Not truth!     │  │
│  └─────────────────┘  └─────────────────┘  └──────────────────┘  │
│                              ▲                       ▲               │
│                              │                       │               │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │              Socket.IO Client                               │  │
│  │  Emit: play_card, draw_card, select_color, reconnect      │  │
│  │  Listen: game_state_updated, move_rejected, etc           │  │
│  └─────────────────────────────────────────────────────────────┘  │
│                              │                                       │
│                              │ JSON Events                          │
│                              ▼                                       │
└────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────┐
│                   BACKEND (NestJS)                                   │
├────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │           WebSocket Gateway                                  │  │
│  │  @SubscribeMessage() decorators handle all events          │  │
│  │  Validate JWT on connection                                │  │
│  │  Parse event data                                           │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                              │                                       │
│                              ▼                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │           Game Service (Orchestration)                       │  │
│  │  - Validate move (required!)                               │  │
│  │  - Execute move (using shared @game-rules)                │  │
│  │  - Check win condition                                      │  │
│  │  - Advance turn                                             │  │
│  │  - Broadcast updates                                        │  │
│  └──────────────────────────────────────────────────────────────┘  │
│         │                           │                                │
│         │ Uses Shared Rules         │ Saves to DB                   │
│         ▼                           ▼                                │
│  ┌────────────────────┐      ┌──────────────────┐                  │
│  │  @game-rules/      │      │    MongoDB       │                  │
│  │  - isValidMove()   │      │  - Games         │                  │
│  │  - executePlayCard │      │  - Rooms         │                  │
│  │  - validators      │      │  - Players       │                  │
│  │                    │      │  - Moves         │                  │
│  └────────────────────┘      └──────────────────┘                  │
│                                                                      │
└────────────────────────────────────────────────────────────────────┘
```

---

## 12. Decision Tree: Who Handles What?

```
Does it affect gameplay logic?
├─ YES
│  ├─ Must be validated? (e.g., is move legal?)
│  │  ├─ YES → Backend validates, uses shared @game-rules
│  │  └─ NO → Can be shown in UI
│  │
│  └─ Is it stored for later? (e.g., game history)
│     ├─ YES → Backend persists to DB
│     └─ NO → Frontend can handle locally
│
└─ NO (purely visual)
   └─ Frontend handles (animations, themes, etc)

Examples:
- "Is this card playable?" → Backend validates
- "What color is this player's theme?" → Frontend only
- "Did the player win?" → Backend detects, Frontend displays
- "Show confetti animation?" → Frontend only
- "Which card is top of pile?" → Backend owns, Frontend displays
- "Can I press this button?" → Frontend predicts, Backend validates
```

---

## Summary

### Frontend Handles
✅ **UI/UX**: Rendering, animations, transitions
✅ **Optimistic Updates**: Snappy feel while waiting for server
✅ **Caching**: Quick access to game state
✅ **Predictions**: Helping user know what's valid
✅ **Presentation**: How things look and feel

### Backend Handles
✅ **Game Rules**: Only source of truth for legality
✅ **Validation**: Every move, every time
✅ **Execution**: Apply moves to game state
✅ **Persistence**: Save to database
✅ **Broadcast**: Send authoritative updates
✅ **Security**: Prevent cheating, rate limiting
✅ **Coordination**: Manage turns, player presence
✅ **Recovery**: Reconnection, state restoration

### Shared Package Handles
✅ **Pure Game Logic**: Rules that work anywhere
✅ **Types**: Single definition of data structures
✅ **Validators**: Validation logic used on both sides
✅ **Actions**: State transitions (pure functions)

This separation ensures **security**, **consistency**, and **great UX** simultaneously!
