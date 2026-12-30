/**
 * Unit tests of the honey pot: external adapter should not use honey pot.
 *
 * Modified from Atlassian's Pragmatic drag and drop (NOTICE).
 * @module
 */
import { afterEach, expect, it } from 'vitest';
import { fireEvent } from '@testing-library/dom';

import { monitorForExternal } from '../../../src/external/monitor-for-external.ts';
import { nativeDrag, reset } from '../harness.ts';
import { findHoneyPot } from './harness.ts';

afterEach(reset);

it('should not apply the honey pot fix for external drags', () => {
	const ordered: string[] = [];
	const cleanup = monitorForExternal({
		onDragStart: () => ordered.push('monitor:start'),
		onDropTargetChange: () => ordered.push('monitor:change'),
		onDrop: () => ordered.push('monitor:drop')
	});

	nativeDrag.startExternal({ items: [{ type: 'text/plain', data: 'Hello' }] });
	expect(ordered).toEqual(['monitor:start']);
	ordered.length = 0;

	expect(findHoneyPot()).toBeFalsy();

	fireEvent.dragEnd(document.body);

	expect(ordered).toEqual(['monitor:drop']);

	expect(findHoneyPot()).toBe(null);

	cleanup();
});
