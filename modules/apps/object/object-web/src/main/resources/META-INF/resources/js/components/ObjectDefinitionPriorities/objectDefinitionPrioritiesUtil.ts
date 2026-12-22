/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {stringUtils} from '@liferay/object-js-components-web';

import {getObjectFieldBusinessTypeLabel} from '../../utils/getObjectFieldBusinessTypeLabel';

export interface ObjectDefinitionPriorityRow {
	id: string;
	label: string;
	metadata: boolean;
	system: boolean;
	type: string;
}

/**
 * Returns the object definition's fields followed by its relationships as
 * the rows of the Arrange Order modal. The metadata fields are flagged
 * because they cannot be moved.
 *
 * @example
 * getObjectDefinitionPriorityRows(['createDate'], objectDefinition);
 *
 * // [
 * // 	{id: 'objectField#1', label: 'Title', metadata: false, system: false, type: 'Text'},
 * // 	{id: 'objectField#2', label: 'Create Date', metadata: true, system: true, type: 'Date and Time'},
 * // 	{id: 'objectRelationship#3', label: 'Messages', metadata: false, system: false, type: 'Relationship'},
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

	return [
		...objectDefinition.objectFields.map((objectField) => ({
			id: `objectField#${objectField.id}`,
			label: getLabel(objectField),
			metadata: metadataObjectFieldNames.includes(objectField.name),
			system: objectField.system ?? false,
			type: getObjectFieldBusinessTypeLabel(objectField.businessType),
		})),
		...objectDefinition.objectRelationships.map((objectRelationship) => ({
			id: `objectRelationship#${objectRelationship.id}`,
			label: getLabel(objectRelationship),
			metadata: false,
			system: objectRelationship.system ?? false,
			type: Liferay.Language.get('relationship'),
		})),
	];
}
