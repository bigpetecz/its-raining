/**
 * Re-export game rules from shared package
 * This file is kept for backward compatibility
 * All implementations have been moved to @game-rules/core
 */
export {
  selectRandomColor,
  isSpecialCard,
  isValidMove,
  getDrawCount,
  canStackSpecialCard,
  getCardDescription
} from '@game-rules/core';
