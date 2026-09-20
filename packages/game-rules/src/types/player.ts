import type { Card } from './card';

export type ID = string;

export interface Player {
    id: ID;
    name: string;
    color: string;
    inHand: Card[];
}
