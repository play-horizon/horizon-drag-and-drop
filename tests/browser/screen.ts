/**
 * The screen the browser tests run on, and its real pointer: a drag between two windows is the
 * system's, and the events a browser is made to dispatch stay in one page.
 *
 * On Linux, each worker has a hidden X screen of its own, so that tests can run at the same time and
 * never touch the desktop they are run from. On macOS and Windows there is a single screen, the
 * desktop's.
 * @module
 */
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import type { Readable } from 'node:stream';
import { setTimeout } from 'node:timers/promises';
import { promisify } from 'node:util';
import robot from 'robotjs';

export type Point = { x: number; y: number };
export type Rectangle = Point & { width: number; height: number };

/** The smallest screen the tests run on, which is the one of GitHub's machines. */
const size = '1024x768x24';

/** A mouse tells the system where it is about this often, in milliseconds. */
const reportInterval = 8;

/**
 * How long a button is held before a drag, in milliseconds. On macOS, the browsers drag selected text
 * only when the pointer stayed still for 150 ms after the press: before that, its move selects.
 */
const holdTime = 200;

/** What its types leave out. */
type RobotOnLinux = typeof robot & { setXDisplayName: (name: string) => void };

export class Screen {
	#isPressed = false;

	private constructor() {
		robot.setMouseDelay(0);
	}

	static async open(): Promise<Screen> {
		if (process.platform === 'linux') {
			await openHiddenScreen();
		}
		if (robot.getAccessibilityPermission() === false) {
			throw new Error(
				'macOS keeps the pointer from this program: allow it in Privacy & Security, Accessibility'
			);
		}
		return new Screen();
	}

	get isPressed(): boolean {
		return this.#isPressed;
	}

	/** Moves the pointer to a point, and lasts as long as a mouse takes to tell of it. */
	async move({ x, y }: Point): Promise<void> {
		if (this.#isPressed) {
			robot.dragMouse(x, y);
		} else {
			robot.moveMouse(x, y);
		}
		await setTimeout(reportInterval);
	}

	press(): void {
		robot.mouseToggle('down');
		this.#isPressed = true;
	}

	/** Presses the button and holds the pointer still, as a hand does before it drags. */
	async pressAndHold(): Promise<void> {
		this.press();
		await setTimeout(holdTime);
	}

	release(): void {
		robot.mouseToggle('up');
		this.#isPressed = false;
	}

	pressEscape(): void {
		robot.keyTap('escape');
	}
}

/**
 * Starts a hidden X screen, for this process and the ones it starts. It ends with the last of them:
 * ended before, it would end them too.
 */
async function openHiddenScreen(): Promise<void> {
	const server = spawn(
		'Xvfb',
		['-displayfd', '3', '-screen', '0', size, '-nolisten', 'tcp', '-terminate'],
		// Xvfb writes the number of the display it took to the file descriptor 3
		{ stdio: ['ignore', 'ignore', 'ignore', 'pipe'] }
	);
	const output = server.stdio[3] as Readable;
	const [displayNumber] = await once(createInterface({ input: output }), 'line');
	output.destroy();
	server.unref();

	const display = `:${displayNumber}`;
	delete process.env.WAYLAND_DISPLAY;
	Object.assign(process.env, {
		DISPLAY: display,
		XDG_SESSION_TYPE: 'x11',
		GDK_BACKEND: 'x11',
		MOZ_ENABLE_WAYLAND: '0'
	});

	// it would try the display 0 first, which can be the desktop's
	(robot as RobotOnLinux).setXDisplayName(display);
	// it stays connected from its first call on, which keeps the screen open between two browsers
	robot.getMousePos();
}

/** Puts the front window of a macOS application somewhere, with the system's own scripting. */
export async function placeFrontWindow(
	application: string,
	{ x, y, width, height }: Rectangle
): Promise<void> {
	const script = `tell application "System Events" to tell window 1 of process "${application}"
		set position to {${x}, ${y}}
		set size to {${width}, ${height}}
	end tell`;
	await promisify(execFile)('osascript', ['-e', script]);
}
