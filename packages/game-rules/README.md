# @game-rules/core - Shared Game Rules Library

Shared game logic package for the multiplayer card game platform. Contains all card types, game rules, and validation logic used across frontend and backend.

## Quick Start

```typescript
import { 
  Card, 
  CardColor, 
  isValidMove, 
  isSpecialCard 
} from '@game-rules/core';

// Check if a card is playable
const canPlay = isValidMove(playedCard, topCard);

// Identify special cards
const special = isSpecialCard(card);
```

## Key Features

- **Shared Types**: Card, CardColor, CardValue, SpecialCardType, Player
- **Game Rules**: Move validation with support for all game mechanics
- **Special Cards**: Seven (draw 2), Ace (skip), Queen (color change), King♠ (draw 4)
- **Draw Penalties**: Stacking logic for draw penalties
- **Ace Response**: Counter-skip mechanics
- **Fully Tested**: 22+ tests covering all game scenarios

## Building

```bash
nx build game-rules
```

## Running Tests

```bash
nx test game-rules
```

## Documentation

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed API documentation and usage examples.

## Structure

```
src/
├── types/           # Card and Player type definitions
├── rules/          # Game rules and validation logic
└── index.ts        # Main exports
```

## Integration

- **Frontend**: `apps/frontend/src/` imports from `@game-rules/core`
- **Backend**: Will use same package for backend services
- **Testing**: Frontend tests validate integration with shared package

## Change Log

### Phase 0 (Jan 2026)
- ✅ Created shared package structure
- ✅ Extracted card types (Card, CardColor, CardValue, SpecialCardType)
- ✅ Extracted player types
- ✅ Moved game rules functions (isValidMove, isSpecialCard, getDrawCount, etc.)
- ✅ Updated all frontend imports to use shared package
- ✅ Comprehensive test coverage (22 tests passing)
- ✅ Build configuration with Vite and TypeScript support

