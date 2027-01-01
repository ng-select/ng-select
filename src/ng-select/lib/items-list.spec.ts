import { ComponentRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ItemsList } from './items-list';
import { NgSelectComponent } from './ng-select/ng-select.component';
import { provideNgSelect } from './ng-select.module';
import { DefaultSelectionModel } from './selection-model';

describe('ItemsList', () => {
	describe('select', () => {
		describe('single', () => {
			let list: ItemsList;
			beforeEach(async () => {
				const { component, componentRef } = await ngSelectFactory();
				componentRef.setInput('bindLabel', 'label');
				list = itemsListFactory(component);
			});

			it('should add only one item to selected items', () => {
				list.select({ value: 'val' });
				expect(list.selectedItems.length).toBe(1);
				expect(list.selectedItems[0].value).toBe('val');

				list.select({ value: 'val2' });
				expect(list.selectedItems.length).toBe(1);
				expect(list.selectedItems[0].value).toBe('val2');
			});
		});

		describe('multiple', () => {
			let list: ItemsList;
			let cmp: NgSelectComponent;
			let cmpRef: ComponentRef<NgSelectComponent>;
			beforeEach(async () => {
				const { component, componentRef } = await ngSelectFactory();
				cmp = component;
				cmpRef = componentRef;
				componentRef.setInput('multiple', true);
				componentRef.setInput('bindLabel', 'label');
				list = itemsListFactory(cmp);
			});

			it('should add item to selected items', () => {
				list.select({ value: 'val' });
				expect(list.selectedItems.length).toBe(1);

				list.select({ value: 'val2' });
				expect(list.selectedItems.length).toBe(2);
			});

			it('should skip when item already selected', () => {
				list.select({ selected: true });

				expect(list.selectedItems.length).toBe(0);
			});

			it('should select only group item when at least one child was selected and then group item was selected', () => {
				cmpRef.setInput('hideSelected', true);
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([
					{ label: 'K1', val: 'V1', groupKey: 'G1' },
					{ label: 'K2', val: 'V2', groupKey: 'G1' },
				]);
				list.select(list.items[1]); // K1
				list.select(list.items[0]); // G1

				expect(list.selectedItems.length).toBe(1);
				expect(list.selectedItems[0]).toBe(list.items[0]);
			});

			it('should mark first item when last item has being selected', () => {
				list.setItems([
					{ label: 'T1', val: 'V1' },
					{ label: 'T2', val: 'V2' },
					{ label: 'T3', val: 'V3' },
				]);
				const lastIndex = list.items.length - 1;
				list.markNextItem();
				list.markNextItem();
				list.markNextItem();
				list.select(list.items[lastIndex]); // 1
				list.markNextItem();
				expect(list.selectedItems.length).toBe(1);
				expect(list.markedIndex).toBe(0);
			});

			it('should items from different groups', () => {
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([
					// G1
					{ label: 'K1', val: 'V1', groupKey: 'G1' },
					{ label: 'K2', val: 'V2', groupKey: 'G1' },
					// G2
					{ label: 'K3', val: 'V3', groupKey: 'G2' },
					{ label: 'K4', val: 'V4', groupKey: 'G2' },
				]);

				list.select(list.items[0]); // K1
				list.select(list.items[4]); // K3

				expect(list.selectedItems.length).toBe(2);
			});

			it('should not select disabled items when selecting group', () => {
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([
					{ label: 'K1', val: 'V1', groupKey: 'G1' },
					{ label: 'K2', val: 'V2', groupKey: 'G1', disabled: true },
				]);
				list.select(list.items[0]); // G1

				expect(list.selectedItems.length).toBe(1);
				expect(list.selectedItems[0].label).toBe('K1');
			});

			it('should select group when disabled items are selected', () => {
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([
					{ label: 'K1', val: 'V1', groupKey: 'G1' },
					{ label: 'K2', val: 'V2', groupKey: 'G1', disabled: true },
				]);
				list.select(list.items[2]); // K2
				list.select(list.items[0]); // G1

				expect(list.selectedItems.length).toBe(1);
				expect(list.selectedItems[0].label).toBe('G1');
			});

			it('should remove item from filtered items when hideSelected=true', () => {
				cmpRef.setInput('hideSelected', true);
				list.setItems([
					{ label: 'K1', val: 'V1' },
					{ label: 'K2', val: 'V2' },
					{ label: 'K3', val: 'V3' },
					{ label: 'K4', val: 'V4' },
				]);

				list.select(list.items[0]);
				list.select(list.items[1]);

				expect(list.filteredItems.length).toBe(2);
			});

			it('should remove group from filtered items when hideSelected=true and all child group items are selected', () => {
				cmpRef.setInput('hideSelected', true);
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([
					// G1
					{ label: 'K1', val: 'V1', groupKey: 'G1' },
					{ label: 'K2', val: 'V2', groupKey: 'G1' },
					// G2
					{ label: 'K3', val: 'V3', groupKey: 'G2' },
					{ label: 'K4', val: 'V4', groupKey: 'G2' },
				]);
				list.select(list.items[1]); // K1
				list.select(list.items[2]); // K2

				expect(list.filteredItems.length).toBe(3);
			});

			it('should remove all group and group children items if group is selected when hideSelected=true', () => {
				cmpRef.setInput('hideSelected', true);
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([
					// G1
					{ label: 'K1', val: 'V1', groupKey: 'G1' },
					{ label: 'K2', val: 'V2', groupKey: 'G1' },
					// G2
					{ label: 'K3', val: 'V3', groupKey: 'G2' },
					{ label: 'K4', val: 'V4', groupKey: 'G2' },
				]);
				list.select(list.items[1]); // K1
				list.select(list.items[0]); // G1

				expect(list.filteredItems.length).toBe(3); // should contain only second group items
			});

			it('should remove all children items if group is selected when hideSelected=true and filter is used', () => {
				cmpRef.setInput('hideSelected', true);
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([
					{ label: 'K1', val: 'V1', groupKey: 'G1' },
					{ label: 'K2', val: 'V2', groupKey: 'G1' },
				]);
				list.filter('K');
				list.select(list.items[0]); // G1

				expect(list.filteredItems.length).toBe(0); // remove all items since group was selected
			});

			describe('group as model', () => {
				beforeEach(() => {
					cmpRef.setInput('selectableGroupAsModel', false);
					cmpRef.setInput('groupBy', 'groupKey');
					list.setItems([
						{ label: 'K1', val: 'V1', groupKey: 'G1' },
						{ label: 'K2', val: 'V2', groupKey: 'G1' },
						{ label: 'K3', val: 'V3', groupKey: 'G2' },
						{ label: 'K4', val: 'V4', groupKey: 'G2', disabled: true },
					]);
				});

				it('should select all group children', () => {
					list.select(list.items[0]);
					expect(list.selectedItems.length).toBe(2);
					expect(list.selectedItems[0].label).toBe('K1');
					expect(list.selectedItems[1].label).toBe('K2');
				});

				it('should select all group children when child already selected', () => {
					list.select(list.items[1]);
					list.select(list.items[0]);
					expect(list.selectedItems.length).toBe(2);
					expect(list.selectedItems[0].label).toBe('K1');
					expect(list.selectedItems[1].label).toBe('K2');
				});

				it('should not select disabled items', () => {
					list.select(list.items[3]); // G2
					expect(list.selectedItems.length).toBe(1);
					expect(list.selectedItems[0].label).toBe('K3');
				});
			});
		});
	});

	describe('un-select', () => {
		describe('single', () => {
			let list: ItemsList;
			let cmp: NgSelectComponent;
			beforeEach(async () => {
				const { component } = await ngSelectFactory();
				cmp = component;
				list = itemsListFactory(cmp);
			});
			it('should un-select selected item', () => {
				list.setItems([{ label: 'K1', val: 'V1' }]);

				list.select(list.items[0]);
				list.unselect(list.items[0]);

				expect(list.selectedItems.length).toBe(0);
			});
		});

		describe('multiple', () => {
			let list: ItemsList;
			let cmp: NgSelectComponent;
			let cmpRef: ComponentRef<NgSelectComponent>;
			beforeEach(async () => {
				const { component, componentRef } = await ngSelectFactory();
				cmp = component;
				cmpRef = componentRef;
				componentRef.setInput('multiple', true);
				componentRef.setInput('bindLabel', 'label');
				list = itemsListFactory(cmp);
			});

			it('should un-select selected items', () => {
				list.setItems([
					{ label: 'K1', val: 'V1' },
					{ label: 'K2', val: 'V2' },
				]);

				list.select(list.items[0]);
				list.select(list.items[1]);
				list.unselect(list.items[0]);
				list.unselect(list.items[1]);

				expect(list.selectedItems.length).toBe(0);
			});

			it('should un-select grouped selected item', () => {
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([
					{ label: 'K1', val: 'V1', groupKey: 'G1' },
					{ label: 'K2', val: 'V2', groupKey: 'G1' },
				]);

				list.select(list.items[1]); // K1
				list.select(list.items[2]); // K2
				list.unselect(list.items[1]);

				expect(list.selectedItems.length).toBe(1);
				expect(list.selectedItems[0]).toBe(list.items[2]);
			});

			it('should un-select grouped selected item when group was selected', () => {
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([
					{ label: 'K1', val: 'V1', groupKey: 'G1' },
					{ label: 'K2', val: 'V2', groupKey: 'G1' },
				]);

				list.select(list.items[0]); // G1
				list.unselect(list.items[1]); // K1

				expect(list.selectedItems.length).toBe(1);
				expect(list.selectedItems[0].label).toBe(list.items[2].label); // should select only K2
			});

			it('should not unselect disabled items within a group', () => {
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([
					{ label: 'K1', val: 'V1', groupKey: 'G1' },
					{ label: 'K2', val: 'V2', groupKey: 'G1', disabled: true },
					{ label: 'K3', val: 'V3', groupKey: 'G2' },
					{ label: 'K4', val: 'V4', groupKey: 'G2', disabled: true },
				]);

				list.select(list.findByLabel('K2'));
				list.select(list.findByLabel('K4'));
				list.select(list.findByLabel('G1'));
				list.select(list.findByLabel('G2'));
				expect(list.selectedItems.length).toBe(2);
				expect(list.selectedItems[0].label).toBe('G1');
				expect(list.selectedItems[1].label).toBe('G2');

				list.unselect(list.findByLabel('G1'));
				expect(list.selectedItems.length).toBe(2);
				expect(list.selectedItems[0].label).toBe('G2');
			});

			it('should not unselect disabled items within a group (groupAsModel=false)', () => {
				cmpRef.setInput('groupBy', 'groupKey');
				cmpRef.setInput('selectableGroupAsModel', false);
				list.setItems([
					{ label: 'K1', val: 'V1', groupKey: 'G1' },
					{ label: 'K2', val: 'V2', groupKey: 'G1', disabled: true },
				]);

				list.select(list.items[2]); // K2
				list.select(list.items[0]); // G1
				expect(list.selectedItems.length).toBe(2);
				expect(list.selectedItems.find((x) => x.label === 'K1')).toBeDefined();
				expect(list.selectedItems.find((x) => x.label === 'K2')).toBeDefined();

				list.unselect(list.items[0]); // G1
				expect(list.selectedItems.length).toBe(1);
				expect(list.selectedItems[0].label).toBe('K2');
			});

			it('should not affect disabled items when un-selecting a group', () => {
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([
					{ label: 'K1', val: 'V1', groupKey: 'G1' },
					{ label: 'K2', val: 'V2', groupKey: 'G1' },
					{ label: 'K3', val: 'V3', groupKey: 'G1', disabled: true },
				]);

				list.select(list.items[0]); // G1
				list.unselect(list.items[1]); // K1
				expect(list.selectedItems.length).toBe(1);
				expect(list.selectedItems[0].label).toBe('K2');
			});

			it('should un-select selected item and insert it back to filtered items list when hideSelected=true', () => {
				cmpRef.setInput('hideSelected', true);
				list.setItems([
					{ label: 'K1', val: 'V1' },
					{ label: 'K2', val: 'V2' },
				]);

				list.select(list.items[0]);
				list.unselect(list.items[0]);

				expect(list.filteredItems.length).toBe(2);
			});

			it('should un-select selected group and insert it back to filtered items when hideSelected=true', () => {
				cmpRef.setInput('hideSelected', true);
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([
					{ label: 'K1', val: 'V1', groupKey: 'G1' },
					{ label: 'K2', val: 'V2', groupKey: 'G1' },
				]);

				list.select(list.items[0]);
				expect(list.filteredItems.length).toBe(0);
				list.unselect(list.items[0]);
				expect(list.filteredItems.length).toBe(3);
			});

			it('should un-select selected item and insert it back to filtered items with parent group when hideSelected=true', () => {
				cmpRef.setInput('hideSelected', true);
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([{ label: 'K1', val: 'V1', groupKey: 'G1' }]);

				list.select(list.items[1]);
				expect(list.filteredItems.length).toBe(0);
				list.unselect(list.items[1]);
				expect(list.filteredItems.length).toBe(2);
			});

			it('should not inserted unselected group parent item to filtered items if it is already exists', () => {
				cmpRef.setInput('hideSelected', true);
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([
					// G1
					{ label: 'K1', val: 'V1', groupKey: 'G1' },
					{ label: 'K2', val: 'V2', groupKey: 'G1' },
					// G2
					{ label: 'K3', val: 'V3', groupKey: 'G2' },
					{ label: 'K4', val: 'V4', groupKey: 'G2' },
				]);

				list.select(list.items[1]);
				list.select(list.items[2]);
				list.select(list.items[4]);
				list.unselect(list.items[1]);
				list.unselect(list.items[2]);

				expect(list.filteredItems.length).toBe(5);
				expect(list.selectedItems.length).toBe(1);
			});

			it('should not add unselected non-matching item to active search results when hideSelected=true', () => {
				cmpRef.setInput('hideSelected', true);
				list.setItems([{ label: 'Apple' }, { label: 'Banana' }, { label: 'Apricot' }]);

				list.select(list.items[1]); // Banana
				list.filter('Ap');
				expect(list.filteredItems.map((x) => x.label)).toEqual(['Apple', 'Apricot']);

				list.unselect(list.items[1]);
				expect(list.filteredItems.map((x) => x.label)).toEqual(['Apple', 'Apricot']);

				list.filter('');
				expect(list.filteredItems.map((x) => x.label)).toEqual(['Apple', 'Banana', 'Apricot']);
			});

			it('should restore unselected matching item into active search results when hideSelected=true', () => {
				cmpRef.setInput('hideSelected', true);
				list.setItems([{ label: 'Apple' }, { label: 'Banana' }, { label: 'Apricot' }]);

				list.select(list.items[2]); // Apricot
				list.filter('Ap');
				expect(list.filteredItems.map((x) => x.label)).toEqual(['Apple']);

				list.unselect(list.items[2]);
				expect(list.filteredItems.map((x) => x.label)).toEqual(['Apple', 'Apricot']);
			});

			it('should respect active filter when unselecting grouped items with hideSelected=true', () => {
				cmpRef.setInput('hideSelected', true);
				cmpRef.setInput('groupBy', 'groupKey');
				cmpRef.setInput('selectableGroup', true);
				list.setItems([
					{ label: 'Apple', groupKey: 'G1' },
					{ label: 'Banana', groupKey: 'G1' },
					{ label: 'Blueberry', groupKey: 'G2' },
				]);

				// Unselect a non-matching child in G2
				list.select(list.items[4]); // Blueberry
				list.filter('Ap');
				expect(list.filteredItems.map((x) => x.label)).toEqual(['G1', 'Apple']);

				list.unselect(list.items[4]);
				expect(list.filteredItems.map((x) => x.label)).toEqual(['G1', 'Apple']);

				// Select and unselect group G1 while filtered to 'Ap': only G1 + Apple should reappear
				list.select(list.items[0]); // G1
				expect(list.filteredItems.map((x) => x.label)).toEqual([]);

				list.unselect(list.items[0]);
				expect(list.filteredItems.map((x) => x.label)).toEqual(['G1', 'Apple']);
			});

			it('should respect custom searchFn when unselecting with hideSelected=true', () => {
				cmpRef.setInput('hideSelected', true);
				cmpRef.setInput('searchFn', (term: string, item: { code: string }) => item.code === term);
				list.setItems([
					{ label: 'Apple', code: 'A' },
					{ label: 'Banana', code: 'B' },
				]);

				list.select(list.items[1]);
				list.filter('A');
				expect(list.filteredItems.map((x) => x.label)).toEqual(['Apple']);

				list.unselect(list.items[1]);
				expect(list.filteredItems.map((x) => x.label)).toEqual(['Apple']);
			});

			it('should keep added tags searchable after unselecting when groupBy and hideSelected are enabled', () => {
				cmpRef.setInput('hideSelected', true);
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([{ label: 'Apple', groupKey: 'G1' }]);

				list.filter('NewTag');
				const tag = list.addItem({ label: 'NewTag' });
				list.select(tag);
				expect(list.filteredItems).toEqual([]);

				list.unselect(tag);
				expect(list.filteredItems.map((x) => x.label)).toEqual(['NewTag']);
			});

			it('should preserve the marked item when unselecting shifts or shortens filtered items', () => {
				cmpRef.setInput('hideSelected', true);
				cmpRef.setInput('groupBy', 'groupKey');
				list.setItems([
					{ label: 'Apple', groupKey: 'G1' },
					{ label: 'Banana', groupKey: 'G1' },
					{ label: 'Apricot', groupKey: 'G2' },
					{ label: 'Cherry', groupKey: 'G3' },
				]);

				// Pre-select Cherry, filter to 'Ap' -> [G1, Apple, G2, Apricot]
				list.select(list.items[6]); // Cherry
				list.filter('Ap');
				// Selecting Apple leaves empty header G1 in filteredItems: [G1, G2, Apricot]
				list.select(list.items[1]); // Apple
				list.markItem(list.items[4]); // Apricot at index 2
				expect(list.markedItem?.label).toBe('Apricot');

				// Unselecting Cherry re-filters and drops empty header G1 -> [G2, Apricot]
				list.unselect(list.items[6]);
				expect(list.filteredItems.map((x) => x.label)).toEqual(['G2', 'Apricot']);
				expect(list.markedItem?.label).toBe('Apricot');
				expect(list.markedIndex).toBe(1);

				// Unselecting Apple restores G1 + Apple before G2 + Apricot -> Apricot stays marked
				list.unselect(list.items[1]);
				expect(list.filteredItems.map((x) => x.label)).toEqual(['G1', 'Apple', 'G2', 'Apricot']);
				expect(list.markedItem?.label).toBe('Apricot');
				expect(list.markedIndex).toBe(3);
			});

			it('should preserve active filter and marked item in clearSelected when hideSelected=true', () => {
				cmpRef.setInput('hideSelected', true);
				list.setItems([{ label: 'Apricot' }, { label: 'Apple' }, { label: 'Banana' }]);

				list.select(list.items[0]); // Apricot
				list.select(list.items[2]); // Banana
				list.filter('Ap');
				list.markItem(list.items[1]); // Apple at index 0

				// Simulate writeValue([Apricot]) after removing Banana with a copied model array
				list.clearSelected(false);
				list.select(list.items[0]); // re-select Apricot

				expect(list.filteredItems.map((x) => x.label)).toEqual(['Apple']);
				expect(list.markedItem?.label).toBe('Apple');
				expect(list.markedIndex).toBe(0);
			});
		});
	});

	describe('filter', () => {
		let list: ItemsList;
		let cmp: NgSelectComponent;
		let cmpRef: ComponentRef<NgSelectComponent>;
		beforeEach(async () => {
			const { component, componentRef } = await ngSelectFactory();
			cmp = component;
			cmpRef = componentRef;
			list = itemsListFactory(cmp);
		});

		it('should find item from items list', () => {
			list.setItems([
				{ label: 'K1 part1 part2', val: 'V1' },
				{ label: 'K2 part1 part2', val: 'V2' },
				{ label: 'K3 part1 part2.2', val: 'V3' },
				{ label: 'K4 part1 part2.2', val: 'V4' },
				{ label: 'K5 part1 part2.2 part3', val: 'V5' },
			]);

			list.filter('part1');
			expect(list.filteredItems.length).toBe(5);

			list.filter('part2.2');
			expect(list.filteredItems.length).toBe(3);

			list.filter('part3');
			expect(list.filteredItems.length).toBe(1);

			list.filter('nope');
			expect(list.filteredItems.length).toBe(0);
		});

		it.each([
			['cafe', 'café'],
			['ω', 'ώ'],
			['елка', 'ёлка'],
			['احمد', 'أحمد'],
			['احمد', 'أحمد'.normalize('NFD')],
			['اسلام', 'إسلام'],
			['امال', 'آمال'],
			['محمد', 'مُحَمَّد'],
			['שלום', 'שָׁלוֹם'],
		])('should ignore diacritics: "%s" and "%s"', (plain, marked) => {
			list.setItems([{ label: plain }, { label: marked }]);

			for (const term of [plain, marked]) {
				list.filter(term);
				expect(list.filteredItems.length).toBe(2);
			}

			list.setItems([{ label: marked }]);
			expect(list.findByLabel(plain)?.label).toBe(marked);
		});

		it('should not match a term made only of marks', () => {
			const fatha = '\u064E';
			list.setItems([{ label: 'Paris' }, { label: 'London' }]);

			expect(list.findByLabel(fatha)).toBeUndefined();

			list.filter(fatha);
			expect(list.filteredItems.length).toBe(0);
		});

		it('should keep different letters apart', () => {
			list.setItems([{ label: 'мой' }, { label: 'محمد' }]);

			for (const term of ['мои', 'احمد']) {
				list.filter(term);
				expect(list.filteredItems.length).toBe(0);
			}
		});

		it('should find item from grouped items list', async () => {
			cmpRef.setInput('groupBy', 'groupKey');
			list.setItems([
				// G1 group
				{ label: 'K1 part1 part2', val: 'V1', groupKey: 'G1' },
				{ label: 'K2 part1 part2', val: 'V2', groupKey: 'G1' },
				// G2 group
				{ label: 'K3 part1 part2.2', val: 'V3', groupKey: 'G2' },
				{ label: 'K4 part1 part2.2', val: 'V4', groupKey: 'G2' },
				{ label: 'K5 part1 part2.2 part3', val: 'V5', groupKey: 'G2' },
			]);

			list.filter('part1');
			expect(list.filteredItems.length).toBe(7); // 5 items + 2 groups

			list.filter('part2.2');
			expect(list.filteredItems.length).toBe(4); // 3 item + 1 group

			list.filter('part3');
			expect(list.filteredItems.length).toBe(2); // 1 item + 1 group

			list.filter('nope');
			expect(list.filteredItems.length).toBe(0);
		});

		it('should exclude child item if its parent is already selected when hideSelected=true', () => {
			cmpRef.setInput('hideSelected', true);
			cmpRef.setInput('groupBy', 'groupKey');
			list.setItems([
				{ label: 'K1', val: 'V1', groupKey: 'G1' },
				{ label: 'K2', val: 'V2', groupKey: 'G1' },
			]);

			list.select(list.items[0]); // select group;
			list.filter('K1');
			expect(list.filteredItems.length).toBe(0);
		});
	});

	describe('case-insensitive matching in a Turkish browser', () => {
		let list: ItemsList;

		beforeEach(async () => {
			const { component, componentRef } = await ngSelectFactory();
			componentRef.setInput('bindLabel', 'label');
			list = itemsListFactory(component);
			// Lowercase the way a Turkish browser does, where "I" becomes "ı".
			vi.spyOn(String.prototype, 'toLocaleLowerCase').mockImplementation(function (this: string) {
				return this.replaceAll('I', 'ı').toLowerCase();
			});
			list.setItems([{ label: 'INBOX' }, { label: 'Istanbul' }]);
		});

		afterEach(() => vi.restoreAllMocks());

		it('should filter regardless of the case of "i"', () => {
			list.filter('inbox');
			expect(list.filteredItems.map((item) => item.label)).toEqual(['INBOX']);
		});

		it('should find by label regardless of the case of "i"', () => {
			expect(list.findByLabel('ista')?.label).toBe('Istanbul');
		});
	});

	describe('map selected', () => {
		let list: ItemsList;
		let cmp: NgSelectComponent;
		let cmpRef: ComponentRef<NgSelectComponent>;
		beforeEach(async () => {
			const { component, componentRef } = await ngSelectFactory();
			cmp = component;
			cmpRef = componentRef;
			componentRef.setInput('bindLabel', 'name');
			componentRef.setInput('multiple', true);
			cmpRef.setInput('selectableGroupAsModel', false);
			cmpRef.setInput('groupBy', 'country');
			list = itemsListFactory(cmp);
		});

		it('should map selected items from items', () => {
			list.select(list.mapItem({ name: 'Adam' }, null));
			list.select(list.mapItem({ name: 'Samantha' }, null));
			list.select(list.mapItem({ name: 'Amalie' }, null));

			list.setItems([
				{ name: 'Adam', country: 'United States' },
				{ name: 'Samantha', country: 'United States' },
				{ name: 'Amalie', country: 'Argentina' },
			]);

			list.mapSelectedItems();

			expect(list.selectedItems.length).toBe(3);
			expect(list.selectedItems[0].parent.label).toBe('United States');
			expect(list.selectedItems[0].selected).toBeTruthy();
			expect(list.items[0].label).toBe('United States');
			expect(list.items[0].selected).toBeTruthy();
		});

		it('should remove selected items from filtered items when hideSelected=true', () => {
			cmpRef.setInput('hideSelected', true);
			list.select(list.mapItem({ name: 'Adam' }, null));

			list.setItems([
				{ name: 'Adam', country: 'United States' },
				{ name: 'Samantha', country: 'United States' },
			]);

			list.mapSelectedItems();

			expect(list.selectedItems.length).toBe(1);
			expect(list.filteredItems.some((x) => x.label === 'Adam' && !x.children)).toBe(false);
			expect(list.filteredItems.some((x) => x.label === 'Samantha')).toBe(true);
		});

		it('should retain items order', () => {
			list.select(list.mapItem({ name: 'Samantha' }, null));
			list.select(list.mapItem({ name: 'Other' }, null));
			list.select(list.mapItem({ name: 'Amalie' }, null));

			list.setItems([
				{ name: 'Samantha', country: 'United States' },
				{ name: 'Amalie', country: 'Argentina' },
			]);

			list.mapSelectedItems();

			expect(list.selectedItems.length).toBe(3);
			expect(list.selectedItems[0].label).toBe('Samantha');
			expect(list.selectedItems[1].label).toBe('Other');
			expect(list.selectedItems[2].label).toBe('Amalie');
		});
	});

	describe('markSelectedOrDefault', () => {
		let list: ItemsList;
		let cmp: NgSelectComponent;

		beforeEach(async () => {
			const { component } = await ngSelectFactory();
			cmp = component;
			list = itemsListFactory(cmp);
			const items = Array.from(Array(30)).map((_, index) => `item-${index}`);
			list.setItems(items);
		});

		it('should mark first item', () => {
			list.markSelectedOrDefault(true);
			expect(list.markedIndex).toBe(0);
		});

		it('should mark first selected item even if another item was marked', () => {
			list.select(list.items[10]);
			list.markSelectedOrDefault();
			expect(list.markedIndex).toBe(10);

			list.markNextItem();
			list.markNextItem();
			list.markNextItem();
			list.markSelectedOrDefault();
			expect(list.markedIndex).toBe(10);
		});

		it('should skip disabled selected items and fall back to first enabled item', () => {
			list.select(list.items[10]);
			list.items[10].disabled = true;

			list.markSelectedOrDefault(true);
			expect(list.markedIndex).toBe(0);
		});

		it('should mark first after last marked item was filtered out', () => {
			list.markSelectedOrDefault(true);
			list.markNextItem();
			list.filter('item-0');
			list.markSelectedOrDefault(true);
			expect(list.markedIndex).toBe(0);
			list.markNextItem();
			expect(list.markedIndex).toBe(0);
		});
	});

	describe('markNextItem', () => {
		it('should skip disabled items when stepping', async () => {
			const { component } = await ngSelectFactory();
			const list = itemsListFactory(component);
			list.setItems([{ label: 'K1' }, { label: 'K2', disabled: true }, { label: 'K3' }]);

			list.markSelectedOrDefault(true);
			expect(list.markedIndex).toBe(0);

			list.markNextItem();
			expect(list.markedIndex).toBe(2);
		});

		it('should skip a long run of disabled items without overflowing the stack', async () => {
			const { component } = await ngSelectFactory();
			const list = itemsListFactory(component);
			const items = Array.from({ length: 20_002 }, (_, index) => ({
				label: `item-${index}`,
				disabled: index !== 0 && index !== 20_001,
			}));
			list.setItems(items);

			list.markSelectedOrDefault(true);
			expect(list.markedIndex).toBe(0);

			list.markNextItem();
			expect(list.markedIndex).toBe(20_001);

			list.markPreviousItem();
			expect(list.markedIndex).toBe(0);
		});
	});

	describe('resolveNested', () => {
		it('should return null when an intermediate key resolves to null', async () => {
			const { component } = await ngSelectFactory();
			const list = itemsListFactory(component);

			expect(list.resolveNested({ city: null }, 'city.name')).toBeNull();
			expect(list.resolveNested({ city: { name: 'Paris' } }, 'city.name')).toBe('Paris');
		});
	});

	describe('groupBy', () => {
		let list: ItemsList;
		let cmpRef: ComponentRef<NgSelectComponent>;

		beforeEach(async () => {
			const { component, componentRef } = await ngSelectFactory();
			cmpRef = componentRef;
			componentRef.setInput('bindLabel', 'name');
			list = itemsListFactory(component);
		});

		it('should map nested group to empty children when its group key is missing', () => {
			cmpRef.setInput('groupBy', 'accounts');
			list.setItems([{ groupName: 'G1', accounts: [{ name: 'A1' }] }, { groupName: 'G2', accounts: null }, null]);

			const groups = list.items.filter((x) => x.children);
			expect(groups.length).toBe(3);
			expect(groups[0].children.length).toBe(1);
			expect(groups[1].children.length).toBe(0);
			expect(groups[2].children.length).toBe(0);
		});

		it('should detect pre-grouped items even when the first parent has no children array', () => {
			cmpRef.setInput('bindLabel', 'title');
			cmpRef.setInput('groupBy', 'subprojects');
			list.setItems([
				{ id: 'p0', title: 'Project 0' },
				{ id: 'p1', title: 'Project A', subprojects: [{ id: 's1', title: 'Sub 1' }] },
			]);

			expect(list.items.length).toBe(3);
			expect(list.items[0].label).toBe('Project 0');
			expect(list.items[0].children).toEqual([]);
			expect(list.items[1].label).toBe('Project A');
			expect(list.items[1].children.length).toBe(1);
			expect(list.items[2].parent).toBe(list.items[1]);
		});

		it('should select and unselect a childless pre-grouped parent when selectableGroupAsModel is false', () => {
			cmpRef.setInput('bindLabel', 'title');
			cmpRef.setInput('bindValue', 'id');
			cmpRef.setInput('groupBy', 'subprojects');
			cmpRef.setInput('multiple', true);
			cmpRef.setInput('selectableGroup', true);
			cmpRef.setInput('selectableGroupAsModel', false);
			list.setItems([
				{ id: 'p0', title: 'Project 0', subprojects: [] },
				{ id: 'p1', title: 'Project A', subprojects: [{ id: 's1', title: 'Sub 1' }] },
			]);

			list.select(list.items[0]);
			expect(list.selectedItems).toEqual([list.items[0]]);
			expect(list.items[0].selected).toBe(true);

			list.unselect(list.items[0]);
			expect(list.selectedItems).toEqual([]);
			expect(list.items[0].selected).toBe(false);
		});

		it('should not duplicate a childless pre-grouped parent when selectableGroupAsModel is true', () => {
			cmpRef.setInput('bindLabel', 'title');
			cmpRef.setInput('groupBy', 'subprojects');
			cmpRef.setInput('multiple', true);
			cmpRef.setInput('selectableGroup', true);
			cmpRef.setInput('selectableGroupAsModel', true);
			list.setItems([
				{ id: 'p0', title: 'Project 0', subprojects: [] },
				{ id: 'p1', title: 'Project A', subprojects: [{ id: 's1', title: 'Sub 1' }] },
			]);

			list.select(list.items[0]);
			expect(list.selectedItems.length).toBe(1);
			expect(list.selectedItems[0]).toBe(list.items[0]);
		});

		it('should match childless pre-grouped parents when filtering and respect hideSelected', () => {
			cmpRef.setInput('bindLabel', 'title');
			cmpRef.setInput('groupBy', 'subprojects');
			cmpRef.setInput('multiple', true);
			cmpRef.setInput('selectableGroup', true);
			cmpRef.setInput('hideSelected', true);
			list.setItems([
				{ id: 'p0', title: 'Project 0', subprojects: [] },
				{ id: 'p1', title: 'Project A', subprojects: [{ id: 's1', title: 'Subproject 1 of A' }] },
			]);

			list.filter('Project 0');
			expect(list.filteredItems).toEqual([list.items[0]]);

			list.select(list.items[0]);
			list.filter('Project 0');
			expect(list.filteredItems).toEqual([]);
		});

		it('should find a selectable pre-grouped parent by bindValue', () => {
			cmpRef.setInput('bindLabel', 'title');
			cmpRef.setInput('bindValue', 'id');
			cmpRef.setInput('groupBy', 'subprojects');
			cmpRef.setInput('selectableGroup', true);
			list.setItems([
				{ id: 'p0', title: 'Project 0', subprojects: [] },
				{ id: 'p1', title: 'Project A', subprojects: [{ id: 's1', title: 'Sub 1' }] },
			]);

			expect(list.findItem('p0')).toBe(list.items[0]);
			expect(list.findItem('s1')).toBe(list.items[2]);
		});
	});

	describe('htmlId', () => {
		let list: ItemsList;
		let cmp: NgSelectComponent;
		let cmpRef: ComponentRef<NgSelectComponent>;

		beforeEach(async () => {
			const { component, componentRef } = await ngSelectFactory();
			cmp = component;
			cmpRef = componentRef;
			componentRef.setInput('bindLabel', 'name');
			list = itemsListFactory(cmp);
		});

		function optionHtmlIds(): string[] {
			return list.filteredItems.filter((x) => !x.children).map((x) => x.htmlId);
		}

		it('should assign a unique htmlId to every option when grouping by key', () => {
			cmpRef.setInput('groupBy', 'groupKey');
			list.setItems([
				{ name: 'K1', groupKey: 'G1' },
				{ name: 'K2', groupKey: 'G1' },
				{ name: 'K3', groupKey: 'G2' },
				{ name: 'K4', groupKey: 'G2' },
			]);

			const ids = optionHtmlIds();
			expect(ids.length).toBe(4);
			expect(new Set(ids).size).toBe(ids.length);
		});

		it('should assign a unique htmlId to every option when items are provided as nested groups', () => {
			// #2710 — group children were re-mapped with their in-group index, producing duplicate htmlIds
			// (e.g. `${dropdownId}-0`) across groups, so scrollTo() targeted the wrong element.
			cmpRef.setInput('groupBy', 'accounts');
			list.setItems([
				{ groupName: 'G1', accounts: [{ name: 'A1' }, { name: 'A2' }] },
				{ groupName: 'G2', accounts: [{ name: 'B1' }, { name: 'B2' }] },
			]);

			const ids = optionHtmlIds();
			expect(ids.length).toBe(4);
			expect(new Set(ids).size).toBe(ids.length);
		});

		it('should keep htmlId in sync with the flattened index for grouped options', () => {
			cmpRef.setInput('groupBy', 'groupKey');
			list.setItems([
				{ name: 'K1', groupKey: 'G1' },
				{ name: 'K2', groupKey: 'G2' },
			]);

			for (const item of list.filteredItems.filter((x) => !x.children)) {
				expect(item.htmlId).toBe(`${cmp.dropdownId}-${item.index}`);
			}
		});
	});

	function itemsListFactory(cmp: NgSelectComponent): ItemsList {
		return new ItemsList(cmp, new DefaultSelectionModel());
	}

	async function ngSelectFactory(): Promise<{
		component: NgSelectComponent;
		componentRef: ComponentRef<NgSelectComponent>;
	}> {
		await TestBed.configureTestingModule({
			imports: [NgSelectComponent],
			providers: [provideNgSelect()],
		}).compileComponents();

		const fixture = TestBed.createComponent(NgSelectComponent);

		const component = fixture.componentInstance;
		const componentRef = fixture.componentRef;
		fixture.detectChanges();

		return {
			component,
			componentRef,
		};
	}
});
