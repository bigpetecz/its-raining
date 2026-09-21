# Multiplayer Architecture Design - Its Raining (Prší Card Game)

## Overview
This document outlines the architecture for implementing multiplayer functionality using Socket.IO, MongoDB, and NestJS. The system enables players to create game rooms, join in-progress games, and reconnect seamlessly.

---

## 1. Core Concepts

### 1.1 Key Features
- **Room Creation**: Players create named game rooms
- **Dynamic Joining**: Players can join existing rooms, even during gameplay
- **Reconnection**: Players can reconnect and resume their session
- **Next Game Queue**: Players join mid-game and play in the next round
- **State Persistence**: All game data persisted in MongoDB
- **Real-time Updates**: Socket.IO broadcasts game state changes

### 1.2 Game Flow
```
1. Player A creates room "Poker Night"
2. Players B, C join (waiting for next game start)
3. Player A starts game (only with current players)
4. Player D joins mid-game (added to queue for next game)
5. Player A wins, new game starts with A, B, C, D
6. Player B disconnects, reconnects later
   - Rejoins current game if still in progress
   - Rejoin queue if game finished
```

---

## 2. Database Schema (MongoDB)

### 2.1 Users Collection
```typescript
interface User {
  _id: ObjectId;
  socketId: string;
  username: string;
  email: string;
  createdAt: Date;
  lastActivityAt: Date;
}
```

### 2.2 Rooms Collection
```typescript
interface Room {
  _id: ObjectId;
  roomCode: string; // Simple readable code (e.g., "POKER-NIGHT")
  roomName: string;
  createdBy: string; // User ID
  status: 'waiting' | 'playing' | 'finished';
  createdAt: Date;
  
  // Current game reference
  currentGameId?: ObjectId;
  
  // Members
  members: RoomMember[];
  maxPlayers?: number;
  
  // Settings
  settings: {
    isPublic: boolean;
    requirePassword?: string;
    autoStartOnFull?: boolean;
  };
}

interface RoomMember {
  userId: string;
  username: string;
  socketId?: string;
  joinedAt: Date;
  status: 'active' | 'disconnected' | 'idle';
  color: string; // Player color selection
  queue: 'active' | 'waiting'; // active = in current game, waiting = next game
  lastSeenAt: Date;
}
```

### 2.3 Games Collection
```typescript
interface Game {
  _id: ObjectId;
  roomId: ObjectId;
  gameNumber: number; // Sequence in room
  status: 'setup' | 'playing' | 'finished';
  startedAt: Date;
  finishedAt?: Date;
  
  // Game state (mirrors frontend GameContext)
  gameState: {
    players: GamePlayer[];
    allCards: Card[];
    deck: Card[];
    game: Card[]; // Played cards
    topCard: Card | null;
    playerTurn: string | null;
    gameStatus: string;
    
    // Special card state
    mustDrawCards: boolean;
    consecutiveDrawCards: number;
    penaltyCardType?: string;
    selectedColor?: string;
    awaitingColorSelection: boolean;
    awaitingAceResponse: boolean;
    skippedPlayers: number;
  };
  
  // Results
  winner?: {
    userId: string;
    username: string;
  };
  
  // History of moves
  moves: GameMove[];
}

interface GamePlayer {
  userId: string;
  username: string;
  handSize: number; // Don't store actual cards in history (use game state snapshots)
  position: number; // Play order
  color: string;
  status: 'playing' | 'disconnected' | 'left';
}

interface GameMove {
  timestamp: Date;
  playerId: string;
  action: 'play_card' | 'draw_card' | 'select_color';
  payload: any; // Card played, cards drawn, color selected
  gameStateBefore: any; // Snapshot for replay
}
```

### 2.4 Game State Snapshots Collection

The snapshots collection stores the complete state of the game at specific points, allowing for game reconstruction when players reconnect.

