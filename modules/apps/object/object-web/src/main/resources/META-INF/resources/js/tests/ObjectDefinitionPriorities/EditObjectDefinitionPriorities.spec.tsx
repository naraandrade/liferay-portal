/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fetchMock from 'fetch-mock';
import React from 'react';

import '@testing-library/jest-dom';

import EditObjectDefinitionPriorities from '../../components/ObjectDefinitionPriorities/EditObjectDefinitionPriorities';

const renderEditObjectDefinitionPriorities = async () => {
	fetchMock.mockGlobal();

	fetchMock.get(
		'/o/object-admin/v1.0/object-definitions/by-external-reference-code/THREAD',
		{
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
		}
	);

	render(
		<EditObjectDefinitionPriorities
			metadataObjectFieldNames={['createDate']}
			objectDefinitionExternalReferenceCode="THREAD"
		/>
	);

	await screen.findByText('arrange-fields-and-relationships');
};

const getRowLabels = () =>
	screen
		.getAllByRole('row')
		.slice(1)
		.map((row) => (row as HTMLTableRowElement).cells[1].textContent);

afterEach(() => {
	fetchMock.hardReset();
});

describe('EditObjectDefinitionPriorities', () => {
	it('lists the fields and relationships to drag', async () => {
		await renderEditObjectDefinitionPriorities();

		expect(getRowLabels()).toEqual(['Title', 'Messages']);
		expect(screen.getAllByRole('button', {name: /^drag/})).toHaveLength(2);
		expect(screen.getByRole('button', {name: 'save'})).toBeDisabled();
	});

	it('locks the metadata fields shown with the checkbox', async () => {
		await renderEditObjectDefinitionPriorities();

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
		await renderEditObjectDefinitionPriorities();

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
