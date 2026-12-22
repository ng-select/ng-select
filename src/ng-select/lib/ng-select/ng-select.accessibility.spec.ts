import { Component, viewChild } from '@angular/core';
import { ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cdp, userEvent } from 'vitest/browser';
import { getNgSelectElement, tickAndDetectChanges, triggerKeyDownEvent } from '../../testing/helpers';
import { KeyCode } from '../types/ng-select.types';
import { NgSelectComponent } from './ng-select.component';

import { createTestingModule, NgSelectTestComponent } from '../../testing/ng-select-test-fixtures';

@Component({ selector: 'ng-select-async-items-test', template: '' })
class AsyncItemsTestComponent {
	readonly select = viewChild(NgSelectComponent);
	items: { id: number; name: string; country: string }[] = [];
	value: number | number[] = null;
}

describe('NgSelectComponent', () => {
	describe('async option selection accessibility', () => {
		for (const multiple of [false, true]) {
			for (const preselected of [false, true]) {
				it(`should set aria-selected after items arrive (multiple: ${multiple}, preselected: ${preselected})`, async () => {
					const fixture = createTestingModule(
						AsyncItemsTestComponent,
						`<ng-select [items]="items" bindLabel="name" bindValue="id" [multiple]="${multiple}" [(ngModel)]="value"></ng-select>`,
					);
					fixture.componentInstance.value = preselected ? (multiple ? [2] : 2) : null;
					await tickAndDetectChanges(fixture);

					fixture.componentInstance.items = [
						{ id: 1, name: 'New York', country: 'USA' },
						{ id: 2, name: 'London', country: 'UK' },
					];
					await tickAndDetectChanges(fixture);
					triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Space);
					await tickAndDetectChanges(fixture);

					const options = document.querySelectorAll<HTMLElement>('[role="option"]');
					expect(Array.from(options, (option) => option.getAttribute('aria-selected'))).toEqual(['false', String(preselected)]);
				});
			}
		}

		for (const selectableGroup of [false, true]) {
			it(`should set aria-selected on async grouped options (selectableGroup: ${selectableGroup})`, async () => {
				const fixture = createTestingModule(
					AsyncItemsTestComponent,
					`<ng-select [items]="items" bindLabel="name" bindValue="id" groupBy="country"
						[multiple]="true" [closeOnSelect]="false" [selectableGroup]="${selectableGroup}" [(ngModel)]="value"></ng-select>`,
				);
				await tickAndDetectChanges(fixture);
				fixture.componentInstance.items = [
					{ id: 1, name: 'New York', country: 'USA' },
					{ id: 2, name: 'Boston', country: 'USA' },
				];
				await tickAndDetectChanges(fixture);
				triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Space);
				await tickAndDetectChanges(fixture);

				const options = document.querySelectorAll<HTMLElement>('[role="option"]');
				expect(Array.from(options, (option) => option.getAttribute('aria-selected'))).toEqual(['false', 'false']);

				const select = fixture.componentInstance.select();
				select.toggleItem(select.itemsList.items[selectableGroup ? 0 : 1]);
				await tickAndDetectChanges(fixture);
				expect(Array.from(options, (option) => option.getAttribute('aria-selected'))).toEqual(['true', String(selectableGroup)]);
			});
		}
	});

	describe('Accessibility', () => {
		let fixture: ComponentFixture<NgSelectTestComponent>;
		let select: NgSelectComponent;
		let input: HTMLInputElement;
		let comboBoxDiv: HTMLDivElement;

		beforeEach(async () => {
			fixture = createTestingModule(
				NgSelectTestComponent,
				`<ng-select [items]="cities"
                        labelForId="lbl"
                        (change)="onChange($event)"
                        notFoundText="No items found (aria-live)"
                        bindLabel="name">
                </ng-select>`,
			);
			select = fixture.componentInstance.select();
			input = fixture.debugElement.query(By.css('input')).nativeElement;
			comboBoxDiv = fixture.debugElement.query(By.css('.ng-input')).nativeElement;
		});

		it('should set aria-activedescendant absent at start', async () => {
			expect(input.hasAttribute('aria-activedescendant')).toBe(false);
		});

		it('should set aria-expanded to false at start', async () => {
			expect(input.getAttribute('aria-expanded')).toBe('false');
		});

		it('should set aria-expanded to true on open', async () => {
			triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Space);
			await tickAndDetectChanges(fixture);

			expect(input.getAttribute('aria-expanded')).toBe('true');
		});

		it('should set aria-controls absent at start', async () => {
			expect(input.hasAttribute('aria-controls')).toBe(false);
		});

		it('should set aria-controls to dropdownId on open', async () => {
			triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Space);
			await tickAndDetectChanges(fixture);

			expect(input.getAttribute('aria-controls')).toBe(select.dropdownId);
		});

		it('should reference the element with role listbox via aria-controls on open', async () => {
			triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Space);
			await tickAndDetectChanges(fixture);

			const controlled = document.getElementById(input.getAttribute('aria-controls'));
			expect(controlled).not.toBeNull();
			expect(controlled.getAttribute('role')).toBe('listbox');
		});

		it('should set aria-controls absent on dropdown close', async () => {
			triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Space);
			await tickAndDetectChanges(fixture);
			triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Esc);
			await tickAndDetectChanges(fixture);

			expect(input.hasAttribute('aria-controls')).toBe(false);
		});

		it('should set aria-posinset and aria-setsize based on filtered items', async () => {
			triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Space);
			await tickAndDetectChanges(fixture);
			select.filter('new');
			await tickAndDetectChanges(fixture);

			const options = document.querySelectorAll<HTMLElement>('.ng-option');
			expect(options.length).toBe(2);
			expect(Array.from(options).map((option: HTMLElement) => option.getAttribute('aria-posinset'))).toEqual(['1', '2']);
			expect(Array.from(options).map((option: HTMLElement) => option.getAttribute('aria-setsize'))).toEqual(['2', '2']);
		});

		it('should set aria-activedecendant equal to chosen item on open', async () => {
			triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Space);
			await tickAndDetectChanges(fixture);
			expect(input.getAttribute('aria-activedescendant')).toBe(select.itemsList.markedItem.htmlId);
		});

		it('should set aria-activedecendant equal to chosen item on arrow down', async () => {
			triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Space);
			await tickAndDetectChanges(fixture);
			triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.ArrowDown);
			await tickAndDetectChanges(fixture);
			expect(input.getAttribute('aria-activedescendant')).toBe(select.itemsList.markedItem.htmlId);
		});

		it('should set aria-activedecendant equal to chosen item on arrow up', async () => {
			triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Space);
			await tickAndDetectChanges(fixture);
			triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.ArrowUp);
			await tickAndDetectChanges(fixture);
			expect(input.getAttribute('aria-activedescendant')).toBe(select.itemsList.markedItem.htmlId);
		});

		it('should set aria-activedescendant absent on dropdown close', async () => {
			triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Space);
			await tickAndDetectChanges(fixture);
			triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Enter);
			await tickAndDetectChanges(fixture);
			expect(input.hasAttribute('aria-activedescendant')).toBe(false);
		});

		it('should add labelForId on filter input id attribute', async () => {
			await tickAndDetectChanges(fixture);
			expect(input.getAttribute('id')).toEqual('lbl');
		});

		it('should show undefined for aria-label on input element', () => {
			expect(input.getAttribute('aria-label')).toBe(null);
		});

		it('should set aria-label on input element', () => {
			input.setAttribute('aria-label', 'test');
			expect(input.getAttribute('aria-label')).toBe('test');
		});

		it('should announce notFoundText in aria-live region when dropdown is open and no items match', async () => {
			const select = fixture.componentInstance.select();

			// Open dropdown
			select.open();
			await tickAndDetectChanges(fixture);

			// Filter to a non-existent item
			select.filter('not-in-list');
			await tickAndDetectChanges(fixture);

			const notFoundText = fixture.componentInstance.select().notFoundText();
			expect(notFoundText).toBe('No items found (aria-live)');
		});
	});

	describe('Accessibility with isOpen bound to undefined', () => {
		let fixture: ComponentFixture<NgSelectTestComponent>;
		let input: HTMLInputElement;

		beforeEach(async () => {
			fixture = createTestingModule(NgSelectTestComponent, `<ng-select [items]="cities" [isOpen]="undefined" bindLabel="name"></ng-select>`);
			input = fixture.debugElement.query(By.css('input')).nativeElement;
		});

		it('should set aria-expanded to false at start', async () => {
			expect(input.getAttribute('aria-expanded')).toBe('false');
		});

		it('should set aria-expanded to true on open', async () => {
			triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Space);
			await tickAndDetectChanges(fixture);

			expect(input.getAttribute('aria-expanded')).toBe('true');
		});
	});

	describe('Accessibility enhancements', () => {
		function liveRegionText(fixture: ComponentFixture<NgSelectTestComponent>): string {
			return fixture.debugElement.query(By.css('.ng-visually-hidden')).nativeElement.textContent.trim();
		}

		describe('selected value remove icon', () => {
			it('should expose remove icon as a focusable button with aria-label', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [multiple]="true" [(ngModel)]="selectedCities"></ng-select>`,
				);
				fixture.componentInstance.selectedCities = [fixture.componentInstance.cities[0]];
				await tickAndDetectChanges(fixture);
				await tickAndDetectChanges(fixture);

				const icon = fixture.debugElement.query(By.css('.ng-value-icon')).nativeElement;
				expect(icon.getAttribute('role')).toBe('button');
				expect(icon.getAttribute('tabindex')).toBe('0');
				expect(icon.getAttribute('aria-label')).toBe('Remove New York');
			});

			it('should use custom removeText in the remove icon aria-label', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [multiple]="true" removeText="Verwijder" [(ngModel)]="selectedCities"></ng-select>`,
				);
				fixture.componentInstance.selectedCities = [fixture.componentInstance.cities[0]];
				await tickAndDetectChanges(fixture);
				await tickAndDetectChanges(fixture);

				const icon = fixture.debugElement.query(By.css('.ng-value-icon')).nativeElement;
				expect(icon.getAttribute('aria-label')).toBe('Verwijder New York');
			});

			it('should unselect item when enter is pressed on remove icon', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [multiple]="true" [(ngModel)]="selectedCities"></ng-select>`,
				);
				fixture.componentInstance.selectedCities = [fixture.componentInstance.cities[0], fixture.componentInstance.cities[1]];
				await tickAndDetectChanges(fixture);
				await tickAndDetectChanges(fixture);

				const icon = fixture.debugElement.query(By.css('.ng-value-icon'));
				icon.triggerEventHandler('keydown', { key: KeyCode.Enter, preventDefault: () => {}, stopPropagation: () => {} });
				await tickAndDetectChanges(fixture);

				const select = fixture.componentInstance.select();
				expect(select.selectedItems.length).toBe(1);
				expect(select.selectedItems[0].label).toBe('London');
			});

			it('should unselect item when space is pressed on remove icon', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [multiple]="true" [(ngModel)]="selectedCities"></ng-select>`,
				);
				fixture.componentInstance.selectedCities = [fixture.componentInstance.cities[0], fixture.componentInstance.cities[1]];
				await tickAndDetectChanges(fixture);
				await tickAndDetectChanges(fixture);

				const icon = fixture.debugElement.query(By.css('.ng-value-icon'));
				icon.triggerEventHandler('keydown', { key: KeyCode.Space, preventDefault: () => {}, stopPropagation: () => {} });
				await tickAndDetectChanges(fixture);

				expect(fixture.componentInstance.select().selectedItems.length).toBe(1);
			});
		});

		describe('clear button', () => {
			it('should set aria-label from clearAllText on clear button', async () => {
				const fixture = createTestingModule(NgSelectTestComponent, `<ng-select [items]="cities" bindLabel="name" [(ngModel)]="selectedCity"></ng-select>`);
				fixture.componentInstance.selectedCity = fixture.componentInstance.cities[0];
				await tickAndDetectChanges(fixture);
				await tickAndDetectChanges(fixture);

				const clear = fixture.debugElement.query(By.css('.ng-clear-wrapper')).nativeElement;
				expect(clear.getAttribute('aria-label')).toBe('Clear all');
			});

			it('should clear input when space pressed while clear button focused', async () => {
				const fixture = createTestingModule(NgSelectTestComponent, `<ng-select [items]="cities" bindLabel="name" [(ngModel)]="selectedCity"></ng-select>`);
				const select = fixture.componentInstance.select();
				fixture.componentInstance.selectedCity = fixture.componentInstance.cities[0];
				await tickAndDetectChanges(fixture);
				await tickAndDetectChanges(fixture);

				const handleClearClick = vi.spyOn(select, 'handleClearClick').mockReturnValue(undefined);
				triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Space, select.clearButton().nativeElement);
				expect(handleClearClick).toHaveBeenCalled();
			});
		});

		describe('aria-live region', () => {
			it('should announce typeToSearchText when type to search is shown', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [typeahead]="filter" [(ngModel)]="selectedCity"></ng-select>`,
				);
				fixture.componentInstance.filter.subscribe();
				fixture.componentInstance.cities = [];
				await tickAndDetectChanges(fixture);

				fixture.componentInstance.select().open();
				await tickAndDetectChanges(fixture);

				expect(liveRegionText(fixture)).toBe('Type to search');
			});

			it('should announce loadingText while loading with no items', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [loading]="citiesLoading" [(ngModel)]="selectedCity"></ng-select>`,
				);
				fixture.componentInstance.cities = [];
				fixture.componentInstance.citiesLoading = true;
				await tickAndDetectChanges(fixture);

				fixture.componentInstance.select().open();
				await tickAndDetectChanges(fixture);

				expect(liveRegionText(fixture)).toBe('Loading...');
			});

			it('should announce the marked option label as it changes (issues #2758, #2589)', async () => {
				const fixture = createTestingModule(NgSelectTestComponent, `<ng-select [items]="cities" bindLabel="name" [(ngModel)]="selectedCity"></ng-select>`);
				await tickAndDetectChanges(fixture);

				triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.ArrowDown);
				await tickAndDetectChanges(fixture);
				expect(liveRegionText(fixture)).toBe('New York');

				triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.ArrowDown);
				await tickAndDetectChanges(fixture);
				expect(liveRegionText(fixture)).toBe('London');
			});
		});

		describe('closed combobox value (issue #2937)', () => {
			async function createWithLondon(attrs = '') {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" ${attrs} [(ngModel)]="selectedCity"></ng-select>`,
				);
				fixture.componentInstance.selectedCity = fixture.componentInstance.cities[1];
				await tickAndDetectChanges(fixture);
				await tickAndDetectChanges(fixture);
				const select = fixture.componentInstance.select();
				const input = select.searchInput().nativeElement;
				input.focus();
				return { fixture, select, input };
			}

			for (const searchable of [true, false]) {
				it(`should expose the picked label once the dropdown closes (searchable: ${searchable})`, async () => {
					const { fixture, input } = await createWithLondon(`[searchable]="${searchable}"`);
					expect(input.value).toBe('London');
					expect(getComputedStyle(input.parentElement).opacity).toBe('0');

					await userEvent.keyboard('{Enter}');
					await tickAndDetectChanges(fixture);
					expect(input.value).toBe('');
					expect(getComputedStyle(input.parentElement).opacity).toBe(searchable ? '1' : '0');

					await userEvent.keyboard('{ArrowUp}{Enter}');
					await tickAndDetectChanges(fixture);
					expect(input.value).toBe('New York');
					expect(getComputedStyle(input.parentElement).opacity).toBe('0');
				});
			}

			it('should keep the input empty in multiple mode', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [multiple]="true" [(ngModel)]="selectedCities"></ng-select>`,
				);
				fixture.componentInstance.selectedCities = [fixture.componentInstance.cities[1]];
				await tickAndDetectChanges(fixture);
				await tickAndDetectChanges(fixture);

				const select = fixture.componentInstance.select();
				expect(select.selectedItems.length).toBe(1);
				expect(select.searchInput().nativeElement.value).toBe('');
			});

			for (const searchWhileComposing of [true, false]) {
				it(`should replace the label with composed text (searchWhileComposing: ${searchWhileComposing})`, async () => {
					const { fixture, input } = await createWithLondon(`[searchWhileComposing]="${searchWhileComposing}"`);
					for (const text of ['n', 'ne']) {
						await (cdp() as any).send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
						await tickAndDetectChanges(fixture);
						expect(input.value).toBe(text);
					}
				});
			}

			it('should replace the label with typed text', async () => {
				const { fixture, select, input } = await createWithLondon();
				input.setSelectionRange(2, 2);
				await userEvent.keyboard('t');
				await tickAndDetectChanges(fixture);
				expect(select.searchTerm).toBe('t');
			});

			for (const clearOnBackspace of [true, false]) {
				it(`should not search on backspace (clearOnBackspace: ${clearOnBackspace})`, async () => {
					const { fixture, select, input } = await createWithLondon(`[clearOnBackspace]="${clearOnBackspace}"`);
					await userEvent.keyboard('{Backspace}');
					await tickAndDetectChanges(fixture);
					expect(input.value).toBe(clearOnBackspace ? '' : 'London');
					expect(select.isOpen()).toBeFalsy();
				});
			}
		});

		describe('multiple select marked item on open', () => {
			it('should mark first selected option in list order when opening', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [multiple]="true" [(ngModel)]="selectedCities"></ng-select>`,
				);
				fixture.componentInstance.selectedCities = [fixture.componentInstance.cities[1], fixture.componentInstance.cities[3]];
				await tickAndDetectChanges(fixture);
				await tickAndDetectChanges(fixture);

				triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Space);
				await tickAndDetectChanges(fixture);

				expect(fixture.componentInstance.select().itemsList.markedItem.label).toBe('London');
			});
		});

		describe('custom clear button focus (issue #2735)', () => {
			it('should focus clear wrapper on tab when custom clear button template is used', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [(ngModel)]="selectedCity">
						<ng-template ng-clearbutton-tmp>
							<div class="custom-clearbutton">X</div>
						</ng-template>
					</ng-select>`,
				);
				const select = fixture.componentInstance.select();
				fixture.componentInstance.selectedCity = fixture.componentInstance.cities[0];
				await tickAndDetectChanges(fixture);
				await tickAndDetectChanges(fixture);
				expect(select.showClear()).toBeTruthy();

				select.searchInput().nativeElement.focus();
				const focusOnClear = vi.spyOn(select, 'focusOnClear').mockReturnValue(undefined);
				triggerKeyDownEvent(getNgSelectElement(fixture), KeyCode.Tab);
				expect(focusOnClear).toHaveBeenCalled();
			});
		});

		describe('focusable controls inside options (#2284)', () => {
			it('should close the dropdown on Tab by default without affecting existing templates', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [(ngModel)]="selectedCity">
						<ng-template ng-option-tmp let-item="item">
							<span>{{ item.name }}</span>
							<button type="button" class="info-btn" (click)="$event.stopPropagation()">Info</button>
						</ng-template>
					</ng-select>`,
				);
				const select = fixture.componentInstance.select();
				select.open();
				await tickAndDetectChanges(fixture);

				await userEvent.tab();
				await tickAndDetectChanges(fixture);
				expect(select.isOpen()).toBe(false);
			});

			it('should move keyboard focus into and across focusable controls inside the marked option via Tab and Shift+Tab when tabFocusOnOptionControls is enabled', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [tabFocusOnOptionControls]="true" [(ngModel)]="selectedCity">
						<ng-template ng-option-tmp let-item="item">
							<span>{{ item.name }}</span>
							<button type="button" class="info-btn" (click)="$event.stopPropagation()">Info</button>
							<button type="button" class="action-btn" (click)="$event.stopPropagation()">Action</button>
						</ng-template>
					</ng-select>
					<button type="button" class="after-select">After</button>`,
				);
				const select = fixture.componentInstance.select();
				select.open();
				await tickAndDetectChanges(fixture);

				const input = select.searchInput().nativeElement;
				const firstOption = document.querySelector<HTMLElement>('.ng-dropdown-panel .ng-option');
				const infoBtn = firstOption.querySelector<HTMLButtonElement>('.info-btn');
				const actionBtn = firstOption.querySelector<HTMLButtonElement>('.action-btn');
				const afterBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.after-select');

				expect(document.activeElement).toBe(input);

				await userEvent.tab();
				await tickAndDetectChanges(fixture);
				expect(select.isOpen()).toBe(true);
				expect(document.activeElement).toBe(infoBtn);

				await userEvent.tab();
				await tickAndDetectChanges(fixture);
				expect(select.isOpen()).toBe(true);
				expect(document.activeElement).toBe(actionBtn);

				await userEvent.tab({ shift: true });
				await tickAndDetectChanges(fixture);
				expect(select.isOpen()).toBe(true);
				expect(document.activeElement).toBe(infoBtn);

				await userEvent.tab({ shift: true });
				await tickAndDetectChanges(fixture);
				expect(select.isOpen()).toBe(true);
				expect(document.activeElement).toBe(input);

				// Tab through both controls and out of the dropdown to the next element after ng-select
				await userEvent.tab();
				await userEvent.tab();
				await userEvent.tab();
				await tickAndDetectChanges(fixture);
				expect(select.isOpen()).toBe(false);
				expect(document.activeElement).toBe(afterBtn);
			});

			it('should move marked option on ArrowDown/ArrowUp and close on Escape from a focused option control', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [tabFocusOnOptionControls]="true" [(ngModel)]="selectedCity">
						<ng-template ng-option-tmp let-item="item">
							<span>{{ item.name }}</span>
							<button type="button" class="info-btn" (click)="$event.stopPropagation()">Info</button>
						</ng-template>
					</ng-select>`,
				);
				const select = fixture.componentInstance.select();
				select.open();
				await tickAndDetectChanges(fixture);

				const input = select.searchInput().nativeElement;
				await userEvent.tab();
				await tickAndDetectChanges(fixture);
				expect(document.activeElement.classList.contains('info-btn')).toBe(true);

				await userEvent.keyboard('{ArrowDown}');
				await tickAndDetectChanges(fixture);
				expect(select.isOpen()).toBe(true);
				expect(select.itemsList.markedItem.label).toBe('London');
				expect(document.activeElement).toBe(input);

				await userEvent.tab();
				await tickAndDetectChanges(fixture);
				const secondInfoBtn = document.querySelectorAll<HTMLButtonElement>('.ng-dropdown-panel .info-btn')[1];
				expect(document.activeElement).toBe(secondInfoBtn);

				await userEvent.keyboard('{ArrowUp}');
				await tickAndDetectChanges(fixture);
				expect(select.itemsList.markedItem.label).toBe('New York');
				expect(document.activeElement).toBe(input);

				await userEvent.tab();
				await tickAndDetectChanges(fixture);
				await userEvent.keyboard('{Escape}');
				await tickAndDetectChanges(fixture);
				expect(select.isOpen()).toBe(false);
				expect(document.activeElement).toBe(input);
			});

			it('should close the dropdown on Tab when option controls are disabled', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [tabFocusOnOptionControls]="true" [(ngModel)]="selectedCity">
						<ng-template ng-option-tmp let-item="item">
							<span>{{ item.name }}</span>
							<button type="button" disabled>Disabled Info</button>
						</ng-template>
					</ng-select>`,
				);
				const select = fixture.componentInstance.select();
				select.open();
				await tickAndDetectChanges(fixture);

				await userEvent.tab();
				await tickAndDetectChanges(fixture);
				expect(select.isOpen()).toBe(false);
			});

			it('should preserve focus state while moving between input and option controls and blur once when leaving', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [tabFocusOnOptionControls]="true" (focus)="onFocus($event)" (blur)="onBlur($event)" [(ngModel)]="selectedCity">
						<ng-template ng-option-tmp let-item="item">
							<span>{{ item.name }}</span>
							<button type="button" class="info-btn" (click)="$event.stopPropagation()">Info</button>
						</ng-template>
					</ng-select>
					<button type="button" class="after-select">After</button>`,
				);
				const onFocus = vi.spyOn(fixture.componentInstance, 'onFocus');
				const onBlur = vi.spyOn(fixture.componentInstance, 'onBlur');
				const select = fixture.componentInstance.select();
				select.open();
				await tickAndDetectChanges(fixture);

				expect(onFocus).toHaveBeenCalledTimes(1);
				expect(onBlur).not.toHaveBeenCalled();

				// Moving into the option control and back to input must not emit spurious blur/focus
				await userEvent.tab();
				await tickAndDetectChanges(fixture);
				expect(select.focused).toBe(true);
				expect(select.element.classList.contains('ng-select-focused')).toBe(true);
				expect(onBlur).not.toHaveBeenCalled();

				await userEvent.tab({ shift: true });
				await tickAndDetectChanges(fixture);
				expect(onFocus).toHaveBeenCalledTimes(1);
				expect(onBlur).not.toHaveBeenCalled();

				// Leaving the control emits blur once
				await userEvent.tab();
				await userEvent.tab();
				await tickAndDetectChanges(fixture);
				expect(select.isOpen()).toBe(false);
				expect(select.focused).toBe(false);
				expect(select.element.classList.contains('ng-select-focused')).toBe(false);
				expect(onBlur).toHaveBeenCalledTimes(1);
			});

			it('should restore focus to the combobox input when Enter on an option button closes the dropdown', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [tabFocusOnOptionControls]="true" (blur)="onBlur($event)" [(ngModel)]="selectedCity">
						<ng-template ng-option-tmp let-item="item">
							<span>{{ item.name }}</span>
							<button type="button" class="select-btn">Pick</button>
						</ng-template>
					</ng-select>`,
				);
				const onBlur = vi.spyOn(fixture.componentInstance, 'onBlur');
				const select = fixture.componentInstance.select();
				const input = select.searchInput().nativeElement;
				select.open();
				await tickAndDetectChanges(fixture);

				await userEvent.tab();
				await tickAndDetectChanges(fixture);
				expect(document.activeElement.classList.contains('select-btn')).toBe(true);

				await userEvent.keyboard('{Enter}');
				await tickAndDetectChanges(fixture);
				expect(select.isOpen()).toBe(false);
				expect(fixture.componentInstance.selectedCity).toEqual(fixture.componentInstance.cities[0]);
				expect(document.activeElement).toBe(input);
				expect(select.focused).toBe(true);
				expect(onBlur).not.toHaveBeenCalled();
			});

			it('should blur with a FocusEvent and not steal focus when clicking outside while an option control has focus', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<div class="outside-box">Outside</div>
					<ng-select [items]="cities" bindLabel="name" [tabFocusOnOptionControls]="true" (blur)="onBlur($event)" [(ngModel)]="selectedCity">
						<ng-template ng-option-tmp let-item="item">
							<span>{{ item.name }}</span>
							<button type="button" class="info-btn" (click)="$event.stopPropagation()">Info</button>
						</ng-template>
					</ng-select>`,
				);
				const onBlur = vi.spyOn(fixture.componentInstance, 'onBlur');
				const select = fixture.componentInstance.select();
				select.open();
				await tickAndDetectChanges(fixture);

				await userEvent.tab();
				await tickAndDetectChanges(fixture);
				expect(document.activeElement.classList.contains('info-btn')).toBe(true);

				const outside: HTMLElement = fixture.nativeElement.querySelector('.outside-box');
				await userEvent.click(outside);
				await tickAndDetectChanges(fixture);
				expect(select.isOpen()).toBe(false);
				expect(select.focused).toBe(false);
				expect(document.activeElement).not.toBe(select.searchInput().nativeElement);
				expect(onBlur).toHaveBeenCalledTimes(1);
				expect(onBlur.mock.calls[0][0]).toBeInstanceOf(FocusEvent);
			});

			it('should not double-handle ArrowDown when the overlay is appended inside ng-select', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [tabFocusOnOptionControls]="true" appendTo="ng-select" [(ngModel)]="selectedCity">
						<ng-template ng-option-tmp let-item="item">
							<span>{{ item.name }}</span>
							<button type="button" class="info-btn" (click)="$event.stopPropagation()">Info</button>
						</ng-template>
					</ng-select>`,
				);
				const select = fixture.componentInstance.select();
				select.open();
				await tickAndDetectChanges(fixture);

				await userEvent.tab();
				await tickAndDetectChanges(fixture);
				expect(document.activeElement.classList.contains('info-btn')).toBe(true);

				await userEvent.keyboard('{ArrowDown}');
				await tickAndDetectChanges(fixture);
				expect(select.itemsList.markedItem.label).toBe('London');
			});

			it('should not intercept keyboard events inside option controls when tabFocusOnOptionControls is off', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [(ngModel)]="selectedCity">
						<ng-template ng-option-tmp let-item="item">
							<span>{{ item.name }}</span>
							<input type="number" class="qty-input" value="1" (click)="$event.stopPropagation()" />
						</ng-template>
					</ng-select>`,
				);
				const select = fixture.componentInstance.select();
				select.open();
				await tickAndDetectChanges(fixture);

				const qtyInput = document.querySelector<HTMLInputElement>('.qty-input');
				qtyInput.focus();
				await userEvent.keyboard('{ArrowUp}');
				await tickAndDetectChanges(fixture);

				expect(document.activeElement).toBe(qtyInput);
				expect(qtyInput.value).toBe('2');
				expect(select.isOpen()).toBe(true);

				await userEvent.keyboard('{Escape}');
				await tickAndDetectChanges(fixture);
				expect(document.activeElement).toBe(qtyInput);
				expect(select.isOpen()).toBe(true);
			});

			it('should not intercept ArrowUp or ArrowDown on native input controls even when tabFocusOnOptionControls is enabled', async () => {
				const fixture = createTestingModule(
					NgSelectTestComponent,
					`<ng-select [items]="cities" bindLabel="name" [tabFocusOnOptionControls]="true" [(ngModel)]="selectedCity">
						<ng-template ng-option-tmp let-item="item">
							<span>{{ item.name }}</span>
							<input type="number" class="qty-input" value="1" (click)="$event.stopPropagation()" />
						</ng-template>
					</ng-select>`,
				);
				const select = fixture.componentInstance.select();
				select.open();
				await tickAndDetectChanges(fixture);

				await userEvent.tab();
				await tickAndDetectChanges(fixture);
				const qtyInput = document.querySelector<HTMLInputElement>('.qty-input');
				expect(document.activeElement).toBe(qtyInput);

				await userEvent.keyboard('{ArrowUp}');
				await tickAndDetectChanges(fixture);
				expect(document.activeElement).toBe(qtyInput);
				expect(qtyInput.value).toBe('2');

				await userEvent.keyboard('{ArrowDown}');
				await tickAndDetectChanges(fixture);
				expect(document.activeElement).toBe(qtyInput);
				expect(qtyInput.value).toBe('1');
			});
		});
	});
});
