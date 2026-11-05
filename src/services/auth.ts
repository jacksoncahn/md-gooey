import { createAuthClient } from '@neon/neon-js/auth';
import {create} from 'zustand'

export const authClient = createAuthClient(import.meta.env.VITE_NEON_AUTH_URL);

type SessionData = NonNullable<
  Awaited<ReturnType<typeof authClient.getSession>>["data"]
>;

export type Session = SessionData["session"];
export type User = SessionData["user"];

type AuthStore = {
  user: User | null;
  session: Session | null;

  setUser: (user: User | null) => void;
  setSession: (session: Session | null) => void;
};

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  session: null,

  setUser: (user) => set({ user }),
  setSession: (session) => set({ session }),
}));

export async function signUp(email: string, password: string) {
    try {
        await authClient.signUp.email({ name: email.split('@')[0] || 'User', email, password })
    } catch (e) {
        alert(e)
    }
}

export async function signIn(email: string, password: string) {
    try {
        await authClient.signIn.email({ email, password })
    } catch (e) {
        alert(e)
    }
}