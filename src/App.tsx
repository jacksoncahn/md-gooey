import './App.css'
import { Outlet } from 'react-router'
// import { authClient } from "./services/authService.js"
import { useState } from 'react'
import { AuthContext } from '@/services/auth';
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useNavigate } from 'react-router'


export default function App() {
  // const [session, setSession] = useState(null);
  // const [user, setUser] = useState(null);
  const [session, setSession] = useState('');
  const [user, setUser] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(true);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate()

  // useEffect(() => {
  //   authClient.getSession().then((result) => {
  //     if (result.data?.session && result.data?.user) {
  //       setSession(result.data.session);
  //       setUser(result.data.user);
  //     }
  //     setLoading(false);
  //   });
  // }, []);

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    // const result = isSignUp
    //   ? await authClient.signUp.email({ name: email.split('@')[0] || 'User', email, password })
    //   : await authClient.signIn.email({ email, password });

    // if (result.error) {
    //   alert(result.error.message);
    //   return;
    // }

    // const sessionResult = await authClient.getSession();
    // if (sessionResult.data?.session && sessionResult.data?.user) {
    //   setSession(sessionResult.data.session);
    //   setUser(sessionResult.data.user);
    // }
    setUser(email);
    setSession(String(Date.now()))
    setEmail('');
    setPassword('');
    navigate('/')
  };

  const handleSignOut = async () => {
    console.log("handleSignOut")
    // await authClient.signOut();
    setSession('');
    setUser('');
    navigate('/')
  };


  // if (loading) return <div>Loading...</div>;

  if (session && user) {
    return (
      <AuthContext value={{userName: user, signOut: handleSignOut}}>
                  <Outlet/>
      </AuthContext>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 min-h-screen items-center justify-center">
      <h1 className="font-sans text-4xl">{isSignUp ? 'Sign Up' : 'Sign In'}</h1>
      <div className="max-w-1/3 flex gap-4">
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
      </div>
      <Button type="submit">{isSignUp ? 'Sign Up' : 'Sign In'}</Button>
      <p>
        {isSignUp ? (
          <>
            Already have an account?{' '}
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                setIsSignUp(false);
              }}
             className="text-blue-600 underline hover:text-blue-800 cursor-pointer"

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
                e.preventDefault();
                setIsSignUp(true);
              }}
                className="text-blue-600 underline hover:text-blue-800 cursor-pointer"
            >
              Sign up
            </a>
          </>
        )}
      </p>
    </form>
  );
}