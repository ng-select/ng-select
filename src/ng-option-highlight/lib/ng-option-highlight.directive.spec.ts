import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { beforeEach, describe, expect, it } from 'vitest';
import { NgOptionHighlightDirective } from './ng-option-highlight.directive';

@Component({
	template: `
		<span id="test1" [ngOptionHighlight]="term">My text is highlighted</span>
		<span id="test2" [ngOptionHighlight]="term">My text is not highlighted</span>
		<span id="test3" [ngOptionHighlight]="term">Multiple text is highlighted</span>
		<span id="test4" [ngOptionHighlight]="term">My ťëxť is highlighted text</span>
		@if (showNew) {
			<span id="test5" [ngOptionHighlight]="term">New label</span>
		}
		<span id="test6" [ngOptionHighlight]="term">+My text is) high\\lighted</span>
	`,
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [NgOptionHighlightDirective],
})
class TestComponent {
	term: string;
	showNew = false;
}

@Component({
	template: `
		<span id="bound-label" [ngOptionHighlight]="term">{{ label }}</span>
		<span id="nested-label" [ngOptionHighlight]="term"
			><b>{{ label }}</b></span
		>
		<span id="mixed-label" [ngOptionHighlight]="term"
			>Fruit: <b>{{ label }}</b></span
		>
		@for (item of items; track $index) {
			<span class="filtered-option" [ngOptionHighlight]="term">{{ item.name }}</span>
		}
	`,
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [NgOptionHighlightDirective],
})
class RecycledLabelTestComponent {
	term: string;
	label = 'Apple';
	items = [{ name: 'Apple' }, { name: 'Banana' }, { name: 'Cherry' }];
}

@Component({
	template: `<span id="onpush-label" [ngOptionHighlight]="term()">{{ label() }}</span>`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [NgOptionHighlightDirective],
})
class OnPushSignalLabelTestComponent {
	readonly term = signal('');
	readonly label = signal('');
}