```typescript
interface GameStateSnapshot {
  _id: ObjectId;
  gameId: ObjectId;
  moveNumber: number;
  timestamp: Date;
  playerId: string; // Who made the move

  // Game metadata
  gameNumber: number; // Sequence in room
  status: 'setup' | 'playing' | 'finished';

  // Player state
  players: {
    userId: string;
    username: string;
    handSize: number;
    position: number;
    color: string;
    status: 'playing' | 'disconnected' | 'left';
  }[];

  // Game board
  deck: Card[]; // Full deck state (shuffled)
  game: Card[]; // All played cards
  topCard: Card | null;
  discardedCards: Card[]; // For special cards like +4

  // Special state
  mustDrawCards: boolean;
  consecutiveDrawCards: number;
  penaltyCardType?: string;
  selectedColor?: string;
  awaitingColorSelection: boolean;
  awaitingAceResponse: boolean;
  skippedPlayers: number;

  // Game flow
  playerTurn: string | null;
  gameStatus: string;

  // Move context
  lastMove: {
    action: 'play_card' | 'draw_card' | 'select_color';
    payload: any;
    timestamp: Date;
  };

  // For reconstruction
  previousSnapshotId?: ObjectId; // Chain snapshots
}
```

**Snapshot Strategy:**
- Snapshots are taken after every significant move (play card, draw card, color selection)
- Additional snapshots are created after game initialization and completion
- A circular buffer maintains the last 50 snapshots per game for reconstruction
- Old snapshots are archived after game completion

**Reconstruction Process:**
1. Find the most recent snapshot for the game
2. Follow the snapshot chain to get the full history
3. Replay moves from that point if needed
4. Send the snapshot to the reconnecting player

**Privacy Considerations:**
- Never store actual card hands in snapshots
- Only store hand sizes for each player
- Critical game state is encrypted at rest

---

## 3. Backend Architecture (NestJS)

### 3.1 Module Structure
```
src/
├── auth/
│   ├── auth.service.ts
│   ├── auth.controller.ts
│   ├── auth.module.ts
│   └── jwt.strategy.ts
├── users/
│   ├── users.service.ts
│   ├── users.module.ts
│   └── schemas/user.schema.ts
├── rooms/
│   ├── rooms.service.ts
│   ├── rooms.controller.ts
│   ├── rooms.module.ts
│   └── schemas/room.schema.ts
├── games/
│   ├── games.service.ts
│   ├── games.module.ts
│   ├── game-state.service.ts
│   ├── game-move.service.ts
│   └── schemas/game.schema.ts
├── websocket/
│   ├── game.gateway.ts          # Main WebSocket gateway
│   ├── game.service.ts          # Game orchestration
│   ├── room-manager.service.ts  # Room state management
│   ├── player-manager.service.ts # Player connections
│   └── websocket.module.ts
├── queue/
│   ├── room-queue.service.ts    # Next game queuing
│   └── queue.module.ts
└── app.module.ts
```

### 3.2 Key Services

#### GameGateway (WebSocket Entry Point)
```typescript
@WebSocketGateway({
  cors: { origin: '*' },
  namespace: 'game',
})
export class GameGateway implements OnGatewayConnection, OnGatewayDisconnect {
  // Connection/disconnection handlers
  // Event listeners for all game actions
}
```

**Events:**
- `join_room` → Room join with validation
- `start_game` → Initiate game with current active members
- `play_card` → Player plays card
- `draw_card` → Player draws card
- `select_color` → Queen color selection
- `leave_room` → Player leaves room
- `reconnect_room` → Player reconnects after disconnect
- `room_state_request` → Request current room/game state

#### RoomManager Service
```typescript
// Manages room state in memory (Redis-backed for multi-server)
- createRoom(roomName, userId): Room
- joinRoom(roomId, userId): Room | Error
- leaveRoom(roomId, userId): void
- getRoomMembers(roomId): RoomMember[]
- getRoomStatus(roomId): RoomStatus
- removeInactiveMembers(roomId): void
- addPlayerToNextGameQueue(roomId, userId): void
```

