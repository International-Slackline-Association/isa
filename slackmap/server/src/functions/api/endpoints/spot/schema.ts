import { s3ImageUploadZodSchema } from '../../utils';
import { z } from 'zod';

const spotTypes = ['highline', 'waterline', 'park', 'indoor'] as const;
const spotTypesSchema = z
  .array(z.enum(spotTypes))
  .max(spotTypes.length)
  .transform((types) => spotTypes.filter((t) => types.includes(t)))
  .optional();

export const createSpotSchema = z.object({
  geoJson: z.object({
    type: z.literal('FeatureCollection'),
    features: z.array(z.any()),
  }),
  name: z.string().max(128).optional(),
  description: z.string().max(1024).optional(),
  types: spotTypesSchema,
  accessInfo: z.string().max(1024).optional(),
  contactInfo: z.string().max(1024).optional(),
  restrictionLevel: z.enum(['partial', 'full', 'none']).optional(),
  extraInfo: z.string().max(1024).optional(),
  restrictionInfo: z.string().max(1024).optional(),
  images: s3ImageUploadZodSchema,
});
export type CreateSpotPostBody = z.infer<typeof createSpotSchema>;

export const updateSpotSchema = z
  .object({
    geoJson: z.object({
      type: z.literal('FeatureCollection'),
      features: z.array(z.any()),
    }),
    name: z.string().max(128).optional(),
    description: z.string().max(1024).optional(),
    types: spotTypesSchema,
    accessInfo: z.string().max(1024).optional(),
    contactInfo: z.string().max(1024).optional(),
    restrictionLevel: z.enum(['partial', 'full', 'none']).optional(),
    extraInfo: z.string().max(1024).optional(),
    restrictionInfo: z.string().max(1024).optional(),
    images: s3ImageUploadZodSchema,
  })
  .strict();

export type UpdateSpotPostBody = z.infer<typeof updateSpotSchema>;
