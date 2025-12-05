'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import Sidebar from './Sidebar'
import ChatArea from './ChatArea'
import { User } from '@/types'

export default function Messenger() {
  const { appUser, logout } = useAuth()
  const [selectedUser, setSelectedUser] = useState<User | null>(null)

  if (!appUser) return null

  return (
    <div className="h-screen flex bg-background">
      <Sidebar
        currentUser={appUser}
        selectedUser={selectedUser}
        onSelectUser={setSelectedUser}
        onLogout={logout}
      />
      <ChatArea
        currentUser={appUser}
        selectedUser={selectedUser}
      />
    </div>
  )
}