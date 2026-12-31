/**
 * Unit tests of automatic scrolling: provided hitbox spacing type, outside of the element.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { expect, it } from 'vitest';
import { type unsafeOverflowAutoScrollForElements } from '../../../../src/auto-scroll/overflow/for-elements.ts';

const isEqual = <T>(_value: T): void => {
	expect(true).toBe(true);
};

type GetOverflowFn = Parameters<typeof unsafeOverflowAutoScrollForElements>[0]['getOverflow'];
type ProvidedHitboxSpacing = ReturnType<GetOverflowFn>;

it('should allow to main axis edge', () => {
	isEqual<ProvidedHitboxSpacing>({ forTopEdge: { top: 5 } });
	isEqual<ProvidedHitboxSpacing>({ forRightEdge: { right: 5 } });
	isEqual<ProvidedHitboxSpacing>({ forBottomEdge: { bottom: 5 } });
	isEqual<ProvidedHitboxSpacing>({ forLeftEdge: { left: 5 } });
});

it('should allow cross axis definitions', () => {
	isEqual<ProvidedHitboxSpacing>({ forTopEdge: { top: 100, left: 2, right: 3 } });
	isEqual<ProvidedHitboxSpacing>({ forRightEdge: { right: 100, top: 2, bottom: 3 } });
	isEqual<ProvidedHitboxSpacing>({ forBottomEdge: { bottom: 100, left: 2, right: 3 } });
	isEqual<ProvidedHitboxSpacing>({ forLeftEdge: { left: 100, top: 2, bottom: 3 } });
});

it('should not allow stretching back into the element', () => {
	// @ts-expect-error
	isEqual<ProvidedHitboxSpacing>({ forTopEdge: { top: 100, bottom: 10 } });
	// @ts-expect-error
	isEqual<ProvidedHitboxSpacing>({ forRightEdge: { right: 100, left: 2 } });
	// @ts-expect-error
	isEqual<ProvidedHitboxSpacing>({ forBottomEdge: { bottom: 100, top: 3 } });
	// @ts-expect-error
	isEqual<ProvidedHitboxSpacing>({ forLeftEdge: { left: 100, right: 4 } });
});
