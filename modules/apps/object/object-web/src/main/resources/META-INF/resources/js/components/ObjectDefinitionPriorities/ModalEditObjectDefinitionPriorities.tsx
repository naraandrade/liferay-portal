/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayButton from '@clayui/button';
import {ClayCheckbox} from '@clayui/form';
import ClayLoadingIndicator from '@clayui/loading-indicator';
import ClayModal, {useModal} from '@clayui/modal';
import {API, stringUtils} from '@liferay/object-js-components-web';
import {OrderableTable, openToast} from 'frontend-js-components-web';
import {sub} from 'frontend-js-web';
import React, {useEffect, useMemo, useState} from 'react';

import FDSSourceDataRenderer from '../FDSPropsTransformer/FDSSourceDataRenderer';
import {
	ObjectDefinitionPriorityRow,
	assignObjectDefinitionPriorities,
	getObjectDefinitionPriorityRowId,
	getObjectDefinitionPriorityRows,
	moveObjectDefinitionPriorityRows,
} from './objectDefinitionPrioritiesUtil';

function SourceCell({item}: {item: ObjectDefinitionPriorityRow}) {
	return <FDSSourceDataRenderer itemData={item} />;
}

const FIELDS = [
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
];

export function ModalEditObjectDefinitionPriorities({
	metadataObjectFieldNames,
	objectDefinitionId,
	onClose: onCloseModal,
}: {
	metadataObjectFieldNames?: string[];
	objectDefinitionId: number;
	onClose: () => void;
}) {
	const [moved, setMoved] = useState(false);
	const [objectDefinition, setObjectDefinition] =
		useState<ObjectDefinition | null>(null);
	const [rows, setRows] = useState<ObjectDefinitionPriorityRow[]>([]);
	const [showMetadataRows, setShowMetadataRows] = useState(false);
	const {observer, onClose} = useModal({onClose: onCloseModal});

	useEffect(() => {
		let cancelled = false;

		API.getObjectDefinitionById(objectDefinitionId)
			.then((objectDefinition) => {
				if (cancelled) {
					return;
				}

				if (
					!objectDefinition.objectFields ||
					!objectDefinition.objectRelationships
				) {
					throw new Error();
				}

				setObjectDefinition(objectDefinition);
				setRows(
					getObjectDefinitionPriorityRows(
						metadataObjectFieldNames ?? [],
						objectDefinition
					)
				);
			})
			.catch(() => {
				if (cancelled) {
					return;
				}

				openToast({
					message: Liferay.Language.get(
						'an-unexpected-error-occurred'
					),
					type: 'danger',
				});

				onCloseModal();
			});

		return () => {
			cancelled = true;
		};
	}, [metadataObjectFieldNames, objectDefinitionId, onCloseModal]);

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

	const save = async () => {
		if (!objectDefinition) {
			return;
		}

		try {
			await API.save({
				item: assignObjectDefinitionPriorities(objectDefinition, rows),
				url: `/o/object-admin/v1.0/object-definitions/${objectDefinitionId}`,
			});

			openToast({
				message: sub(
					Liferay.Language.get(
						'the-order-of-x-fields-and-relationships-was-saved'
					),
					objectDefinitionLabel
				),
			});

			onClose();

			setTimeout(() => window.location.reload(), 1500);
		}
		catch (error) {
			openToast({message: (error as Error).message, type: 'danger'});
		}
	};

	return (
		<ClayModal center observer={observer} size="lg">
			<ClayModal.Header
				closeButtonAriaLabel={Liferay.Language.get('close')}
			>
				{Liferay.Language.get('arrange-fields-and-relationships')}
			</ClayModal.Header>

			<ClayModal.Body>
				{objectDefinition ? (
					<>
						<h4 className="sheet-subtitle">
							{Liferay.Language.get('order')}
						</h4>

						<p className="text-secondary">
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
								Liferay.Language.get(
									'show-default-system-fields-x'
								),
								rows.filter(({metadata}) => metadata).length
							)}
							onChange={() =>
								setShowMetadataRows(!showMetadataRows)
							}
						/>

						<OrderableTable<ObjectDefinitionPriorityRow>
							className="border-0 m-0 p-0"
							fields={FIELDS}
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
							noItemsTitle={Liferay.Language.get(
								'no-results-found'
							)}
							onOrderChange={({items}) => {
								setMoved(true);
								setRows((rows) =>
									moveObjectDefinitionPriorityRows(
										items,
										rows
									)
								);
							}}
						/>
					</>
				) : (
					<ClayLoadingIndicator />
				)}
			</ClayModal.Body>

			<ClayModal.Footer
				last={
					<ClayButton.Group spaced>
						<ClayButton
							displayType="secondary"
							onClick={() => onClose()}
						>
							{Liferay.Language.get('cancel')}
						</ClayButton>

						<ClayButton disabled={!moved} onClick={save}>
							{Liferay.Language.get('save')}
						</ClayButton>
					</ClayButton.Group>
				}
			/>
		</ClayModal>
	);
}
