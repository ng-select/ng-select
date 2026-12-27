import { afterNextRender, AfterContentChecked, Directive, effect, ElementRef, inject, input, OnDestroy } from '@angular/core';
import { escapeRegExp, isDefined } from './utils';

interface HighlightedText {
	/** Text node owned by the consumer's template; stays in the DOM holding only the text before the first match. */
	node: Text;
	/** Full text of the node before highlighting. */
	text: string;
	/** Nodes rendered after `node` to display the rest of the text. */
	added: ChildNode[];
}

/** Hosts of all directives; when nested, each text belongs to its closest host. */
const highlightHosts = new WeakSet<Node>();

/** Highlights the search term in an option's text. Accepts the search term; should be used on the option element. */
@Directive({
	selector: '[ngOptionHighlight]',
	standalone: true,
})
export class NgOptionHighlightDirective implements AfterContentChecked, OnDestroy {
	private readonly element: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;

	/** Search term to highlight in the host element's text content. */
	public readonly term = input<string>('', { alias: 'ngOptionHighlight' });

	private highlightedTexts: HighlightedText[] = [];
	private lastTerm: string | null = null;
	/** Reports content changes made by anyone but this directive; created in the browser only. */
	private contentObserver: MutationObserver | null = null;

	private readonly _syncTermEffect = effect(() => {
		this.term();
		this._syncHighlight();
	});

	private readonly _afterInitialRender = afterNextRender(() => {
		this.contentObserver = new MutationObserver((mutations) => this._syncHighlight(mutations));
		this._syncHighlight();
	});

	constructor() {
		highlightHosts.add(this.element);
	}

	ngAfterContentChecked(): void {
		this._syncHighlight();
	}

	ngOnDestroy(): void {
		this.contentObserver?.disconnect();
		highlightHosts.delete(this.element);
		this.highlightedTexts = [];
	}

	private _syncHighlight(deliveredMutations: MutationRecord[] = []): void {
		if (!this.contentObserver) {
			return;
		}

		const rawTerm = this.term();
		const normalizedTerm = isDefined(rawTerm) ? String(rawTerm).trim() : '';
		const mutations = [...deliveredMutations, ...this.contentObserver.takeRecords()].filter(({ target }) => this._ownsNode(target));

		if (normalizedTerm === this.lastTerm && mutations.length === 0) {
			return;
		}

		this.lastTerm = normalizedTerm;

		// Disconnected while rendering so the observer never reports our own changes
		this.contentObserver.disconnect();
		this._removeHighlight(mutations);

		if (!normalizedTerm) {
			return;
		}

		const alternationString = escapeRegExp(normalizedTerm).replace(/\s+/g, '|');
		this._highlightNode(this.element, new RegExp(alternationString, 'gi'));
		this.contentObserver.observe(this.element, { characterData: true, childList: true, subtree: true });
	}

	private _ownsNode(node: Node): boolean {
		let current: Node | null = node;
		while (current && !highlightHosts.has(current)) {
			current = current.parentNode;
		}
		return !current || current === this.element;
	}

	private _highlightNode(node: Node, termRegex: RegExp): void {
		if (node.nodeType === Node.TEXT_NODE) {
			this._highlightText(node as Text, termRegex);
		} else if (node.nodeType === Node.ELEMENT_NODE) {
			for (const child of Array.from(node.childNodes)) {
				if (!highlightHosts.has(child)) {
					this._highlightNode(child, termRegex);
				}
			}
		}
	}

	private _highlightText(node: Text, termRegex: RegExp): void {
		const text = node.data;
		const matches = Array.from(text.matchAll(termRegex));
		if (matches.length === 0) {
			return;
		}

		const doc = this.element.ownerDocument;
		const added: ChildNode[] = [];
		matches.forEach((match, i) => {
			const span = doc.createElement('span');
			span.className = 'highlighted';
			span.textContent = match[0];
			added.push(span);

			const textAfterMatch = text.slice(match.index + match[0].length, matches[i + 1]?.index);
			if (textAfterMatch) {
				added.push(doc.createTextNode(textAfterMatch));
			}
		});

		node.data = text.slice(0, matches[0].index);
		node.after(...added);
		this.highlightedTexts.push({ node, text, added });
	}

	private _removeHighlight(mutations: MutationRecord[]): void {
		const rewrittenNodes = new Set(mutations.filter(({ type }) => type === 'characterData').map(({ target }) => target));

		for (const { node, text, added } of this.highlightedTexts) {
			added.forEach((addedNode) => addedNode.remove());
			// A rewritten node already holds its new text
			if (!rewrittenNodes.has(node)) {
				node.data = text;
			}
		}
		this.highlightedTexts = [];
	}
}
