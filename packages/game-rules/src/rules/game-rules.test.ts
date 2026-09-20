import { describe, it, expect } from 'vitest';
import { CardColor, CardValue, SpecialCardType, Card } from '@game-rules/core';
import { 
  isSpecialCard, 
  isValidMove, 
  getDrawCount, 
  canStackSpecialCard,
  selectRandomColor 
} from '@game-rules/core';

describe('Game Rules', () => {
  describe('selectRandomColor', () => {
    it('should return a valid color', () => {
      const color = selectRandomColor();
      expect(Object.values(CardColor)).toContain(color);
    });
  });

  describe('isSpecialCard', () => {
    it('should identify Seven as special card', () => {
      const card: Card = {
        symbol: { value: CardValue.Seven, numericValue: 7 },
        color: CardColor.Hearts,
        index: 0
      };
      expect(isSpecialCard(card)).toBe(SpecialCardType.Seven);
    });

    it('should identify Ace as special card', () => {
      const card: Card = {
        symbol: { value: CardValue.Ace, numericValue: 14 },
        color: CardColor.Spades,
        index: 0
      };
      expect(isSpecialCard(card)).toBe(SpecialCardType.Ace);
    });

    it('should identify Queen as special card', () => {
      const card: Card = {
        symbol: { value: CardValue.Queen, numericValue: 12 },
        color: CardColor.Diamonds,
        index: 0
      };
      expect(isSpecialCard(card)).toBe(SpecialCardType.Queen);
    });

    it('should identify King of Spades as special card', () => {
      const card: Card = {
        symbol: { value: CardValue.King, numericValue: 13 },
        color: CardColor.Spades,
        index: 0
      };
      expect(isSpecialCard(card)).toBe(SpecialCardType.KingOfSpades);
    });

    it('should NOT identify King of other colors as special', () => {
      const card: Card = {
        symbol: { value: CardValue.King, numericValue: 13 },
        color: CardColor.Hearts,
        index: 0
      };
      expect(isSpecialCard(card)).toBeNull();
    });

    it('should NOT identify regular cards as special', () => {
      const card: Card = {
        symbol: { value: CardValue.Eight, numericValue: 8 },
        color: CardColor.Clubs,
        index: 0
      };
      expect(isSpecialCard(card)).toBeNull();
    });
  });

  describe('isValidMove', () => {
    const sevenHearts: Card = {
      symbol: { value: CardValue.Seven, numericValue: 7 },
      color: CardColor.Hearts,
      index: 0
    };
    const eightHearts: Card = {
      symbol: { value: CardValue.Eight, numericValue: 8 },
      color: CardColor.Hearts,
      index: 1
    };
    const eightSpades: Card = {
      symbol: { value: CardValue.Eight, numericValue: 8 },
      color: CardColor.Spades,
      index: 2
    };

    it('should allow same color play', () => {
      expect(isValidMove(eightHearts, sevenHearts)).toBe(true);
    });

    it('should allow same rank play', () => {
      expect(isValidMove(eightSpades, eightHearts)).toBe(true);
    });

    it('should not allow different color and rank', () => {
      expect(isValidMove(eightSpades, sevenHearts)).toBe(false);
    });
  });

  describe('getDrawCount', () => {
    it('should return 2 for Seven', () => {
      const seven: Card = {
        symbol: { value: CardValue.Seven, numericValue: 7 },
        color: CardColor.Hearts,
        index: 0
      };
      expect(getDrawCount(seven, 0)).toBe(2);
    });

    it('should return 4 for King of Spades', () => {
      const kingSpades: Card = {
        symbol: { value: CardValue.King, numericValue: 13 },
        color: CardColor.Spades,
        index: 0
      };
      expect(getDrawCount(kingSpades, 0)).toBe(4);
    });

    it('should stack draw counts', () => {
      const seven: Card = {
        symbol: { value: CardValue.Seven, numericValue: 7 },
        color: CardColor.Hearts,
        index: 0
      };
      expect(getDrawCount(seven, 2)).toBe(4);
    });
  });
});
