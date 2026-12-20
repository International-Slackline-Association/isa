import { DeleteCommand, GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { ddb } from '../../../../aws/clients';
import { INDEX_NAMES, KEY_FIELDS, TABLE_NAME, recursiveQuery } from '../../../utils';

// Measured from terrain data, never entered by a person: kept apart from the line's own fields, so a
// person's length and height are never overwritten and writing it never triggers the line's stream handling.
export type LineTerrainEstimate = {
  lineId: string;
  // The anchors as measured; the estimate is stale once the line's anchors differ.
  anchors: number[][];
  length: number;
  length3d: number;
  anchorHeights: number[];
  heightDiff: number;
  maxHeight: number;
  sag: number;
  // Ground metres per pixel of the terrain tiles used.
  resolution: number;
  // Ground heights at equal steps from the first anchor to the second.
  profile: number[];
  measuredAt: string;
};

const SK = 'lineTerrainEstimate';
const key = (lineId: string) => ({ [KEY_FIELDS.PK]: `line:${lineId}`, [KEY_FIELDS.SK_GSI]: SK });

const fromItem = (item: Record<string, any>): LineTerrainEstimate => ({
  lineId: (item[KEY_FIELDS.PK] as string).slice('line:'.length),
  anchors: item.anchors,
  length: item.length,
  length3d: item.length3d,
  anchorHeights: item.anchorHeights,
  heightDiff: item.heightDiff,
  maxHeight: item.maxHeight,
  sag: item.sag,
  resolution: item.resolution,
  profile: item.profile,
  measuredAt: item.measuredAt,
});

const getLineTerrainEstimate = async (lineId: string) => {
  const { Item } = await ddb.send(new GetCommand({ TableName: TABLE_NAME, Key: key(lineId) }));
  return Item ? fromItem(Item) : null;
};

const getAllLineTerrainEstimates = async () => {
  const { items } = await recursiveQuery((lastEvaluatedKey) =>
    ddb.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: INDEX_NAMES.GSI,
        ExclusiveStartKey: lastEvaluatedKey,
        KeyConditionExpression: '#SK_GSI = :SK_GSI',
        ExpressionAttributeNames: { '#SK_GSI': KEY_FIELDS.SK_GSI },
        ExpressionAttributeValues: { ':SK_GSI': SK },
      }),
    ),
  );
  return items.map(fromItem);
};

const putLineTerrainEstimate = async (estimate: LineTerrainEstimate) => {
  const { lineId, ...rest } = estimate;
  await ddb.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: { ...key(lineId), [KEY_FIELDS.GSI_SK]: `line:${lineId}`, ...rest },
    }),
  );
};

const deleteLineTerrainEstimate = async (lineId: string) => {
  await ddb.send(new DeleteCommand({ TableName: TABLE_NAME, Key: key(lineId) }));
};

export const isEstimateOfAnchors = (estimate: Pick<LineTerrainEstimate, 'anchors'>, anchors: number[][]) =>
  estimate.anchors.length === anchors.length &&
  estimate.anchors.every((p, i) => p[0] === anchors[i][0] && p[1] === anchors[i][1]);

export const lineTerrainEstimateDB = {
  getLineTerrainEstimate,
  getAllLineTerrainEstimates,
  putLineTerrainEstimate,
  deleteLineTerrainEstimate,
};
