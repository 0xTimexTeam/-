'use client'

import { useAuth } from '@/contexts/AuthContext'
import LoginForm from '@/components/Auth/LoginForm'
import Messenger from '@/components/Messenger/Messenger'

export const dynamic = 'force-dynamic'

export default function Home() {
  const { appUser, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  if (!appUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <LoginForm />
      </div>
    )
  }

  return <Messenger />
}