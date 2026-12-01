import { afterNextRender, AfterContentChecked, Directive, effect, ElementRef, inject, input } from '@angular/core';
import { escapeRegExp, isDefined } from './utils';

/** Highlights the search term in an option's text. Accepts the search term; should be used on the option element. */
@Directive({
	selector: '[ngOptionHighlight]',
	standalone: true,
})
export class NgOptionHighlightDirective implements AfterContentChecked {
	private readonly element: HTMLElement = inject(ElementRef<HTMLElement>).nativeElement;

	/** Search term to highlight in the host element's text content. */
	public readonly term = input<string>('', { alias: 'ngOptionHighlight' });

	private initialized = false;
	private isHighlighted = false;
	private originalNodes: Node[] = [];
	private lastContent: string | null = null;
	private lastTerm: string | null = null;

	private readonly _syncTermEffect = effect(() => {
		this.term();
		this._syncHighlight();
	});

	private readonly _afterInitialRender = afterNextRender(() => {
		this.initialized = true;
		this._syncHighlight();
	});

	ngAfterContentChecked(): void {
		this._syncHighlight();
	}

	private _syncHighlight(): void {
		if (!this.initialized) {
			return;
		}

		const sourceNodes = this.isHighlighted ? this.originalNodes : (Array.from(this.element.childNodes) as Node[]);
		const rawTerm = this.term();
		const normalizedTerm = isDefined(rawTerm) ? String(rawTerm).trim() : '';
		const content = this._readContentSignature(sourceNodes);

		if (content === this.lastContent && normalizedTerm === this.lastTerm) {
			return;
		}

		this.lastContent = content;
		this.lastTerm = normalizedTerm;

		if (!normalizedTerm || !content) {
			this._restoreOriginalNodes();
			return;
		}

		const alternationString = escapeRegExp(normalizedTerm).replace(/\s+/g, '|');
		const termRegex = new RegExp(alternationString, 'gi');
		const doc = this.element.ownerDocument;
		const fragment = doc.createDocumentFragment();
		for (const node of sourceNodes) {
			fragment.appendChild(node.cloneNode(true));
		}

		let matched = false;
		for (const child of Array.from(fragment.childNodes)) {
			if (this._highlightNode(child, termRegex, doc)) {
				matched = true;
			}
		}

		if (!matched) {
			this._restoreOriginalNodes();
			return;
		}

		if (!this.isHighlighted) {
			this.originalNodes = sourceNodes;
		}
		this.element.replaceChildren(fragment);
		this.isHighlighted = true;
	}

	private _readContentSignature(nodes: Node[]): string {
		if (nodes.length === 1 && nodes[0].nodeType === Node.TEXT_NODE) {
			return (nodes[0] as Text).data;
		}

		let signature = '';
		for (const node of nodes) {
			if (node.nodeType === Node.TEXT_NODE) {
				signature += (node as Text).data;
			} else if (node.nodeType === Node.ELEMENT_NODE) {
				signature += (node as Element).outerHTML;
			}
		}
		return signature;
	}

	private _highlightNode(node: Node, termRegex: RegExp, doc: Document): boolean {
		if (node.nodeType === Node.TEXT_NODE) {
			const text = (node as Text).data;
			if (!text) {
				return false;
			}

			termRegex.lastIndex = 0;
			let match = termRegex.exec(text);
			if (!match) {
				return false;
			}

			const fragment = doc.createDocumentFragment();
			let lastIndex = 0;
			while (match) {
				if (match.index > lastIndex) {
					fragment.appendChild(doc.createTextNode(text.slice(lastIndex, match.index)));
				}
				const span = doc.createElement('span');
				span.className = 'highlighted';
				span.textContent = match[0];
				fragment.appendChild(span);
				lastIndex = match.index + match[0].length;
				match = termRegex.exec(text);
			}
			if (lastIndex < text.length) {
				fragment.appendChild(doc.createTextNode(text.slice(lastIndex)));
			}

			node.parentNode?.replaceChild(fragment, node);
			return true;
		}

		if (node.nodeType === Node.ELEMENT_NODE) {
			let matched = false;
			for (const child of Array.from(node.childNodes)) {
				if (this._highlightNode(child, termRegex, doc)) {
					matched = true;
				}
			}
			return matched;
		}

		return false;
	}

	private _restoreOriginalNodes(): void {
		if (!this.isHighlighted) {
			return;
		}
		this.element.replaceChildren(...this.originalNodes);
		this.originalNodes = [];
		this.isHighlighted = false;
	}
}
