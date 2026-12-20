// pnpm run script backfillLanguages export <file>            users without a language: ISA id, country, city; a file outside the repo
// pnpm run script backfillLanguages apply <file> [--write]   guesses [{ isaId, language, confidence }]; dry run without --write
// One-time: existing users had no language field.
import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { ddb } from '../core/aws/clients';
import * as db from '../core/db';
import { TABLE_NAME, composeKey } from '../core/db/utils';
import { logger } from '../core/logger';

const minConfidence = 0.8;
const backfilled = ['pt'];

type Guess = { isaId: string; language: string; confidence: number };

export default async (args: string[]) => {
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: { write: { type: 'boolean', default: false } },
  });
  const [mode, file] = positionals;
  if (!file || (mode !== 'export' && mode !== 'apply')) {
    throw new Error('usage: backfillLanguages export|apply <file> [--write]');
  }

  const users = await db.getAllUsers();
  const withoutLanguage = users.filter((user) => !user.language);

  if (mode === 'export') {
    const rows = withoutLanguage
      .filter((user) => user.country || user.city)
      .map((user) => ({ isaId: user.userId, country: user.country, city: user.city }));
    writeFileSync(file, JSON.stringify(rows, null, 2));
    console.log(`${users.length} users, ${withoutLanguage.length} without a language, ${rows.length} exported`);
    return;
  }

  const open = new Set(withoutLanguage.map((user) => user.userId));
  const guesses = (JSON.parse(readFileSync(file, 'utf8')) as Guess[]).filter(
    (guess) => guess.confidence >= minConfidence && backfilled.includes(guess.language) && open.has(guess.isaId),
  );
  const counts: Record<string, number> = {};
  for (const guess of guesses) counts[guess.language] = (counts[guess.language] ?? 0) + 1;
  console.log(`${guesses.length} users to set`, counts);
  if (!values.write) {
    console.log('Dry run: nothing written. Add --write to set them.');
    return;
  }

  let written = 0;
  let skipped = 0;
  for (const guess of guesses) {
    // A language the user set since the export is theirs: never overwritten.
    const done = await ddb
      .send(
        new UpdateCommand({
          TableName: TABLE_NAME,
          Key: { PK: composeKey('user', guess.isaId), SK_GSI: 'userDetails' },
          UpdateExpression: 'SET #language = :language',
          ConditionExpression: 'attribute_exists(PK) AND attribute_not_exists(#language)',
          ExpressionAttributeNames: { '#language': 'language' },
          ExpressionAttributeValues: { ':language': guess.language },
        }),
      )
      .then(() => true)
      .catch((error: Error) => {
        if (error.name === 'ConditionalCheckFailedException') {
          logger.info('Language not set: set meanwhile or user gone', { isaId: guess.isaId });
          return false;
        }
        logger.error('Language not set', { isaId: guess.isaId, error: error.message });
        throw error;
      });
    if (done) {
      written++;
      logger.info('Language set from guess', { isaId: guess.isaId, language: guess.language });
    } else {
      skipped++;
    }
  }
  console.log(`Written: ${written}. Skipped, set meanwhile or gone: ${skipped}.`);
};
