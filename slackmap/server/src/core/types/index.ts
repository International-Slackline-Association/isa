// Commonly used types

export type SlacklineType =
  | 'highline'
  | 'waterline'
  | 'midline'
  | 'longline'
  | 'trickline'
  | 'rodeoline'
  | 'parkline'
  | 'indoor'
  | 'other';
export type SpotType = 'highline' | 'waterline' | 'park' | 'indoor';
export type SlacklineRestrictionLevel = 'partial' | 'full' | 'none';
export type GuideType =
  | 'parkingLot'
  | 'campingSpot'
  | 'accessPath'
  | 'riggingPath'
  | 'information'
  | 'other';
export type MapFeatureType = 'line' | 'spot' | 'guide' | 'group';
export type IsaMemberType = 'active' | 'observer' | 'partner' | 'associate';

export type MapFeatureChangelogAction =
  | 'created'
  | 'updatedDetails'
  | 'updatedOwners'
  | 'grantedTemporaryEditor'
  | 'activated';
