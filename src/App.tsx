import './App.css'
import { Outlet, useMatches } from 'react-router'
import { client} from "@/services/auth"
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
// import { useNavigate } from 'react-router'
import { useAuthStore, signUp, signIn } from '@/services/auth'

export default function App() {
  const { user, session, setUser, setSession } = useAuthStore()
  const isNotFound = useMatches().some(match => match.params['*'] !== undefined)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    client.auth.getSession().then((result) => {
      if (result.data?.session && result.data?.user) {
        setSession(result.data.session);
        setUser(result.data.user);
      }
      setLoading(false);
    });
  }, []);

  const handleSubmit = async (e: React.SubmitEvent) => {
    e.preventDefault();
    // const result = isSignUp
    //   ? await client.signUp.email({ name: email.split('@')[0] || 'User', email, password })
    //   : await client.signIn.email({ email, password });

    // if (result.error) {
    //   alert(result.error.message);
    //   return;
    // }

    if (isSignUp) {
      await signUp(email, password)
    } else {
      await signIn(email, password)
    }

    const sessionResult = await client.auth.getSession();
    if (sessionResult.data?.session && sessionResult.data?.user) {
        setSession(sessionResult.data.session);
        setUser(sessionResult.data.user);
    }
  };

  if (isNotFound) return <Outlet />

  if (loading) return <div>Loading…</div>;

  if (session && user) {
    return (
      <Outlet />
    );
  }

 return (
    <div className="flex min-h-screen items-center justify-center">
      <form onSubmit={handleSubmit} className="flex w-80 flex-col gap-3">
        <h1 className="text-xl font-semibold">
          {isSignUp ? 'Sign Up' : 'Sign In'}
        </h1>

        <Input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <Button type="submit">{isSignUp ? 'Sign Up' : 'Sign In'}</Button>

        <p className="text-sm">
          {isSignUp ? (
            <>
              Already have an account?{' '}
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault()
                  setIsSignUp(false)
                }}
                className="cursor-pointer text-blue-600 underline hover:text-blue-800"
              >
                Sign in
              </a>
            </>
          ) : (
            <>
              Don't have an account?{' '}
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault()
                  setIsSignUp(true)
                }}
                className="cursor-pointer text-blue-600 underline hover:text-blue-800"
              >
                Sign up
              </a>
            </>
          )}
        </p>
      </form>
    </div>
 )
}