#### PlayerManager Service
```typescript
// Tracks player connections and state
- registerSocket(userId, socketId): void
- unregisterSocket(userId): void
- getPlayerSocket(userId): SocketId | null
- isPlayerConnected(userId): boolean
- trackPlayerActivity(userId): void
- setPlayerStatus(userId, status): void
```

#### Game Service (Orchestration)
```typescript
- initializeGame(roomId, playerIds): Game
- applyMove(gameId, move: GameMove): Game | Error
- validateMove(gameId, move: GameMove): boolean
- getGameState(gameId): Game
- finishGame(gameId, winnerId): void
- createNextGame(roomId): Game
- broadcastGameState(gameId): void
- broadcastToRoom(roomId, event, data): void
```

#### Game State Service
```typescript
- saveGameState(game): void
- saveGameSnapshot(gameId, moveNumber, state): void
- restoreGameState(gameId): Game
- getGameHistory(gameId): GameMove[]
- canRejoin(userId, gameId): boolean
```

#### Room Queue Service
```typescript
- addPlayerToWaitingQueue(roomId, userId): void
- getWaitingQueue(roomId): Player[]
- promoteWaitingPlayers(roomId): void
- getPlayerQueuePosition(userId, roomId): number
```

---

## 4. WebSocket Event Protocol

### 4.1 Client → Server Events

#### Room Management
```typescript
// Join existing room
emit('join_room', {
  roomCode: string;
  username: string;
  color?: string;
});

// Create new room
emit('create_room', {
  roomName: string;
  username: string;
  color: string;
  settings?: { isPublic: boolean; maxPlayers?: number };
});

// Leave room
emit('leave_room', {
  roomId: string;
});

// Reconnect after disconnect
emit('reconnect_room', {
  roomId: string;
  userId: string;
});
```

#### Game Actions
```typescript
// Start game (only host/game creator)
emit('start_game', {
  roomId: string;
});

// Play card
emit('play_card', {
  gameId: string;
  card: Card;
  selectedColor?: CardColor;
});

// Draw card
emit('draw_card', {
  gameId: string;
});

// Select color for Queen
emit('select_color', {
  gameId: string;
  color: CardColor;
});

// Get current state (for rejoining)
emit('get_game_state', {
  gameId: string;
});
```

### 4.2 Server → Client Events

#### Room Updates
```typescript
// Room created
on('room_created', {
  roomId: string;
  roomCode: string;
  roomName: string;
  members: RoomMember[];
  host: User;
});

// Player joined room
on('player_joined', {
  roomId: string;
  player: RoomMember;
  totalMembers: number;
});

// Player left room
on('player_left', {
  roomId: string;
  playerId: string;
  username: string;
  remainingMembers: number;
});

// Player disconnected
on('player_disconnected', {
  roomId: string;
  playerId: string;
  reconnectTimeout: number; // seconds to auto-rejoin
});

// Player reconnected
on('player_reconnected', {
  roomId: string;
  playerId: string;
});

// Room state (full sync)
on('room_state', {
  roomId: string;
  members: RoomMember[];
  status: 'waiting' | 'playing';
  currentGameId?: string;
  waitingQueue: RoomMember[];
});
```

#### Game Updates
```typescript
// Game started
on('game_started', {
  gameId: string;
  players: GamePlayer[];
  topCard: Card;
  playerTurn: string;
  gameState: FullGameState;
});

// Game state updated (after every move)
on('game_state_updated', {
  gameId: string;
  move: {
    playerId: string;
    action: string;
    timestamp: Date;
  };
  gameState: FullGameState;
});

// Turn changed
on('turn_changed', {
  gameId: string;
  playerTurn: string;
  playerName: string;
  reason?: string; // 'normal', 'skipped', 'draw_penalty'
});

// Game finished
on('game_finished', {
  gameId: string;
  winner: {
    userId: string;
    username: string;
  };
  finalScores: Array<{ userId; username; position }>;
});

// Next game starting
on('next_game_starting', {
  roomId: string;
  players: GamePlayer[];
  gameId: string;
  startIn: number; // seconds
});

// Queue position updated
on('queue_position', {
  roomId: string;
  position: number;
  estimatedWaitTime: number; // seconds
});

// Error
on('error', {
  code: string;
  message: string;
  action: string; // what action caused error
});
```

