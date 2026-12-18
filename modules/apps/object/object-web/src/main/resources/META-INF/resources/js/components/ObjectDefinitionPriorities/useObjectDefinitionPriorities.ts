/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {
	API,
	openToast,
	saveAndReload,
	stringUtils,
} from '@liferay/object-js-components-web';
import {sub} from 'frontend-js-web';
import {useEffect, useMemo, useState} from 'react';

import {
	ObjectDefinitionPriorityRow,
	getObjectDefinitionPriorityRows,
	moveObjectDefinitionPriorityRows,
	setObjectDefinitionPriorities,
} from './objectDefinitionPrioritiesUtil';

export function useObjectDefinitionPriorities({
	metadataObjectFieldNames,
	objectDefinitionExternalReferenceCode,
}: {
	metadataObjectFieldNames: string[];
	objectDefinitionExternalReferenceCode: string;
}) {
	const [moved, setMoved] = useState(false);
	const [objectDefinition, setObjectDefinition] =
		useState<ObjectDefinition | null>(null);
	const [rows, setRows] = useState<ObjectDefinitionPriorityRow[]>([]);
	const [showMetadataRows, setShowMetadataRows] = useState(false);

	useEffect(() => {
		API.getObjectDefinitionByExternalReferenceCode(
			objectDefinitionExternalReferenceCode
		).then((objectDefinition) => {
			setObjectDefinition(objectDefinition);
			setRows(
				getObjectDefinitionPriorityRows(
					metadataObjectFieldNames,
					objectDefinition
				)
			);
		});
	}, [metadataObjectFieldNames, objectDefinitionExternalReferenceCode]);

	const objectDefinitionLabel = objectDefinition
		? stringUtils.getLocalizableLabel({
				fallbackLabel: objectDefinition.name,
				fallbackLanguageId: objectDefinition.defaultLanguageId,
				labels: objectDefinition.label,
			})
		: '';

	const visibleRows = useMemo(
		() =>
			showMetadataRows ? rows : rows.filter(({metadata}) => !metadata),
		[rows, showMetadataRows]
	);

	const moveRows = (movedRows: ObjectDefinitionPriorityRow[]) => {
		setMoved(true);
		setRows((rows) => moveObjectDefinitionPriorityRows(movedRows, rows));
	};

	const save = async () => {
		if (!objectDefinition) {
			return;
		}

		try {
			await API.save({
				item: setObjectDefinitionPriorities(objectDefinition, rows),
				url: `/o/object-admin/v1.0/object-definitions/by-external-reference-code/${objectDefinitionExternalReferenceCode}`,
			});

			saveAndReload();
			openToast({
				message: sub(
					Liferay.Language.get(
						'the-order-of-x-fields-and-relationships-was-saved'
					),
					objectDefinitionLabel
				),
			});
		}
		catch (error) {
			openToast({message: (error as Error).message, type: 'danger'});
		}
	};

	return {
		loading: !objectDefinition,
		metadataRowsCount: rows.filter(({metadata}) => metadata).length,
		moveRows,
		moved,
		objectDefinitionLabel,
		save,
		setShowMetadataRows,
		showMetadataRows,
		visibleRows,
	};
}
