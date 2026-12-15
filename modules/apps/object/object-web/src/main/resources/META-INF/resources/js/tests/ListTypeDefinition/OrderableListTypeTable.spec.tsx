/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {fireEvent, render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import '@testing-library/jest-dom';

import OrderableListTypeTable from '../../components/ListTypeDefinition/OrderableListTypeTable';

const getListTypeEntry = (id: number, name: string): ListTypeEntry => ({
	externalReferenceCode: `erc-${id}`,
	id,
	key: `key${id}`,
	listTypeDefinitionId: 1,
	name,
	name_i18n: {en_US: name},
});

const LIST_TYPE_ENTRIES = [
	getListTypeEntry(101, 'High'),
	getListTypeEntry(102, 'Medium'),
	getListTypeEntry(103, 'Low'),
];

const fire = jest.fn();

const renderTable = ({
	listTypeEntries = LIST_TYPE_ENTRIES,
	readOnly = false,
	setValues = jest.fn(),
} = {}) =>
	render(
		<OrderableListTypeTable
			listTypeDefinitionId={1}
			readOnly={readOnly}
			setValues={setValues}
			values={{id: 1, listTypeEntries}}
		/>
	);

describe('OrderableListTypeTable', () => {
	beforeEach(() => {
		fire.mockClear();

		Liferay.Util.getOpener = () => ({Liferay: {fire}}) as unknown as Window;
	});

	it('lists the items in the given order with their key and external reference code', () => {
		renderTable();

		expect(
			screen.getAllByRole('link').map((link) => link.textContent)
		).toEqual(['High', 'Medium', 'Low']);
		expect(screen.getByText('key102')).toBeInTheDocument();
		expect(
			screen.getByText(
				'arrange-the-items-in-the-order-you-want-the-new-order-is-saved-when-you-save-the-picklist'
			)
		).toBeInTheDocument();
		expect(screen.getByText('erc-102')).toBeInTheDocument();
	});

	it('changes the order in the form when an item is moved', () => {
		const setValues = jest.fn();

		renderTable({setValues});

		const handle = screen.getByRole('button', {name: 'drag-High'});

		fireEvent.keyDown(handle, {key: 'Enter'});
		fireEvent.keyDown(handle, {key: 'ArrowDown'});
		fireEvent.keyDown(handle, {key: 'Enter'});

		expect(setValues).toHaveBeenCalledWith({
			listTypeEntries: [
				LIST_TYPE_ENTRIES[1],
				LIST_TYPE_ENTRIES[0],
				LIST_TYPE_ENTRIES[2],
			],
		});
	});

	it('does not let items be moved while searching', () => {
		const setValues = jest.fn();

		renderTable({setValues});

		fireEvent.change(screen.getByPlaceholderText('search'), {
			target: {value: 'High'},
		});

		const handle = screen.getByRole('button', {name: 'drag-High'});

		expect(handle).toHaveAttribute('aria-disabled', 'true');

		fireEvent.keyDown(handle, {key: 'Enter'});
		fireEvent.keyDown(handle, {key: 'ArrowDown'});
		fireEvent.keyDown(handle, {key: 'Enter'});

		expect(setValues).not.toHaveBeenCalled();
	});

	it('sorts the items by name in natural order', async () => {
		const listTypeEntries = [
			getListTypeEntry(101, 'Level 10'),
			getListTypeEntry(102, 'level 2'),
			getListTypeEntry(103, 'Level 1'),
			getListTypeEntry(104, 'Basic'),
		];
		const setValues = jest.fn();

		renderTable({listTypeEntries, setValues});

		await userEvent.click(
			screen.getByRole('button', {name: 'arrange-by-name'})
		);

		expect(setValues).toHaveBeenCalledWith({
			listTypeEntries: [
				listTypeEntries[3],
				listTypeEntries[2],
				listTypeEntries[1],
				listTypeEntries[0],
			],
		});
	});

	it('sorts the items hidden by a search too', async () => {
		const setValues = jest.fn();

		renderTable({setValues});

		fireEvent.change(screen.getByPlaceholderText('search'), {
			target: {value: 'Medium'},
		});

		expect(
			screen.getAllByRole('link').map((link) => link.textContent)
		).toEqual(['Medium']);

		await userEvent.click(
			screen.getByRole('button', {name: 'arrange-by-name'})
		);

		expect(setValues).toHaveBeenCalledWith({
			listTypeEntries: [
				LIST_TYPE_ENTRIES[0],
				LIST_TYPE_ENTRIES[2],
				LIST_TYPE_ENTRIES[1],
			],
		});
	});

	it('does not offer to sort fewer than two items', () => {
		renderTable({listTypeEntries: [LIST_TYPE_ENTRIES[0]]});

		expect(
			screen.queryByRole('button', {name: 'arrange-by-name'})
		).not.toBeInTheDocument();
	});

	it('opens the item when its name is clicked', async () => {
		renderTable();

		await userEvent.click(screen.getByRole('link', {name: 'Medium'}));

		expect(fire).toHaveBeenCalledWith(
			'openListTypeEntriesModal',
			expect.objectContaining({
				itemId: 102,
				itemKey: 'key102',
				modalType: 'edit',
				pickListId: 1,
			})
		);
	});

	it('opens the new item modal from the add button', async () => {
		renderTable();

		await userEvent.click(screen.getByRole('button', {name: 'add-item'}));

		expect(fire).toHaveBeenCalledWith(
			'openListTypeEntriesModal',
			expect.objectContaining({modalType: 'add', pickListId: 1})
		);
	});

	it('offers to add an item when the picklist has none', () => {
		renderTable({listTypeEntries: []});

		expect(screen.getByText('no-items')).toBeInTheDocument();
		expect(screen.getAllByRole('button', {name: 'add-item'})).toHaveLength(
			2
		);
	});

	it('does not let a read only picklist be changed', () => {
		renderTable({readOnly: true});

		expect(screen.getAllByRole('link')).toHaveLength(3);
		expect(
			screen.queryByRole('button', {name: /^drag-/})
		).not.toBeInTheDocument();
		expect(
			screen.queryByRole('button', {name: 'add-item'})
		).not.toBeInTheDocument();
		expect(
			screen.queryByRole('button', {name: 'arrange-by-name'})
		).not.toBeInTheDocument();
		expect(
			screen.queryByText(
				'arrange-the-items-in-the-order-you-want-the-new-order-is-saved-when-you-save-the-picklist'
			)
		).not.toBeInTheDocument();
	});
});
