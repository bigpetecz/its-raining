# Models Directory

This directory contains the data models for the Two-Player Multiplayer feature.

## Entities

- Room.entity.ts - Game room model
- Game.entity.ts - Game state model  
- Player.entity.ts - Player information model

## Structure

```typescript
interface Room {
  id: string;
  name: string;
  hostId: string;
  players: Player[];
  game?: Game;
  createdAt: Date;
}

interface Game {
  id: string;
  roomId: string;
  currentPlayerId: string;
  deck: Card[];
  gamePile: Card[];
  players: GamePlayer[];
  state: 'lobby' | 'in_progress' | 'completed';
}

interface Player {
  id: string;
  name: string;
  hand: Card[];
}
```

## Notes

- All models should extend BaseEntity for common fields
- Use TypeORM decorators for database mapping
- Validate all inputs according to Constitution IV (Security-First)
