/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom';
import {render, screen} from '@testing-library/react';

// @ts-ignore

import fetchMock from 'fetch-mock';
import React from 'react';

import {ModalAddObjectRelationship} from '../../components/ObjectRelationship/ModalAddObjectRelationship';

const objectDefinition = {
	externalReferenceCode: '123',
	id: 1,
	label: {en_US: 'Warranty Claim'},
	name: 'WarrantyClaim',
};

jest.mock('frontend-js-web', () => ({
	...(jest.requireActual('frontend-js-web') as object),
	createResourceURL: jest.fn(() => {
		return {
			href: 'http://localhost/url',
		};
	}),
}));

const renderComponent = () =>
	render(
		<ModalAddObjectRelationship
			baseResourceURL="baseResourceURL"
			handleOnClose={() => {}}
			learnResources={{}}
			objectDefinitionExternalReferenceCode1="123"
			objectRelationshipParameterRequired={false}
		/>
	);

describe('ModalAddObjectRelationship', () => {
	afterAll(() => {
		jest.restoreAllMocks();
	});

	afterEach(() => {
		delete Liferay.FeatureFlags['LPD-110248'];

		fetchMock.hardReset();
	});

	beforeEach(() => {
		fetchMock.mockGlobal();

		fetchMock.get('http://localhost/url', {
			objectRelationshipTypes: ['oneToMany'],
		});
		fetchMock.get(
			/\/o\/object-admin\/v1\.0\/object-definitions\/by-external-reference-code\/.+/,
			objectDefinition
		);
		fetchMock.get(/\/o\/object-admin\/v1\.0\/object-definitions\?.*/, {
			items: [objectDefinition],
			totalCount: 1,
		});
	});

	it('says that new items go to the end of the order when fields and relationships can be arranged', async () => {
		Liferay.FeatureFlags['LPD-110248'] = true;

		renderComponent();

		expect(
			await screen.findByText(
				'new-items-are-added-at-the-end-of-the-order'
			)
		).toBeInTheDocument();
	});

	it('says nothing about the order when fields and relationships cannot be arranged', async () => {
		renderComponent();

		await screen.findByText('new-relationship');

		expect(
			screen.queryByText('new-items-are-added-at-the-end-of-the-order')
		).not.toBeInTheDocument();
	});
});
