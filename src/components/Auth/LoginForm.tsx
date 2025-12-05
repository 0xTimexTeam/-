'use client'

import { useState } from 'react'
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from 'firebase/auth'
import { auth, db } from '@/lib/firebase'
import { doc, setDoc, getDoc } from 'firebase/firestore'
import { useAuth } from '@/contexts/AuthContext'
import { User } from '@/types'

export default function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [guestName, setGuestName] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [isGuest, setIsGuest] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { setAppUser } = useAuth()

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!auth || !db) {
      setError('Firebase not configured')
      return
    }
    setLoading(true)
    setError('')

    try {
      let userCredential
      if (isLogin) {
        userCredential = await signInWithEmailAndPassword(auth!, email, password)
      } else {
        userCredential = await createUserWithEmailAndPassword(auth!, email, password)
      }

      // Check if user document exists, if not create it
      const userDoc = await getDoc(doc(db!, 'users', userCredential.user.uid))
      if (!userDoc.exists()) {
        const userData: User = {
          id: userCredential.user.uid,
          email: userCredential.user.email || '',
          displayName: userCredential.user.displayName || email.split('@')[0],
          isGuest: false,
          createdAt: new Date(),
        }
        await setDoc(doc(db!, 'users', userCredential.user.uid), userData)
        setAppUser(userData)
      } else {
        setAppUser(userDoc.data() as User)
      }
    } catch (error: any) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleAuth = async () => {
    if (!auth || !db) {
      setError('Firebase not configured')
      return
    }
    setLoading(true)
    setError('')

    try {
      const provider = new GoogleAuthProvider()
      const result = await signInWithPopup(auth!, provider)

      // Check if user document exists
      const userDoc = await getDoc(doc(db!, 'users', result.user.uid))
      if (!userDoc.exists()) {
        const userData: User = {
          id: result.user.uid,
          email: result.user.email || '',
          displayName: result.user.displayName || 'User',
          isGuest: false,
          avatar: result.user.photoURL || undefined,
          createdAt: new Date(),
        }
        await setDoc(doc(db!, 'users', result.user.uid), userData)
        setAppUser(userData)
      } else {
        setAppUser(userDoc.data() as User)
      }
    } catch (error: any) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleGuestLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!guestName.trim()) {
      setError('Please enter a guest name')
      return
    }
    if (!db) {
      setError('Firebase not configured')
      return
    }

    setLoading(true)
    setError('')

    try {
      // For guest, we'll create a temporary user in Firestore without Firebase Auth
      const guestId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      const userData: User = {
        id: guestId,
        displayName: guestName.trim(),
        isGuest: true,
        createdAt: new Date(),
      }
      await setDoc(doc(db!, 'users', guestId), userData)
      setAppUser(userData)
    } catch (error: any) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  if (isGuest) {
    return (
      <div className="max-w-md mx-auto bg-card p-6 rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold mb-4 text-center">Guest Login</h2>
        <form onSubmit={handleGuestLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Guest Name</label>
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className="w-full px-3 py-2 border border-input rounded-md bg-background"
              placeholder="Enter your guest name"
              required
            />
          </div>
          {error && <p className="text-destructive text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-primary-foreground py-2 rounded-md hover:bg-primary/90 disabled:opacity-50"
          >
            {loading ? 'Logging in...' : 'Enter as Guest'}
          </button>
        </form>
        <button
          onClick={() => setIsGuest(false)}
          className="w-full mt-4 text-sm text-muted-foreground hover:text-foreground"
        >
          Back to Login
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto bg-card p-6 rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold mb-4 text-center">
        {isLogin ? 'Login' : 'Sign Up'}
      </h2>
      <form onSubmit={handleEmailAuth} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border border-input rounded-md bg-background"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 border border-input rounded-md bg-background"
            required
          />
        </div>
        {error && <p className="text-destructive text-sm">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-primary text-primary-foreground py-2 rounded-md hover:bg-primary/90 disabled:opacity-50"
        >
          {loading ? 'Processing...' : (isLogin ? 'Login' : 'Sign Up')}
        </button>
      </form>

      <div className="mt-4 space-y-2">
        <button
          onClick={handleGoogleAuth}
          disabled={loading}
          className="w-full bg-secondary text-secondary-foreground py-2 rounded-md hover:bg-secondary/80 disabled:opacity-50"
        >
          Continue with Google
        </button>
        <button
          onClick={() => setIsGuest(true)}
          className="w-full text-sm text-muted-foreground hover:text-foreground"
        >
          Continue as Guest
        </button>
      </div>

      <button
        onClick={() => setIsLogin(!isLogin)}
        className="w-full mt-4 text-sm text-muted-foreground hover:text-foreground"
      >
        {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Login'}
      </button>
    </div>
  )
}