---

## 5. Reconnection & State Recovery

### 5.1 Disconnect Scenarios

**Scenario 1: Disconnect During Game**
```
1. Player socket disconnects
2. Server marks player status as "disconnected"
3. Server triggers 15-second grace period
4. If reconnect happens:
   - Restore socket connection
   - Send full game state
   - Player resumes in same position
5. If grace period expires:
   - Remove from active game
   - Move to next game queue
   - Broadcast player left
```

**Scenario 2: Disconnect In Waiting Room**
```
1. Player socket disconnects
2. Server marks as "disconnected"
3. If rejoin within 30 seconds:
   - Restore connection
   - Send room state
4. If time expires:
   - Remove from room
   - Update member list
```

**Scenario 3: Browser Refresh / App Restart**
```
1. Frontend reconnects with stored sessionId
2. Frontend emits 'reconnect_room' event
3. Backend validates session still exists
4. Send current room/game state
5. Frontend syncs state and resumes
```

### 5.2 Implementation Details

```typescript
// In GameGateway
handleDisconnect(client: Socket) {
  const userId = client.data.userId;
  const roomId = client.data.roomId;
  
  // Mark player as disconnected, don't remove immediately
  await this.playerManager.disconnectPlayer(userId, roomId);
  
  // Set 15-second grace period
  const graceTimer = setTimeout(async () => {
    if (!await this.playerManager.isConnected(userId)) {
      // Player didn't reconnect
      await this.handlePermanentDisconnect(userId, roomId);
    }
  }, 15000);
  
  // Store grace timer for cleanup if reconnect happens
  this.gracePeriods.set(userId, graceTimer);
}

handleReconnect(client: Socket, data: ReconnectData) {
  const userId = data.userId;
  const roomId = data.roomId;
  
  // Cancel grace period
  const graceTimer = this.gracePeriods.get(userId);
  if (graceTimer) {
    clearTimeout(graceTimer);
    this.gracePeriods.delete(userId);
  }
  
  // Restore connection
  await this.playerManager.reconnectPlayer(userId, client.id);
  
  // Send full state
  const gameState = await this.gameService.getGameState(roomId);
  client.emit('game_state', gameState);
  
  // Notify others
  client.to(roomId).emit('player_reconnected', { userId });
}
```

---

## 6. Multiplayer State Synchronization

### 6.1 Optimistic Updates Pattern
```typescript
// Client optimistically updates UI
// Backend validates and broadcasts authoritative state
// If validation fails, client reverts and shows error

Client: Emit 'play_card'
    ↓
Client: Optimistically update local state (show card played)
    ↓
Backend: Validate move
    ├─ Valid: Save to DB, broadcast to all clients
    └─ Invalid: Emit 'move_rejected', client reverts
    ↓
Client: Receive authoritative game state
    ├─ Match optimistic state → UI stays same
    └─ Differ → UI updates to authoritative state
```

### 6.2 State Sync on Connection
```typescript
// Full state sent on:
// 1. Room join
// 2. Reconnect
// 3. Explicit state request
// 4. After move application

// Incremental updates sent on:
// 1. Player turn change
// 2. Queue position update
// 3. Other player joins/leaves
```

---

## 7. Implementation Priority & Phases

### Phase 1: Core Infrastructure
- [ ] User authentication (JWT)
- [ ] Room CRUD operations
- [ ] Basic WebSocket connection
- [ ] Room join/leave functionality
- [ ] Simple room state broadcast

### Phase 2: Game Integration
- [ ] Game initialization from room
- [ ] Move validation & application
- [ ] Game state persistence
- [ ] Basic state broadcast to room
- [ ] Game completion & results

