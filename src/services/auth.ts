import { createAuthClient } from '@neon/neon-js/auth';
import { createContext } from 'react';
// import {AuthClient, BetterAuthClientOptions} from '@neon/auth';

// export const authClient = createAuthClient(import.meta.env.VITE_NEON_AUTH_URL);

type AuthContextType = {
    userName: string,
    signOut: () => Promise<void>
}

export const AuthContext = createContext<(AuthContextType) | null>(null);
