import { cache } from 'react';
import { getServerSession } from 'next-auth';
import { authConfig } from '@/authConfig';

/**
 * Cached session getter using React.cache() for per-request deduplication.
 * Multiple calls to getSession() within the same request will only execute once.
 * 
 * @see https://react.dev/reference/react/cache
 * @see Vercel Best Practice: server-cache-react
 */
export const getSession = cache(async () => {
    return await getServerSession(authConfig);
});
