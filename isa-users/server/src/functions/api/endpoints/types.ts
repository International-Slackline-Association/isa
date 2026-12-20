export interface UpdateOrganizationPostBody {
  name: string;
  city?: string;
  country?: string;
  contactPhone?: string;
}

export interface UpdateUserPostBody {
  name?: string;
  surname?: string;
  gender?: 'm' | 'f';
  birthDate?: string;
  phoneNumber?: string;
  city?: string;
  country?: string;
  language?: string;
}

export interface UpdateProfilePicturePostBody {
  processingBucketKey: string | null;
}
