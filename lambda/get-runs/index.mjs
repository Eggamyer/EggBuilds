// Read-only API for the dashboard: returns recent Playwright runs.
//
//   GET <function-url>/?type=nightly&limit=30
//     type   nightly | push   (default: nightly)
//     limit  1-100            (default: 30)
//
// Response: { "type": "nightly", "runs": [ ...newest first ] }
// CORS headers are added by the function URL config (terraform/lambda.tf),
// so they are not set here.

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';

const client = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE_NAME = process.env.TABLE_NAME;

const RUN_TYPES = ['nightly', 'push'];
const DEFAULT_LIMIT = 30;
const MAX_LIMIT = 100;

const json = (statusCode, body) => ({
  statusCode,
  headers: {
    'Content-Type': 'application/json',
    // Results change at most a few times a day; let browsers cache briefly
    'Cache-Control': 'public, max-age=300',
  },
  body: JSON.stringify(body),
});

export const handler = async (event) => {
  if (event.requestContext?.http?.method !== 'GET') {
    return json(405, { error: 'Method not allowed' });
  }

  const params = event.queryStringParameters ?? {};

  const type = params.type ?? 'nightly';
  if (!RUN_TYPES.includes(type)) {
    return json(400, { error: `type must be one of: ${RUN_TYPES.join(', ')}` });
  }

  const requested = Number.parseInt(params.limit ?? `${DEFAULT_LIMIT}`, 10);
  const limit = Number.isNaN(requested)
    ? DEFAULT_LIMIT
    : Math.min(Math.max(requested, 1), MAX_LIMIT);

  const { Items = [] } = await client.send(new QueryCommand({
    TableName: TABLE_NAME,
    KeyConditionExpression: 'pk = :pk',
    ExpressionAttributeValues: { ':pk': `RUN#${type}` },
    ScanIndexForward: false, // newest first (sk is the start time)
    Limit: limit,
  }));

  // pk/sk are storage details; send sk as startTime instead
  const runs = Items.map(({ pk, sk, ...run }) => ({ startTime: sk, ...run }));

  return json(200, { type, runs });
};
