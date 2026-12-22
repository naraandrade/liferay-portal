/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fetchMock from 'fetch-mock';
import React from 'react';

import '@testing-library/jest-dom';

import {ModalEditObjectDefinitionPriorities} from '../../components/ObjectDefinitionPriorities/ModalEditObjectDefinitionPriorities';

const METADATA_OBJECT_FIELD_NAMES = ['createDate'];

const OBJECT_DEFINITION_URL = '/o/object-admin/v1.0/object-definitions/1';

const renderModalEditObjectDefinitionPriorities = async (
	onClose = () => {}
) => {
	fetchMock.mockGlobal();

	fetchMock.get(OBJECT_DEFINITION_URL, {
		defaultLanguageId: 'en_US',
		label: {en_US: 'Thread'},
		name: 'Thread',
		objectFields: [
			{
				businessType: 'Text',
				externalReferenceCode: 'TITLE',
				id: 1,
				label: {en_US: 'Title'},
				name: 'title',
				priority: 2000,
				system: false,
			},
			{
				businessType: 'DateTime',
				externalReferenceCode: 'CREATE_DATE',
				id: 2,
				label: {en_US: 'Create Date'},
				name: 'createDate',
				priority: 1000,
				system: true,
			},
		],
		objectRelationships: [
			{
				externalReferenceCode: 'MESSAGES',
				id: 3,
				label: {en_US: 'Messages'},
				name: 'messages',
				priority: 3000,
				system: false,
				type: 'oneToMany',
			},
		],
	});

	render(
		<ModalEditObjectDefinitionPriorities
			metadataObjectFieldNames={METADATA_OBJECT_FIELD_NAMES}
			objectDefinitionId={1}
			onClose={onClose}
		/>
	);

	await screen.findByText('Title');
};

const moveTitleAfterMessages = () => {
	for (const key of ['Enter', 'ArrowDown', 'Enter']) {
		fireEvent.keyDown(screen.getByRole('button', {name: /^drag.*Title/}), {
			key,
		});
	}
};

const getRowLabels = () =>
	screen
		.getAllByRole('row')
		.slice(1)
		.map((row) => within(row).getAllByRole('cell')[1].textContent);

afterEach(() => {
	fetchMock.hardReset();
});

describe('ModalEditObjectDefinitionPriorities', () => {
	it('closes when the object definition cannot be loaded', async () => {
		fetchMock.mockGlobal();

		fetchMock.get('/o/object-admin/v1.0/object-definitions/1', {
			body: {status: 'NOT_FOUND'},
			status: 404,
		});

		const onClose = jest.fn();

		render(
			<ModalEditObjectDefinitionPriorities
				objectDefinitionId={1}
				onClose={onClose}
			/>
		);

		await waitFor(() => expect(onClose).toHaveBeenCalled());

		expect(
			await screen.findByText('an-unexpected-error-occurred')
		).toBeInTheDocument();
	});

	it('lists the fields and relationships by priority to drag', async () => {
		await renderModalEditObjectDefinitionPriorities();

		expect(
			screen.getByRole('dialog', {
				name: 'arrange-fields-and-relationships',
			})
		).toBeInTheDocument();

		expect(getRowLabels()).toEqual(['Title', 'Messages']);
		expect(screen.getAllByRole('button', {name: /^drag/})).toHaveLength(2);
		expect(screen.getByRole('button', {name: 'save'})).toBeDisabled();
	});

	it('locks the metadata fields shown with the checkbox', async () => {
		await renderModalEditObjectDefinitionPriorities();

		await userEvent.click(
			screen.getByLabelText('show-default-system-fields-x')
		);

		expect(getRowLabels()).toEqual(['Create Date', 'Title', 'Messages']);
		expect(
			screen.getByTitle(
				'liferay-sets-the-order-of-the-default-system-fields'
			)
		).toBeInTheDocument();
		expect(screen.getAllByRole('button', {name: /^drag/})).toHaveLength(2);
	});

	it('searches the fields and relationships, which cannot move meanwhile', async () => {
		await renderModalEditObjectDefinitionPriorities();

		await userEvent.type(screen.getByPlaceholderText('search'), 'mess');

		expect(getRowLabels()).toEqual(['Messages']);

		const handle = screen.getByRole('button', {name: /^drag/});

		expect(handle).toHaveAttribute('aria-disabled', 'true');
		expect(handle).toHaveAttribute(
			'title',
			'clear-the-search-to-arrange-the-order'
		);
	});

	it('moves an item without saving the order', async () => {
		await renderModalEditObjectDefinitionPriorities();

		moveTitleAfterMessages();

		expect(getRowLabels()).toEqual(['Messages', 'Title']);
		expect(fetchMock.callHistory.calls()).toHaveLength(1);
		expect(screen.getByRole('button', {name: 'save'})).toBeEnabled();
	});

	it('saves the order of the modal and keeps the priorities of the metadata fields', async () => {
		fetchMock.put(OBJECT_DEFINITION_URL, 200);

		const onClose = jest.fn();

		await renderModalEditObjectDefinitionPriorities(onClose);

		moveTitleAfterMessages();

		await userEvent.click(screen.getByRole('button', {name: 'save'}));

		expect(
			await screen.findByText(
				'the-order-of-x-fields-and-relationships-was-saved'
			)
		).toBeInTheDocument();

		await waitFor(() => expect(onClose).toHaveBeenCalled());

		const {objectFields, objectRelationships} = JSON.parse(
			fetchMock.callHistory.lastCall(OBJECT_DEFINITION_URL, {
				method: 'PUT',
			})!.options.body as string
		);

		expect(
			[...objectFields, ...objectRelationships].map(
				({externalReferenceCode, priority}) => [
					externalReferenceCode,
					priority,
				]
			)
		).toEqual([
			['TITLE', 3000],
			['CREATE_DATE', 1000],
			['MESSAGES', 2000],
		]);
	});

	it('keeps the moved items and shows the error when the order cannot be saved', async () => {
		fetchMock.put(OBJECT_DEFINITION_URL, {
			body: {title: 'Priority must be greater than 1000'},
			status: 400,
		});

		const onClose = jest.fn();

		await renderModalEditObjectDefinitionPriorities(onClose);

		moveTitleAfterMessages();

		await userEvent.click(screen.getByRole('button', {name: 'save'}));

		expect(
			await screen.findByText('Priority must be greater than 1000')
		).toBeInTheDocument();

		expect(getRowLabels()).toEqual(['Messages', 'Title']);
		expect(onClose).not.toHaveBeenCalled();
	});
});
