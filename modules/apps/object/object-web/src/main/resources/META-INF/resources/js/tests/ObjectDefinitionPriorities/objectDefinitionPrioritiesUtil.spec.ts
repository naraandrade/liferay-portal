/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {
	ObjectDefinitionPriorityRow,
	assignObjectDefinitionPriorities,
	getObjectDefinitionPriorityRows,
	moveObjectDefinitionPriorityRows,
} from '../../components/ObjectDefinitionPriorities/objectDefinitionPrioritiesUtil';

const objectDefinition = {
	defaultLanguageId: 'en_US',
	objectFields: [
		{
			businessType: 'Text',
			externalReferenceCode: 'TITLE',
			id: 1,
			label: {en_US: 'Title'},
			name: 'title',
			priority: 3000,
			system: false,
		},
		{
			businessType: 'DateTime',
			externalReferenceCode: 'CREATE_DATE',
			id: 2,
			label: {},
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
			name: 'createDate',
			priority: 2000,
			system: false,
		},
	],
} as unknown as ObjectDefinition;

const getRow = (
	externalReferenceCode: string,
	metadata = false
): ObjectDefinitionPriorityRow => ({
	externalReferenceCode,
	id: 1,
	kind: 'objectField',
	label: externalReferenceCode,
	metadata,
	system: metadata,
	type: 'text',
});

describe('getObjectDefinitionPriorityRows', () => {
	it('lists the fields and relationships by priority and flags the metadata fields only', () => {
		expect(
			getObjectDefinitionPriorityRows(['createDate'], objectDefinition)
		).toEqual([
			{
				externalReferenceCode: 'CREATE_DATE',
				id: 2,
				kind: 'objectField',
				label: 'createDate',
				metadata: true,
				priority: 1000,
				system: true,
				type: 'date-time',
			},
			{
				externalReferenceCode: 'MESSAGES',
				id: 3,
				kind: 'objectRelationship',
				label: 'Messages',
				metadata: false,
				priority: 2000,
				system: false,
				type: 'relationship',
			},
			{
				externalReferenceCode: 'TITLE',
				id: 1,
				kind: 'objectField',
				label: 'Title',
				metadata: false,
				priority: 3000,
				system: false,
				type: 'text',
			},
		]);
	});
});

describe('moveObjectDefinitionPriorityRows', () => {
	it('applies the new order around the metadata rows, which stay in place', () => {
		const createDate = getRow('CREATE_DATE', true);
		const messages = getRow('MESSAGES');
		const status = getRow('STATUS', true);
		const title = getRow('TITLE');

		expect(
			moveObjectDefinitionPriorityRows(
				[title, messages],
				[createDate, messages, status, title]
			)
		).toEqual([createDate, title, status, messages]);
	});
});

describe('assignObjectDefinitionPriorities', () => {
	it('numbers the fields and relationships by the order of the rows, except the metadata fields', () => {
		const [createDate, messages, title] = getObjectDefinitionPriorityRows(
			['createDate'],
			objectDefinition
		);

		const {objectFields, objectRelationships} =
			assignObjectDefinitionPriorities(objectDefinition, [
				createDate,
				title,
				messages,
			]);

		expect(
			[...objectFields, ...objectRelationships].map(
				({externalReferenceCode, priority}) => [
					externalReferenceCode,
					priority,
				]
			)
		).toEqual([
			['TITLE', 2000],
			['CREATE_DATE', 1000],
			['MESSAGES', 3000],
		]);
	});
});
