/**
 * A hidden X screen, and its pointer. Each worker has its own, so that tests can run at the same
 * time and never touch the desktop they are run from.
 * @module
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import type { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

export type Point = { x: number; y: number };

export type Screen = {
	/** The environment that opens a program on this screen. */
	env: Record<string, string>;
	/** Sends a command to `pointer.py`, and gives its answer. */
	send: (command: string) => Promise<string>;
	close: () => Promise<void>;
};

/** Wide enough for a browser's window and the second one beside it. */
const size = '2100x900x24';

async function readLine(stream: Readable): Promise<string> {
	const [line] = await once(createInterface({ input: stream }), 'line');
	return String(line);
}

export async function openScreen(): Promise<Screen> {
	const server = spawn(
		'Xvfb',
		['-displayfd', '3', '-screen', '0', size, '-nolisten', 'tcp'],
		// Xvfb writes the number of the display it took to the file descriptor 3
		{ stdio: ['ignore', 'ignore', 'ignore', 'pipe'] }
	);
	const displayNumber = await readLine(server.stdio[3] as Readable);

	const { WAYLAND_DISPLAY: _desktop, ...inherited } = process.env;
	const env = {
		...(inherited as Record<string, string>),
		DISPLAY: `:${displayNumber}`,
		XDG_SESSION_TYPE: 'x11',
		GDK_BACKEND: 'x11',
		MOZ_ENABLE_WAYLAND: '0'
	};

	const script = fileURLToPath(new URL('./pointer.py', import.meta.url));
	const pointer = spawn('python3', [script], { env, stdio: ['pipe', 'pipe', 'inherit'] });
	const answers = createInterface({ input: pointer.stdout })[Symbol.asyncIterator]();

	return {
		env,
		async send(command) {
			pointer.stdin.write(`${command}\n`);
			const { value, done } = await answers.next();
			assert(!done, `the pointer's script stopped at "${command}"`);
			return value;
		},
		async close() {
			pointer.stdin.end();
			await once(pointer, 'exit');
			server.kill();
			await once(server, 'exit');
		}
	};
}
