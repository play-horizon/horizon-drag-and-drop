/**
 * What NOTICE says of the original library: the commit whose changes we have looked at, where the
 * next search starts, and the versions of the packages this one comes from.
 * @module
 */

const commitPattern = /up to commit ([0-9a-f]{40})\n\([^)]*\)/;
const packagePattern = /^( +@atlaskit\/pragmatic-drag-and-drop)(?:-([a-z-]+))? \S+$/gm;

/** @throws When NOTICE doesn't name the commit. */
export function readCommit(notice: string): string {
	const commit = commitPattern.exec(notice)?.[1];
	if (commit === undefined) {
		throw new Error("NOTICE doesn't name the commit of the original.");
	}
	return commit;
}

/** The folders of the packages NOTICE lists, in the original's repository. */
export function readPackages(notice: string): string[] {
	return [...notice.matchAll(packagePattern)].map(([, , name]) => toFolder(name));
}

/**
 * NOTICE, once it names another commit.
 *
 * @param day The day of the commit, as `YYYY-MM-DD`.
 * @param readVersion Gives the version of the package in a folder.
 */
export function moveOrigin(
	notice: string,
	commit: string,
	day: string,
	readVersion: (folder: string) => string
): string {
	const longDay = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(
		new Date(day)
	);
	return notice
		.replace(commitPattern, `up to commit ${commit}\n(${longDay})`)
		.replaceAll(packagePattern, (_line, start: string, name?: string) =>
			[start, ...(name === undefined ? [] : [`-${name}`]), ` ${readVersion(toFolder(name))}`].join(
				''
			)
		);
}

function toFolder(name: string | undefined): string {
	return `packages/${name ?? 'core'}`;
}
