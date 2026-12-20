import { domain } from 'app/api/constants';

// Read once at load: navigating inside the app drops the hash.
export const isEmbed = window.location.hash === '#embed';

export const openOnSlackMap = (path: string) => window.open(`https://${domain}${path}`, '_blank', 'noopener');
