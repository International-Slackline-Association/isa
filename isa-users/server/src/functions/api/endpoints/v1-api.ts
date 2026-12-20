import * as db from '../../../core/db';
import type { DDBUserDetailItem } from '../../../core/db/user/details/types';
import { isLanguageTag } from '../../../core/i18n';
import { logger } from '../../../core/logger';
import type { Request } from '../../http';
import { jsonRoute } from '../utils';

// DynamoDB's BatchGetItem limit.
const maxIds = 100;

// API Gateway checks the scope on the /v1 resources, but routes match case-insensitively: /V1/users
// reaches this Lambda through /{proxy+}, whose authorizer takes any user's token.
const requireScope = (request: Request, scope: string) => {
  if (!request.app?.scopes.includes(`isa-users/${scope}`)) {
    throw new Error(`Forbidden: the isa-users/${scope} scope is required`);
  }
};

const toAppUser = (user: DDBUserDetailItem) => ({
  isaId: user.userId,
  email: user.email,
  name: user.name,
  surname: user.surname,
  gender: user.gender,
  birthDate: user.birthDate,
  phoneNumber: user.phoneNumber,
  city: user.city,
  country: user.country,
  language: user.language,
  profilePictureUrl: user.profilePictureS3Key
    ? `https://images.slacklineinternational.org/${user.profilePictureS3Key}`
    : undefined,
  createdDateTime: user.createdDateTime,
});

// For other apps' servers; which app may call it is declared in infra config.
export const getUsers = async (request: Request) => {
  requireScope(request, 'users.get');
  const ids = [...new Set((request.query.ids ?? '').split(',').filter(Boolean))];
  if (ids.length === 0 || ids.length > maxIds) {
    throw new Error(`ids must list 1 to ${maxIds} ISA ids, comma-separated`);
  }
  const users = await db.getUsers(ids);
  logger.info('Users read by app', { app: request.app?.clientId, requested: ids.length, found: users.length });

  return { users: users.map(toAppUser) };
};

// The account web app's own checks.
const phoneRegExp = /^(\+\d{1,2}\s?)?1?-?\.?\s?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/;
const isDate = (v: string) => {
  const date = new Date(`${v}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(date.getTime()) && date.toISOString().startsWith(v);
};

const maxLength = 200;
const required = (v: string) => v !== '';
const fieldRules = {
  name: required,
  surname: required,
  gender: (v: string) => ['m', 'f', 'o'].includes(v),
  birthDate: isDate,
  phoneNumber: (v: string) => phoneRegExp.test(v),
  city: required,
  country: (v: string) => /^[A-Z]{2}$/.test(v),
  language: isLanguageTag,
} as const;
const clearable = new Set(['birthDate', 'phoneNumber', 'city', 'country', 'language']);

type Field = keyof typeof fieldRules;

const parseUserChanges = (body: unknown) => {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new Error('The body must be a JSON object of the fields to change');
  }
  const set: Partial<Record<Field, string>> = {};
  const remove: Field[] = [];
  for (const [field, raw] of Object.entries(body)) {
    if (!Object.hasOwn(fieldRules, field)) {
      throw new Error(`${field} cannot be changed; allowed: ${Object.keys(fieldRules).join(', ')}`);
    }
    if (typeof raw !== 'string') throw new Error(`${field} must be a string`);
    const value = raw.trim();
    if (value === '' && clearable.has(field)) {
      remove.push(field as Field);
    } else if (value.length > maxLength || !fieldRules[field as Field](value)) {
      throw new Error(`${field} is not valid`);
    } else {
      set[field as Field] = value;
    }
  }
  if (Object.keys(set).length + remove.length === 0) throw new Error('No field to change');
  return { set, remove };
};

export const updateUser = async (request: Request) => {
  requireScope(request, 'users.update');
  const isaId = request.query.id;
  if (!isaId) throw new Error('id must name one ISA id');
  const { set, remove } = parseUserChanges(request.body);
  const user = await db.updateUserFields(isaId, set as Partial<DDBUserDetailItem>, remove);
  if (!user) throw new Error(`User ${isaId} does not exist`);
  logger.info('User updated by app', {
    app: request.app?.clientId,
    isaId,
    set: Object.keys(set),
    removed: remove,
  });

  return { user: toAppUser(user) };
};

export const v1Routes = {
  'GET /v1/users': jsonRoute(getUsers),
  'PATCH /v1/users': jsonRoute(updateUser),
};