@Component({
	template: `
		<span id="interactive-label" [ngOptionHighlight]="term()">
			<button (click)="hits.set(hits() + 1)">{{ label() }}</button>
		</span>
		<span id="conditional-label" [ngOptionHighlight]="term()"
			>{{ label() }}
			@if (code()) {
				({{ code() }})
			}
		</span>
		<span id="list-label" [ngOptionHighlight]="term()">
			@for (part of parts(); track part) {
				{{ part }}
			}
		</span>
		<span id="embedded-label" [ngOptionHighlight]="term()">
			@if (true) {
				{{ detail() }}
			}
		</span>
		<span id="outer-label" [ngOptionHighlight]="term()">
			<i>{{ label() }}</i>
			<b id="inner-label" [ngOptionHighlight]="innerTerm()">{{ label() }}</b>
		</span>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [NgOptionHighlightDirective],
})
class LiveContentTestComponent {
	readonly term = signal('');
	readonly label = signal('Apple');
	readonly code = signal('');
	readonly parts = signal(['Apple', 'Apricot']);
	readonly detail = signal('Apple');
	readonly innerTerm = signal('');
	readonly hits = signal(0);
}

/**
 * Zone/zoneless parity shim (same as ng-select's testing/helpers.ts): in a zoneless
 * TestBed, fixture.detectChanges() only renders views Angular knows are dirty, so plain
 * test-property mutations would be skipped by the render pass and then flagged NG0100 by
 * the checkNoChanges pass (angular/angular#59082). Marking the root view dirty first
 * restores identical semantics in both lanes.
 */
function applyZonelessFixtureCompat<T>(fixture: ComponentFixture<T>): ComponentFixture<T> {
	const originalDetectChanges = fixture.detectChanges.bind(fixture);
	fixture.detectChanges = (checkNoChanges?: boolean) => {
		fixture.changeDetectorRef.markForCheck();
		originalDetectChanges(checkNoChanges);
	};
	return fixture;
}

describe('NgOptionHighlightDirective', () => {
	let fixture: ComponentFixture<TestComponent>;

	beforeEach(() => {
		fixture = applyZonelessFixtureCompat(
			TestBed.configureTestingModule({
				imports: [TestComponent],
			}).createComponent(TestComponent),
		);

		fixture.detectChanges();
	});

	it('should have five elements with highlight directive', () => {
		const highlightDirectives = fixture.debugElement.queryAll(By.directive(NgOptionHighlightDirective));
		expect(highlightDirectives.length).toBe(5);
	});

	it('should have one element with highlighted text when term matching', () => {
		const span = fixture.debugElement.query(By.css('#test1'));
		fixture.componentInstance.term = 'is high';
		fixture.detectChanges();
		expect(span.nativeElement.querySelectorAll('.highlighted')[0].innerHTML).toBe('is');
		expect(span.nativeElement.querySelectorAll('.highlighted')[1].innerHTML).toBe('high');
		expect(span.nativeElement.textContent).toBe('My text is highlighted');
	});

	it('should have one element with no highlighted text when term not matching', () => {
		const span = fixture.debugElement.query(By.css('#test2'));
		fixture.componentInstance.term = 'non matching';
		fixture.detectChanges();
		expect(span.nativeElement.querySelector('.highlighted')).toBeNull();
		expect(span.nativeElement.innerHTML).toBe('My text is not highlighted');
	});

	it('should have multiple elements with highlighted text when term matching', () => {
		const span = fixture.debugElement.query(By.css('#test3'));
		fixture.componentInstance.term = 'Multiple text highlighted';
		fixture.detectChanges();
		expect(span.nativeElement.querySelectorAll('.highlighted')[0].innerHTML).toBe('Multiple');
		expect(span.nativeElement.querySelectorAll('.highlighted')[1].innerHTML).toBe('text');
		expect(span.nativeElement.querySelectorAll('.highlighted')[2].innerHTML).toBe('highlighted');
		expect(span.nativeElement.textContent).toBe('Multiple text is highlighted');
	});

	it('Highlights special characters', () => {
		const span = fixture.debugElement.query(By.css('#test4'));
		fixture.componentInstance.term = 'ťëxť';
		fixture.detectChanges();
		expect(span.nativeElement.querySelector('.highlighted').innerHTML).toBe('ťëxť');
		expect(span.nativeElement.textContent).toBe('My ťëxť is highlighted text');
	});

	it('should highlight text when label changed', async () => {
		fixture.componentInstance.term = 'new';
		fixture.detectChanges();
		fixture.componentInstance.showNew = true;
		fixture.detectChanges();
		await fixture.whenRenderingDone();
		const span = fixture.debugElement.query(By.css('#test5'));
		expect(span.nativeElement.querySelector('.highlighted').innerHTML).toBe('New');
		expect(span.nativeElement.textContent).toBe('New label');
	});

	it('should highlight text with a special character at the beginning of the term', () => {
		const span = fixture.debugElement.query(By.css('#test6'));

		fixture.componentInstance.term = '+My text';
		fixture.detectChanges();
		expect(span.nativeElement.querySelectorAll('.highlighted')[0].innerHTML).toBe('+My');
		expect(span.nativeElement.querySelectorAll('.highlighted')[1].innerHTML).toBe('text');
		expect(span.nativeElement.textContent).toBe('+My text is) high\\lighted');
	});

	it('should highlight text with a special character at the end of the term', () => {
		const span = fixture.debugElement.query(By.css('#test6'));

		fixture.componentInstance.term = 'is)';
		fixture.detectChanges();
		expect(span.nativeElement.querySelectorAll('.highlighted')[0].innerHTML).toBe('is)');
		expect(span.nativeElement.textContent).toBe('+My text is) high\\lighted');
	});

	it('should highlight text with a special character in the middle of the term', () => {
		const span = fixture.debugElement.query(By.css('#test6'));

		fixture.componentInstance.term = 'high\\l';
		fixture.detectChanges();
		expect(span.nativeElement.querySelectorAll('.highlighted')[0].innerHTML).toBe('high\\l');
		expect(span.nativeElement.textContent).toBe('+My text is) high\\lighted');
	});
});

describe('NgOptionHighlightDirective with recycled content', () => {
	let fixture: ComponentFixture<RecycledLabelTestComponent>;

	beforeEach(() => {
		fixture = applyZonelessFixtureCompat(
			TestBed.configureTestingModule({
				imports: [RecycledLabelTestComponent],
			}).createComponent(RecycledLabelTestComponent),
		);

		fixture.detectChanges();
	});

	it('should highlight the current label when the label and term change together', () => {
		fixture.componentInstance.term = 'ch';
		fixture.componentInstance.label = 'Cherry';
		fixture.detectChanges();

		const span = fixture.debugElement.query(By.css('#bound-label'));
		expect(span.nativeElement.textContent).toBe('Cherry');
		expect(span.nativeElement.querySelectorAll('.highlighted')).toHaveLength(1);
		expect(span.nativeElement.querySelector('.highlighted').innerHTML).toBe('Ch');
	});

	it('should update the highlighted label synchronously when only the label changes', () => {
		fixture.componentInstance.term = 'ch';
		fixture.detectChanges();

		fixture.componentInstance.label = 'Cherry';
		fixture.detectChanges();

		const span = fixture.debugElement.query(By.css('#bound-label'));
		expect(span.nativeElement.textContent).toBe('Cherry');
		expect(span.nativeElement.querySelectorAll('.highlighted')).toHaveLength(1);
		expect(span.nativeElement.querySelector('.highlighted').innerHTML).toBe('Ch');

		fixture.componentInstance.label = 'Chili';
		fixture.detectChanges();

		expect(span.nativeElement.textContent).toBe('Chili');
		expect(span.nativeElement.querySelectorAll('.highlighted')).toHaveLength(1);
		expect(span.nativeElement.querySelector('.highlighted').innerHTML).toBe('Ch');
	});

	it('should restore the plain label when the term is cleared or no longer matches', () => {
		fixture.componentInstance.term = 'ch';
		fixture.componentInstance.label = 'Cherry';
		fixture.detectChanges();

		fixture.componentInstance.label = 'Apple';
		fixture.detectChanges();

		const span = fixture.debugElement.query(By.css('#bound-label'));
		expect(span.nativeElement.innerHTML).toBe('Apple');
		expect(span.nativeElement.querySelector('.highlighted')).toBeNull();

		fixture.componentInstance.label = 'Cherry';
		fixture.detectChanges();
		expect(span.nativeElement.querySelector('.highlighted').innerHTML).toBe('Ch');

		fixture.componentInstance.term = '';
		fixture.detectChanges();
		expect(span.nativeElement.innerHTML).toBe('Cherry');
		expect(span.nativeElement.querySelector('.highlighted')).toBeNull();
	});

	it('should render the current item label when index-tracked views are reused', () => {
		fixture.componentInstance.term = 'ch';
		fixture.detectChanges();

		fixture.componentInstance.items = [{ name: 'Cherry' }];
		fixture.detectChanges();

		const options = fixture.debugElement.queryAll(By.css('.filtered-option'));
		expect(options.length).toBe(1);
		expect(options[0].nativeElement.textContent).toBe('Cherry');
		expect(options[0].nativeElement.querySelectorAll('.highlighted')).toHaveLength(1);
		expect(options[0].nativeElement.querySelector('.highlighted').innerHTML).toBe('Ch');

		fixture.componentInstance.term = 'a';
		fixture.componentInstance.items = [{ name: 'Apple' }, { name: 'Banana' }];
		fixture.detectChanges();

		const nextOptions = fixture.debugElement.queryAll(By.css('.filtered-option'));
		expect(nextOptions.length).toBe(2);
		expect(nextOptions[0].nativeElement.textContent).toBe('Apple');
		expect(nextOptions[0].nativeElement.querySelector('.highlighted').innerHTML).toBe('A');
	});

	it('should preserve nested markup without matching HTML tag names', () => {
		fixture.componentInstance.term = 'ch';
		fixture.componentInstance.label = 'Cherry';
		fixture.detectChanges();

		const span = fixture.debugElement.query(By.css('#nested-label'));
		expect(span.nativeElement.innerHTML).toBe('<b><span class="highlighted">Ch</span>erry</b>');
		expect(span.nativeElement.textContent).toBe('Cherry');

		fixture.componentInstance.term = 'b';
		fixture.detectChanges();
		expect(span.nativeElement.innerHTML).toBe('<b>Cherry</b>');
		expect(span.nativeElement.querySelector('.highlighted')).toBeNull();

		fixture.componentInstance.label = 'Berry';
		fixture.detectChanges();
		expect(span.nativeElement.innerHTML).toBe('<b><span class="highlighted">B</span>erry</b>');
	});

	it('should ignore whitespace-only search terms and preserve HTML special characters', () => {
		fixture.componentInstance.label = 'A & B < C';
		fixture.componentInstance.term = '   ';
		fixture.detectChanges();

		const span = fixture.debugElement.query(By.css('#bound-label'));
		expect(span.nativeElement.textContent).toBe('A & B < C');
		expect(span.nativeElement.querySelector('.highlighted')).toBeNull();

		fixture.componentInstance.term = 'amp';
		fixture.detectChanges();
		expect(span.nativeElement.querySelector('.highlighted')).toBeNull();

		fixture.componentInstance.term = ' & ';
		fixture.detectChanges();
		expect(span.nativeElement.querySelectorAll('.highlighted')).toHaveLength(1);
		expect(span.nativeElement.querySelector('.highlighted').textContent).toBe('&');
		expect(span.nativeElement.textContent).toBe('A & B < C');
	});

	it('should highlight mixed text and nested element nodes when the label changes', () => {
		fixture.componentInstance.term = 'fr ch';
		fixture.componentInstance.label = 'Cherry';
		fixture.detectChanges();

		const span = fixture.debugElement.query(By.css('#mixed-label'));
		expect(span.nativeElement.innerHTML).toBe('<span class="highlighted">Fr</span>uit: <b><span class="highlighted">Ch</span>erry</b>');
	});
});

describe('NgOptionHighlightDirective with OnPush signals', () => {
	it('should update highlighted signal-bound labels in an OnPush component', () => {
		const fixture = TestBed.configureTestingModule({
			imports: [OnPushSignalLabelTestComponent],
		}).createComponent(OnPushSignalLabelTestComponent);
		fixture.detectChanges();

		const span: HTMLElement = fixture.nativeElement.querySelector('#onpush-label');
		expect(span.textContent).toBe('');

		fixture.componentInstance.term.set('ch');
		fixture.componentInstance.label.set('Cherry');
		fixture.detectChanges();
		expect(span.innerHTML).toBe('<span class="highlighted">Ch</span>erry');

		fixture.componentInstance.label.set('Chili');
		fixture.detectChanges();
		expect(span.innerHTML).toBe('<span class="highlighted">Ch</span>ili');
	});
});

describe('NgOptionHighlightDirective with live content', () => {
	let fixture: ComponentFixture<LiveContentTestComponent>;
	let component: LiveContentTestComponent;

	const query = (selector: string): HTMLElement => fixture.nativeElement.querySelector(selector);
	const visibleText = (selector: string): string => query(selector).textContent.replace(/\s+/g, ' ').trim();

	beforeEach(() => {
		fixture = TestBed.configureTestingModule({
			imports: [LiveContentTestComponent],
		}).createComponent(LiveContentTestComponent);
		component = fixture.componentInstance;
		fixture.detectChanges();
	});

	it('should keep event bindings of nested elements while highlighting', () => {
		query('#interactive-label button').click();
		expect(component.hits()).toBe(1);

		component.term.set('App');
		fixture.detectChanges();
		expect(query('#interactive-label button').innerHTML).toBe('<span class="highlighted">App</span>le');
		query('#interactive-label button').click();
		expect(component.hits()).toBe(2);

		component.term.set('');
		fixture.detectChanges();
		expect(query('#interactive-label button').innerHTML).toBe('Apple');
		query('#interactive-label button').click();
		expect(component.hits()).toBe(3);
	});

	it('should keep nested elements in place and focused while the term changes', () => {
		const button = query('#interactive-label button');
		button.focus();

		for (const term of ['a', 'app', 'le', 'none', '']) {
			component.term.set(term);
			fixture.detectChanges();
			expect(query('#interactive-label button')).toBe(button);
			expect(document.activeElement).toBe(button);
			expect(button.textContent).toBe('Apple');
		}
	});

	it('should keep the new label when the label changes and the term is cleared together', () => {
		component.term.set('app');
		fixture.detectChanges();
		expect(query('#interactive-label button').innerHTML).toBe('<span class="highlighted">App</span>le');

		component.label.set('Cherry');
		component.term.set('');
		fixture.detectChanges();
		expect(query('#interactive-label button').innerHTML).toBe('Cherry');
	});

	it('should keep event bindings of nested elements when the label changes while highlighted', () => {
		const button = query('#interactive-label button');
		component.term.set('ap');
		fixture.detectChanges();

		component.label.set('Grape');
		fixture.detectChanges();
		expect(query('#interactive-label button')).toBe(button);
		expect(button.innerHTML).toBe('Gr<span class="highlighted">ap</span>e');

		button.click();
		expect(component.hits()).toBe(1);
		button.querySelector<HTMLElement>('.highlighted').click();
		expect(component.hits()).toBe(2);
	});

	it('should render a new label that equals the unhighlighted part of the previous one', () => {
		component.term.set('pple');
		fixture.detectChanges();
		expect(query('#interactive-label button').innerHTML).toBe('A<span class="highlighted">pple</span>');

		component.label.set('A');
		fixture.detectChanges();
		expect(query('#interactive-label button').innerHTML).toBe('A');
	});

	it('should clear a highlighted label when it becomes empty', () => {
		component.term.set('app');
		fixture.detectChanges();

		component.label.set('');
		fixture.detectChanges();
		expect(query('#interactive-label button').innerHTML).toBe('');
	});

	it('should add and remove conditional text while highlighted', () => {
		component.term.set('a');
		fixture.detectChanges();

		component.code.set('AB');
		fixture.detectChanges();
		expect(visibleText('#conditional-label')).toBe('Apple (AB)');
		expect(query('#conditional-label').querySelectorAll('.highlighted')).toHaveLength(2);

		component.code.set('');
		fixture.detectChanges();
		expect(visibleText('#conditional-label')).toBe('Apple');
		expect(query('#conditional-label').querySelectorAll('.highlighted')).toHaveLength(1);
	});

	it('should insert and reorder repeated text while highlighted', () => {
		component.term.set('ap');
		fixture.detectChanges();

		component.parts.set(['Grape', 'Apricot', 'Apple']);
		fixture.detectChanges();
		expect(visibleText('#list-label')).toBe('Grape Apricot Apple');
		expect(query('#list-label').querySelectorAll('.highlighted')).toHaveLength(3);
	});

	it('should update highlighted text when only an embedded view is refreshed', async () => {
		fixture.autoDetectChanges();
		component.term.set('ap');
		await fixture.whenStable();
		expect(query('#embedded-label').innerHTML).toContain('<span class="highlighted">Ap</span>ple');

		component.detail.set('Grape');
		await fixture.whenStable();
		await expect.poll(() => query('#embedded-label').innerHTML).toContain('Gr<span class="highlighted">ap</span>e');
		expect(visibleText('#embedded-label')).toBe('Grape');
	});

	it('should highlight text with the closest directive when directives are nested', async () => {
		component.term.set('app');
		component.innerTerm.set('le');
		fixture.detectChanges();
		await new Promise((resolve) => setTimeout(resolve));

		expect(query('#outer-label i').innerHTML).toBe('<span class="highlighted">App</span>le');
		expect(query('#inner-label').innerHTML).toBe('App<span class="highlighted">le</span>');

		component.label.set('Apples');
		fixture.detectChanges();
		await new Promise((resolve) => setTimeout(resolve));

		expect(query('#outer-label i').innerHTML).toBe('<span class="highlighted">App</span>les');
		expect(query('#inner-label').innerHTML).toBe('App<span class="highlighted">le</span>s');
	});

	it('should highlight nested directives independently when terms are set initially', () => {
		const initialFixture = TestBed.createComponent(LiveContentTestComponent);
		initialFixture.componentInstance.term.set('app');
		initialFixture.componentInstance.innerTerm.set('le');
		initialFixture.detectChanges();

		const outer: HTMLElement = initialFixture.nativeElement.querySelector('#outer-label');
		expect(outer.querySelector('i').innerHTML).toBe('<span class="highlighted">App</span>le');
		expect(outer.querySelector('#inner-label').innerHTML).toBe('App<span class="highlighted">le</span>');
	});
});
