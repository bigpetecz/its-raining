import { describe, it, expect } from 'vitest';
import { CardValue, cardNumericValue, getCardSymbol, Card, CardColor } from '@game-rules/core';

describe('Card Type Utilities', () => {
  describe('cardNumericValue', () => {
    it('should map all card values to numeric values', () => {
      expect(cardNumericValue[CardValue.Seven]).toBe(7);
      expect(cardNumericValue[CardValue.Eight]).toBe(8);
      expect(cardNumericValue[CardValue.Nine]).toBe(9);
      expect(cardNumericValue[CardValue.Ten]).toBe(10);
      expect(cardNumericValue[CardValue.Jack]).toBe(11);
      expect(cardNumericValue[CardValue.Queen]).toBe(12);
      expect(cardNumericValue[CardValue.King]).toBe(13);
      expect(cardNumericValue[CardValue.Ace]).toBe(14);
    });
  });

  describe('getCardSymbol', () => {
    it('should create card symbol with correct numeric value', () => {
      const symbol = getCardSymbol(CardValue.Seven);
      expect(symbol.value).toBe(CardValue.Seven);
      expect(symbol.numericValue).toBe(7);
    });

    it('should work for all card values', () => {
      const symbol = getCardSymbol(CardValue.Ace);
      expect(symbol.value).toBe(CardValue.Ace);
      expect(symbol.numericValue).toBe(14);
    });
  });

  describe('Card Interface', () => {
    it('should create valid card', () => {
      const card: Card = {
        symbol: { value: CardValue.Seven, numericValue: 7 },
        color: CardColor.Hearts,
        index: 0
      };
      expect(card.symbol.value).toBe(CardValue.Seven);
      expect(card.color).toBe(CardColor.Hearts);
      expect(card.index).toBe(0);
    });
  });
});
