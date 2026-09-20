# @game-rules/core - Shared Game Logic Package

This package contains all shared game rules, types, and validators used across the multiplayer card game platform. It serves as the single source of truth for game mechanics, ensuring consistency between frontend and backend implementations.

## Overview

The game-rules package is a monorepo library that exports:
- **Card Types**: `Card`, `CardColor`, `CardValue`, `SpecialCardType`
- **Player Types**: `Player`, `ID`
- **Game Rules Functions**: Move validation, special card handling, draw penalties
- **Utility Functions**: Card formatting, color selection

## Installation

The package is configured as an internal Nx library. Import directly from `@game-rules/core`:

```typescript
import { 
  Card, 
  CardColor, 
  CardValue,
  isValidMove, 
  isSpecialCard 
} from '@game-rules/core';
```

## Core Concepts

### Card Types

All card types are defined in `src/types/card.ts`:

```typescript
// Card values (rank)
enum CardValue {
  Seven = '7',
  Eight = '8',
  Nine = '9',
  Ten = '10',
  Jack = 'J',
  Queen = 'Q',
  King = 'K',
  Ace = 'A'
}

// Card colors (suits)
enum CardColor {
  Hearts = '♥︎',
  Spades = '♠︎',
  Diamonds = '♦︎',
  Clubs = '♣︎'
}

// Card definition
interface Card {
  symbol: CardSymbol;
  color: CardColor;
  index: number;
}
```

### Special Cards

Certain cards trigger special effects:

```typescript
enum SpecialCardType {
  Seven = 'SEVEN_DRAW_2',         // Draw 2 cards (stackable)
  Ace = 'ACE_SKIP',                // Skip next player
  Queen = 'QUEEN_CHANGE_COLOR',    // Change color
  KingOfSpades = 'KING_SPADES_DRAW_4'  // Draw 4 cards
}
```

### Game Rules

The main game rules are implemented in `src/rules/game-rules.ts`:

#### `isSpecialCard(card: Card): SpecialCardType | null`

Identifies if a card has a special effect.

```typescript
const card: Card = { symbol: { value: CardValue.Seven, numericValue: 7 }, color: CardColor.Hearts, index: 0 };
isSpecialCard(card) // Returns SpecialCardType.Seven
```

#### `isValidMove(playedCard, topCard, selectedColor?, mustDrawCards?, awaitingAceResponse?): boolean`

Validates if a card can be legally played according to the rules.

**Normal gameplay rules:**
- Same suit (color)
- Same rank (value)
- Queen can always be played (allows color change)
- Ace can be played on same color or on any Ace

**Special cases:**
- **Draw penalty phase** (`mustDrawCards=true`): Only Seven can be played to stack
- **Ace response phase** (`awaitingAceResponse=true`): Only Ace can be played
- **Queen color selection** (`selectedColor` set): Match against selected color, not Queen's color
- **King of Spades stacking**: Only Seven of Spades can stack on it

```typescript
// Normal move validation
const isValid = isValidMove(eightHearts, sevenHearts);

// During draw penalty (only Seven can stack)
const canStack = isValidMove(sevenOfSpades, kingOfSpades, undefined, true);

// Ace response phase (any Ace can be played)
const canRespond = isValidMove(aceOfHearts, aceOfSpades, undefined, false, true);
```

#### `getDrawCount(topCard: Card, consecutiveDrawCards: number): number`

Calculates the total number of cards to draw including stacked penalties.

```typescript
getDrawCount(sevenCard, 0)      // Returns 2
getDrawCount(kingOfSpades, 0)   // Returns 4
getDrawCount(sevenCard, 2)      // Returns 4 (stacking)
```

#### `canStackSpecialCard(playedCard: Card, topCard: Card): boolean`

Checks if a special card can be stacked on another special card.

- Seven can stack on Seven
- Seven of Spades can stack on King of Spades
- Other combinations return false

```typescript
canStackSpecialCard(sevenHearts, sevenSpades)     // true
canStackSpecialCard(sevenSpades, kingOfSpades)    // true
canStackSpecialCard(aceHearts, kingOfSpades)      // false
```

#### `selectRandomColor(): CardColor`

Returns a random card color. Used when King of Spades or Queen needs color selection.

```typescript
const color = selectRandomColor(); // Returns one of: Hearts, Spades, Diamonds, Clubs
```

#### `getCardDescription(card: Card): string`

Formats a card description for UI display. Includes special card effects in Czech.

```typescript
getCardDescription(sevenHearts)     // "♥︎ 7 - Další hráč si lízne 2 karty"
getCardDescription(queenDiamonds)   // "♦︎ Q - Mění barvu"
```

## Testing

The package includes comprehensive test coverage:

- `src/types/types.test.ts` - Type definitions and utility functions
- `src/rules/game-rules.test.ts` - Game rules and validation logic

Run tests with:

```bash
nx test game-rules
```

All tests follow TDD pattern with 22+ test cases covering:
- Card type validation
- Special card identification
- Move validation (normal, penalty, Ace response phases)
- Draw count calculations
- Card descriptions

## Integration with Frontend

The frontend imports shared types and rules:

```typescript
// Before (local imports)
import { Card } from 'type/card';
import { isValidMove } from 'utils/gameRules';

// After (shared package)
import { Card, isValidMove } from '@game-rules/core';
```

All frontend imports have been updated to use `@game-rules/core`. The local `utils/gameRules.ts` now re-exports from the shared package for backward compatibility.

## Backend Integration

Backend services (not yet implemented) will import from the same package:

```typescript
import { Card, CardColor, isValidMove, isSpecialCard } from '@game-rules/core';
```

This ensures both frontend and backend use identical game logic.

## Architecture

```
packages/game-rules/
├── src/
│   ├── types/
│   │   ├── card.ts          # Card enums and interfaces
│   │   ├── player.ts        # Player interface
│   │   └── index.ts         # Type exports
│   ├── rules/
│   │   ├── game-rules.ts    # Game logic and validators
│   │   └── index.ts         # Rule exports
│   └── index.ts             # Main package export
├── tsconfig.json
├── vite.config.mts
└── package.json
```

## Future Enhancements

- [ ] Extract helper functions (turn management, penalties)
- [ ] Extract GameContext for state management
- [ ] Add game state serialization utilities
- [ ] Backend integration tests
- [ ] Performance optimizations for large game histories

## Contributing

When modifying game rules:

1. Write tests FIRST (TDD approach)
2. Update rule implementations
3. Ensure both test suites pass: `nx test game-rules` and `nx test frontend`
4. Update type definitions if needed
5. Create focused commits with clear messages

## References

- [Frontend Game Logic](../../apps/frontend/src/state/index.ts)
- [Game Rules Tests](./src/rules/game-rules.test.ts)
- [Type Definitions](./src/types/)
