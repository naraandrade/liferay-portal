/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {render, screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fetchMock from 'fetch-mock';
import React from 'react';

import '@testing-library/jest-dom';

import {ModalEditObjectDefinitionPriorities} from '../../components/ObjectDefinitionPriorities/ModalEditObjectDefinitionPriorities';

const renderModalEditObjectDefinitionPriorities = async () => {
	fetchMock.mockGlobal();

	fetchMock.get('/o/object-admin/v1.0/object-definitions/1', {
		defaultLanguageId: 'en_US',
		label: {en_US: 'Thread'},
		name: 'Thread',
		objectFields: [
			{
				businessType: 'Text',
				id: 1,
				label: {en_US: 'Title'},
				name: 'title',
				system: false,
			},
			{
				businessType: 'DateTime',
				id: 2,
				label: {en_US: 'Create Date'},
				name: 'createDate',
				system: true,
			},
		],
		objectRelationships: [
			{
				id: 3,
				label: {en_US: 'Messages'},
				name: 'messages',
				system: false,
				type: 'oneToMany',
			},
		],
	});

	render(
		<ModalEditObjectDefinitionPriorities
			metadataObjectFieldNames={['createDate']}
			objectDefinitionId={1}
			onClose={() => {}}
		/>
	);

	await screen.findByText('Title');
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

	it('lists the fields and relationships to drag', async () => {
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

		expect(getRowLabels()).toEqual(['Title', 'Create Date', 'Messages']);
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
});
