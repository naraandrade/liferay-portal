/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {ClayCheckbox} from '@clayui/form';
import {SidePanelContent} from '@liferay/object-js-components-web';
import {OrderableTable} from 'frontend-js-components-web';
import {sub} from 'frontend-js-web';
import React from 'react';

import FDSSourceDataRenderer from '../FDSPropsTransformer/FDSSourceDataRenderer';
import {
	ObjectDefinitionPriorityRow,
	getObjectDefinitionPriorityRowId,
} from './objectDefinitionPrioritiesUtil';
import {useObjectDefinitionPriorities} from './useObjectDefinitionPriorities';

import './EditObjectDefinitionPriorities.scss';

function SourceCell({item}: {item: ObjectDefinitionPriorityRow}) {
	return <FDSSourceDataRenderer itemData={item} />;
}

export default function EditObjectDefinitionPriorities({
	metadataObjectFieldNames,
	objectDefinitionExternalReferenceCode,
}: {
	metadataObjectFieldNames: string[];
	objectDefinitionExternalReferenceCode: string;
}) {
	const {
		loading,
		metadataRowsCount,
		moveRows,
		moved,
		objectDefinitionLabel,
		save,
		setShowMetadataRows,
		showMetadataRows,
		visibleRows,
	} = useObjectDefinitionPriorities({
		metadataObjectFieldNames,
		objectDefinitionExternalReferenceCode,
	});

	if (loading) {
		return null;
	}

	return (
		<SidePanelContent
			onSave={save}
			readOnly={!moved}
			title={Liferay.Language.get('arrange-fields-and-relationships')}
		>
			<div className="lfr-object__edit-object-definition-priorities">
				<h4 className="sheet-subtitle">
					{Liferay.Language.get('order')}
				</h4>

				<p className="lfr-object__edit-object-definition-priorities-description">
					{sub(
						Liferay.Language.get(
							'drag-items-or-use-the-actions-menu-to-set-the-order-of-fields-and-relationships-for-x'
						),
						objectDefinitionLabel
					)}
				</p>

				<ClayCheckbox
					checked={showMetadataRows}
					label={sub(
						Liferay.Language.get('show-default-system-fields-x'),
						metadataRowsCount
					)}
					onChange={() => setShowMetadataRows(!showMetadataRows)}
				/>

				<OrderableTable<ObjectDefinitionPriorityRow>
					fields={[
						{
							headingTitle: true,
							label: Liferay.Language.get('name'),
							name: 'label',
						},
						{
							label: Liferay.Language.get('type'),
							name: 'type',
						},
						{
							contentRenderer: {component: SourceCell},
							label: Liferay.Language.get('source'),
							name: 'source',
						},
					]}
					getItemId={getObjectDefinitionPriorityRowId}
					isItemMovable={({metadata}) => !metadata}
					items={visibleRows}
					lockedItemTitle={Liferay.Language.get(
						'liferay-sets-the-order-of-the-default-system-fields'
					)}
					movableWhileSearching={false}
					noItemsDescription={Liferay.Language.get(
						'sorry,-no-results-were-found'
					)}
					noItemsTitle={Liferay.Language.get('no-results-found')}
					onOrderChange={({items}) => moveRows(items)}
				/>
			</div>
		</SidePanelContent>
	);
}