### Phase 3: Reconnection
- [ ] Player disconnect handling
- [ ] Grace period implementation
- [ ] Reconnect event handler
- [ ] State restoration on reconnect
- [ ] Timeout & cleanup

### Phase 4: Queue & Next Game
- [ ] Waiting queue management
- [ ] Auto-promote waiting players
- [ ] Next game initialization
- [ ] Queue position tracking
- [ ] Estimated wait time calculation

### Phase 5: Polish & Optimization
- [ ] Redis for distributed state
- [ ] Game history/replay
- [ ] Statistics & leaderboard
- [ ] Chat in rooms
- [ ] Room settings & privacy

---

## 8. Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (React/Next.js)                 │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Room UI    │  │   Game UI    │  │  Game State  │      │
│  │              │  │              │  │  (XState)    │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                 │                 │              │
│         └─────────────────┼─────────────────┘              │
│                           │                               │
│                   ┌───────▼────────┐                      │
│                   │  Socket.IO     │                      │
│                   │  Client        │                      │
│                   └───────┬────────┘                      │
└──────────────────────────┼─────────────────────────────────┘
                           │
                    ┌──────▼──────────────────────────┐
                    │        Socket.IO Server        │
                    │      (NestJS Gateway)          │
                    └──────┬──────────────────────────┘
                           │
        ┌──────────────────┼──────────────────────┐
        │                  │                      │
    ┌───▼────┐        ┌───▼────┐        ┌───────▼──┐
    │ Room   │        │ Game   │        │ Player   │
    │ Mgr    │        │ Service│        │ Mgr      │
    └───┬────┘        └───┬────┘        └───┬──────┘
        │                 │                  │
        └─────────────────┼──────────────────┘
                          │
        ┌─────────────────┼──────────────────┐
        │                 │                  │
    ┌───▼────┐        ┌───▼────┐        ┌──▼───┐
    │MongoDB │        │ Redis  │        │ Auth │
    │ Rooms  │        │ Cache  │        │ Svc  │
    │ Games  │        │(optional) │        │      │
    │ Users  │        │        │        │      │
    └────────┘        └────────┘        └──────┘
```

---

## 9. Error Handling & Edge Cases

### 9.1 Common Scenarios

| Scenario | Handling |
|----------|----------|
| Player connects to non-existent room | Emit error, suggest room code |
| Player tries to play out of turn | Validate in backend, reject move |
| Multiple games in room | Track currentGameId, queue others |
| Room deleted while players connected | Disconnect all, offer room list |
| Move arrives during game transition | Queue move until next game ready |
| Database connection lost | Queue moves locally, retry sync |

### 9.2 Timeout Configuration
```typescript
GRACE_PERIOD_DISCONNECT = 15_000; // 15s before removing from game
RECONNECT_TIMEOUT_WAITING = 30_000; // 30s for room waiting area
MOVE_VALIDATION_TIMEOUT = 5_000; // 5s to validate move
GAME_START_DELAY = 3_000; // 3s before game actually starts
NEXT_GAME_QUEUE_CHECK = 10_000; // Check queue every 10s
```

---

## 10. Frontend Integration Points

### 10.1 React Context for Multiplayer
```typescript
interface MultiplayerContext {
  // Room state
  currentRoom: Room | null;
  roomMembers: RoomMember[];
  
  // Game state
  currentGame: Game | null;
  gameState: GameContext; // From XState
  
  // Connection
  isConnected: boolean;
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'reconnecting';
  
  // Actions
  joinRoom(roomCode: string): Promise<void>;
  createRoom(roomName: string): Promise<Room>;
  startGame(): Promise<void>;
  leaveRoom(): Promise<void>;
  
