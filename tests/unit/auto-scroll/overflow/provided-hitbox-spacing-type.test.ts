/**
 * Unit tests of auto-scroll past an edge: provided hitbox spacing type.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { expect, it } from 'vitest';
import { type unsafeOverflowAutoScrollForElements } from '../../../../src/auto-scroll/unsafe-overflow/element.ts';

type GetOverflowFn = Parameters<typeof unsafeOverflowAutoScrollForElements>[0]['getOverflow'];
type ProvidedHitboxSpacing = ReturnType<GetOverflowFn>;

/** The type checker is what tests the argument. */
function accept(spacing: ProvidedHitboxSpacing): void {
	expect(spacing).toBeTypeOf('object');
}

it('should allow to main axis edge', () => {
	accept({ forTopEdge: { top: 5 } });
	accept({ forRightEdge: { right: 5 } });
	accept({ forBottomEdge: { bottom: 5 } });
	accept({ forLeftEdge: { left: 5 } });
});

it('should allow cross axis definitions', () => {
	accept({ forTopEdge: { top: 100, left: 2, right: 3 } });
	accept({
		forRightEdge: { right: 100, top: 2, bottom: 3 }
	});
	accept({
		forBottomEdge: { bottom: 100, left: 2, right: 3 }
	});
	accept({ forLeftEdge: { left: 100, top: 2, bottom: 3 } });
});

it('should not allow stretching back into the element', () => {
	// @ts-expect-error
	accept({ forTopEdge: { top: 100, bottom: 10 } });
	// @ts-expect-error
	accept({ forRightEdge: { right: 100, left: 2 } });
	// @ts-expect-error
	accept({ forBottomEdge: { bottom: 100, top: 3 } });
	// @ts-expect-error
	accept({ forLeftEdge: { left: 100, right: 4 } });
});
