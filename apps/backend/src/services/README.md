# Services Directory

This directory contains the business logic services for the Two-Player Multiplayer feature.

## Services

- room.service.ts - Room management (create, join, leave)
- game.service.ts - Game logic and state management  
- move-validation.service.ts - Card move validation
- game-sync.service.ts - State synchronization between players

## Architecture

```typescript
// RoomService
class RoomService {
  createRoom(host: Player): Room { ... }
  joinRoom(roomId: string, player: Player): Room { ... }
  leaveRoom(roomId: string, playerId: string): void { ... }
}

// GameService  
class GameService {
  startGame(room: Room): Game { ... }
  playCard(game: Game, playerId: string, card: Card): Game { ... }
  validateMove(game: Game, playerId: string, card: Card): ValidationResult { ... }
}

// MoveValidationService
class MoveValidationService {
  validateCardPlay(game: Game, playerId: string, card: Card): boolean { ... }
  applyCardEffect(game: Game, card: Card): void { ... }
}
```

## Dependencies

- @game-rules/core - Shared game logic (Constitution II)
- RoomRepository - Database access
- GameRepository - Database access  
- EventEmitter - Publish game state changes

## Notes

- All services must be stateless (Constitution I)
- Use dependency injection for repositories and external services
- Implement rate limiting (1 move per 500ms) - Constitution IV
- Log all game moves for auditability (Constitution III)
