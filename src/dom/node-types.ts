/**
 * What kind of node an event's target is, whichever window it belongs to: `instanceof` only knows
 * the nodes of the window the code runs in.
 * @module
 */
const HTMLNamespace = 'http://www.w3.org/1999/xhtml';

export function isNode(target: EventTarget): target is Node {
	return 'nodeType' in target;
}

export function isElement(target: EventTarget | null): target is Element {
	return target != null && isNode(target) && target.nodeType === 1;
}

export function isText(target: EventTarget | null): target is Text {
	return target != null && isNode(target) && target.nodeType === 3;
}

export function isHTMLElement(target: EventTarget | null): target is HTMLElement {
	return isElement(target) && target.namespaceURI === HTMLNamespace;
}

export function isIFrame(target: EventTarget | null): target is HTMLIFrameElement {
	return isHTMLElement(target) && target.localName === 'iframe';
}
