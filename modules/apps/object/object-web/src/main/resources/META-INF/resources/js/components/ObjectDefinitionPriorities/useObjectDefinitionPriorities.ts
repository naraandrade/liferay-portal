/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {API, stringUtils} from '@liferay/object-js-components-web';
import {useEffect, useMemo, useState} from 'react';

import {getObjectDefinitionPriorityRows} from './objectDefinitionPrioritiesUtil';

export function useObjectDefinitionPriorities({
	metadataObjectFieldNames,
	objectDefinitionExternalReferenceCode,
}: {
	metadataObjectFieldNames: string[];
	objectDefinitionExternalReferenceCode: string;
}) {
	const [objectDefinition, setObjectDefinition] =
		useState<ObjectDefinition | null>(null);
	const [showMetadataRows, setShowMetadataRows] = useState(false);

	useEffect(() => {
		API.getObjectDefinitionByExternalReferenceCode(
			objectDefinitionExternalReferenceCode
		).then(setObjectDefinition);
	}, [objectDefinitionExternalReferenceCode]);

	const rows = useMemo(
		() =>
			objectDefinition
				? getObjectDefinitionPriorityRows(
						metadataObjectFieldNames,
						objectDefinition
					)
				: [],
		[metadataObjectFieldNames, objectDefinition]
	);

	const visibleRows = useMemo(
		() =>
			showMetadataRows ? rows : rows.filter(({metadata}) => !metadata),
		[rows, showMetadataRows]
	);

	return {
		loading: !objectDefinition,
		metadataRowsCount: rows.filter(({metadata}) => metadata).length,
		objectDefinitionLabel: objectDefinition
			? stringUtils.getLocalizableLabel({
					fallbackLabel: objectDefinition.name,
					fallbackLanguageId: objectDefinition.defaultLanguageId,
					labels: objectDefinition.label,
				})
			: '',
		setShowMetadataRows,
		showMetadataRows,
		visibleRows,
	};
}
