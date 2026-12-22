/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {priorityUtils, stringUtils} from '@liferay/object-js-components-web';

import {getObjectFieldBusinessTypeLabel} from '../../utils/getObjectFieldBusinessTypeLabel';

export interface ObjectDefinitionPriorityRow {
	externalReferenceCode: string;
	id: number;
	kind: 'objectField' | 'objectRelationship';
	label: string;
	metadata: boolean;
	priority?: number;
	system: boolean;
	type: string;
}

/**
 * Returns the ID of a row of the Arrange Order modal, which is unique
 * across fields and relationships.
 */
export function getObjectDefinitionPriorityRowId({
	id,
	kind,
}: ObjectDefinitionPriorityRow) {
	return `${kind}#${id}`;
}

/**
 * Returns the object definition's fields and relationships as the rows of
 * the Arrange Order modal, ordered by priority. The metadata fields are
 * flagged because they cannot be moved.
 *
 * @example
 * getObjectDefinitionPriorityRows(['createDate'], objectDefinition);
 *
 * // [
 * // 	{externalReferenceCode: 'CREATE_DATE', id: 2, kind: 'objectField', label: 'Create Date', metadata: true, priority: 1000, system: true, type: 'Date and Time'},
 * // 	{externalReferenceCode: 'MESSAGES', id: 3, kind: 'objectRelationship', label: 'Messages', metadata: false, priority: 2000, system: false, type: 'Relationship'},
 * // 	{externalReferenceCode: 'TITLE', id: 1, kind: 'objectField', label: 'Title', metadata: false, priority: 3000, system: false, type: 'Text'},
 * // ]
 */
export function getObjectDefinitionPriorityRows(
	metadataObjectFieldNames: string[],
	objectDefinition: ObjectDefinition
): ObjectDefinitionPriorityRow[] {
	const getLabel = ({
		label,
		name,
	}: {
		label: LocalizedValue<string>;
		name: string;
	}) =>
		stringUtils.getLocalizableLabel({
			fallbackLabel: name,
			fallbackLanguageId: objectDefinition.defaultLanguageId,
			labels: label,
		});

	return priorityUtils.sortByPriority<ObjectDefinitionPriorityRow>([
		...objectDefinition.objectFields.map((objectField) => ({
			externalReferenceCode: objectField.externalReferenceCode,
			id: objectField.id,
			kind: 'objectField' as const,
			label: getLabel(objectField),
			metadata: metadataObjectFieldNames.includes(objectField.name),
			priority: objectField.priority,
			system: objectField.system ?? false,
			type: getObjectFieldBusinessTypeLabel(objectField.businessType),
		})),
		...objectDefinition.objectRelationships.map((objectRelationship) => ({
			externalReferenceCode: objectRelationship.externalReferenceCode,
			id: objectRelationship.id,
			kind: 'objectRelationship' as const,
			label: getLabel(objectRelationship),
			metadata: false,
			priority: objectRelationship.priority,
			system: objectRelationship.system ?? false,
			type: Liferay.Language.get('relationship'),
		})),
	]);
}

/**
 * Returns the rows with the movable ones in the given order. The metadata
 * rows keep their positions.
 *
 * @example
 * moveObjectDefinitionPriorityRows([messages, title], [createDate, title, messages]);
 *
 * // [createDate, messages, title]
 */
export function moveObjectDefinitionPriorityRows(
	movedRows: ObjectDefinitionPriorityRow[],
	rows: ObjectDefinitionPriorityRow[]
) {
	const movableRows = movedRows.filter(({metadata}) => !metadata);

	let index = 0;

	return rows.map((row) => (row.metadata ? row : movableRows[index++]));
}

/**
 * Returns the object definition with the priorities of its fields and
 * relationships numbered by the order of the rows, matched by external
 * reference code. The metadata fields keep their priorities.
 */
export function assignObjectDefinitionPriorities(
	objectDefinition: ObjectDefinition,
	rows: ObjectDefinitionPriorityRow[]
): ObjectDefinition {
	const priorities = new Map(
		priorityUtils
			.assignPrioritiesByOrder(rows)
			.filter(({metadata}) => !metadata)
			.map(({externalReferenceCode, kind, priority}) => [
				`${kind}#${externalReferenceCode}`,
				priority,
			])
	);

	return {
		...objectDefinition,
		objectFields: objectDefinition.objectFields.map((objectField) => ({
			...objectField,
			priority:
				priorities.get(
					`objectField#${objectField.externalReferenceCode}`
				) ?? objectField.priority,
		})),
		objectRelationships: objectDefinition.objectRelationships.map(
			(objectRelationship) => ({
				...objectRelationship,
				priority:
					priorities.get(
						`objectRelationship#${objectRelationship.externalReferenceCode}`
					) ?? objectRelationship.priority,
			})
		),
	};
}
