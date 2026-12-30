/**
 * Reads a tree item's instruction out of a drop target's data.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { uniqueKey } from './instruction.ts';
import type { Instruction } from './instruction.ts';

/** The instruction `attachInstruction()` added to `userData`, or `null` if there is none. */
export function extractInstruction(userData: Record<string | symbol, unknown>): Instruction | null {
	return (userData[uniqueKey] as Instruction) ?? null;
}