  // Game actions (dispatch to socket)
  playCard(card: Card): Promise<void>;
  drawCard(): Promise<void>;
  selectColor(color: CardColor): Promise<void>;
}
```

### 10.2 UI Components Needed
```typescript
// New components:
- RoomLobby.tsx (show members, ready status)
- JoinRoomModal.tsx (room code input)
- CreateRoomModal.tsx (room setup)
- PlayerStatusIndicator.tsx (online/offline)
- GameQueuePosition.tsx (waiting for next game)
- ReconnectBanner.tsx (auto-reconnect attempts)
- NetworkStatus.tsx (connection indicator)
```

---

## 11. Testing Strategy

### 11.1 Unit Tests
- Room service CRUD
- User service
- Player manager disconnection logic
- Game state validation
- Queue ordering

### 11.2 Integration Tests
- Room creation → Join → Game start → Disconnect → Reconnect
- Multiple players, move validation
- Queue transitions
- State persistence & recovery

### 11.3 E2E Tests (Playwright)
- Create room and join as multiple players
- Play cards and validate UI updates
- Disconnect and reconnect
- Queue and next game flow

---

## 12. Deployment Considerations

### 12.1 Scalability
- **Horizontal Scaling**: Use Redis Adapter for Socket.IO to sync across servers
- **Database**: MongoDB with proper indexing on `roomId`, `gameId`, `userId`
- **Caching**: Redis for room state, active games, player connections

### 12.2 Infrastructure
```bash
# Docker Compose structure
- nestjs-backend (with Redis client)
- mongodb
- redis
- nginx (load balancer)
```

### 12.3 Monitoring
- Socket.IO connection count
- Game latency
- Move validation failures
- Reconnection success rate
- Queue wait times

---

## 13. Security Considerations

### 13.1 Authentication & Authorization
```typescript
// Protect all WebSocket events with JWT verification
- Validate user on socket connection
- Re-validate user on sensitive actions (start game, play card)
- Ensure player is in game before accepting move
- Rate limit moves per player (e.g., 1 move per 500ms)
```

### 13.2 Data Validation
```typescript
- Validate card is in player's hand
- Validate move is legal
- Validate player turn
- Sanitize room names and player names
```

### 13.3 Prevent Cheating
```typescript
- Never send full deck/game state to client (except own hand)
- Validate all moves server-side
- Use game state snapshots for audit trail
- Track impossible moves (timing, impossibly fast)
```

---

## 14. Example: Room Creation Flow

```typescript
// FRONTEND
User clicks "Create Room"
  ↓
Emits: create_room({ roomName: "Poker Night", username: "Alice", color: "red" })
  ↓

// BACKEND (GameGateway)
@SubscribeMessage('create_room')
async handleCreateRoom(client: Socket, data: CreateRoomDto) {
  // 1. Verify user auth
  const user = await this.authService.getUserFromSocket(client);
  
  // 2. Create room
  const room = await this.roomsService.create({
    roomName: data.roomName,
    createdBy: user.id,
    members: [{ userId: user.id, username: user.name, color: data.color, ... }]
  });
  
  // 3. Join socket to room channel
  client.join(room._id.toString());
  
  // 4. Store user data in socket
  client.data.userId = user.id;
  client.data.roomId = room._id.toString();
  
  // 5. Send room to creator
  client.emit('room_created', {
    roomId: room._id,
    roomCode: room.roomCode,
    members: room.members
  });
  
  // 6. Broadcast to room
  client.to(room._id.toString()).emit('player_joined', {
    player: room.members[0],
    totalMembers: room.members.length
  });
}

// FRONTEND
Receives: room_created event
  ↓
Updates state: currentRoom = { id, roomCode, members }
  ↓
Shows: RoomLobby with "Waiting for players..."
```

---

## 15. Summary

This design provides:
✅ **Scalable room & game management**
✅ **Seamless reconnection**
✅ **Queue system for joining mid-game**
✅ **Real-time state synchronization**
✅ **Data persistence & replay**
✅ **Easy to test and maintain**
✅ **Security-first approach**

Next steps:
1. Set up NestJS backend
2. Implement auth module
3. Create room & game services
4. Build WebSocket gateway
5. Create frontend multiplayer context
6. Integration testing
