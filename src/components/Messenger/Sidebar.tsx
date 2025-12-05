'use client'

import { useEffect, useState } from 'react'
import { collection, query, where, onSnapshot, doc, getDoc, getDocs, addDoc, updateDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import { User, FriendRequest } from '@/types'
import { LogOut, UserPlus, Users } from 'lucide-react'

interface SidebarProps {
  currentUser: User
  selectedUser: User | null
  onSelectUser: (user: User) => void
  onLogout: () => void
}

export default function Sidebar({ currentUser, selectedUser, onSelectUser, onLogout }: SidebarProps) {
  const [friends, setFriends] = useState<User[]>([])
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddFriend, setShowAddFriend] = useState(false)
  const [friendEmail, setFriendEmail] = useState('')

  useEffect(() => {
    if (!currentUser) return

    // Listen for friends
    const friendsQuery = query(
      collection(db, 'friendships'),
      where('users', 'array-contains', currentUser.id)
    )

    const unsubscribeFriends = onSnapshot(friendsQuery, async (snapshot) => {
      const friendIds: string[] = []
      snapshot.forEach((doc) => {
        const data = doc.data()
        const otherUserId = data.users.find((id: string) => id !== currentUser.id)
        if (otherUserId) friendIds.push(otherUserId)
      })

      // Fetch friend details
      const friendPromises = friendIds.map(id => getDoc(doc(db, 'users', id)))
      const friendDocs = await Promise.all(friendPromises)
      const friendsData = friendDocs.map(doc => doc.data() as User)
      setFriends(friendsData)
    })

    // Listen for friend requests
    const requestsQuery = query(
      collection(db, 'friendRequests'),
      where('toId', '==', currentUser.id),
      where('status', '==', 'pending')
    )

    const unsubscribeRequests = onSnapshot(requestsQuery, (snapshot) => {
      const requests = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as FriendRequest))
      setFriendRequests(requests)
    })

    return () => {
      unsubscribeFriends()
      unsubscribeRequests()
    }
  }, [currentUser])

  const handleAddFriend = async () => {
    if (!friendEmail.trim()) return

    try {
      // Find user by email
      const usersQuery = query(collection(db, 'users'), where('email', '==', friendEmail))
      const userSnapshot = await getDocs(usersQuery)

      if (userSnapshot.empty) {
        alert('User not found')
        return
      }

      const friendData = userSnapshot.docs[0].data() as User

      // Check if already friends or request exists
      const existingRequest = friendRequests.find(req => req.fromId === friendData.id || req.toId === friendData.id)
      if (existingRequest) {
        alert('Friend request already exists')
        return
      }

      // Send friend request
      await addDoc(collection(db, 'friendRequests'), {
        fromId: currentUser.id,
        toId: friendData.id,
        status: 'pending',
        timestamp: new Date(),
      })

      setFriendEmail('')
      setShowAddFriend(false)
      alert('Friend request sent!')
    } catch (error) {
      console.error('Error adding friend:', error)
    }
  }

  const handleAcceptRequest = async (requestId: string, fromId: string) => {
    try {
      // Update request status
      await updateDoc(doc(db, 'friendRequests', requestId), { status: 'accepted' })

      // Create friendship
      await addDoc(collection(db, 'friendships'), {
        users: [currentUser.id, fromId],
        createdAt: new Date(),
      })
    } catch (error) {
      console.error('Error accepting request:', error)
    }
  }

  const fullUsers = friends.filter(f => !f.isGuest)
  const guestUsers = friends.filter(f => f.isGuest)

  return (
    <div className="w-80 bg-card border-r border-border flex flex-col">
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold">狐 Messenger</h1>
          <button
            onClick={onLogout}
            className="p-2 hover:bg-secondary rounded-md"
            title="Logout"
          >
            <LogOut size={20} />
          </button>
        </div>
        <div className="flex items-center space-x-2 mb-2">
          <span className="text-sm font-medium">{currentUser.displayName}</span>
          {currentUser.isGuest && (
            <span className="bg-primary text-primary-foreground text-xs px-2 py-1 rounded">Guest</span>
          )}
        </div>
        <input
          type="text"
          placeholder="Search contacts..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm"
        />
      </div>

      <div className="flex-1 overflow-y-auto">
        {friendRequests.length > 0 && (
          <div className="p-4 border-b border-border">
            <h3 className="font-medium mb-2">Friend Requests</h3>
            {friendRequests.map(async (request) => {
              const senderDoc = await getDoc(doc(db, 'users', request.fromId))
              const sender = senderDoc.data() as User
              return (
                <div key={request.id} className="flex items-center justify-between mb-2">
                  <span className="text-sm">{sender.displayName}</span>
                  <button
                    onClick={() => handleAcceptRequest(request.id, request.fromId)}
                    className="bg-primary text-primary-foreground px-3 py-1 rounded text-xs"
                  >
                    Accept
                  </button>
                </div>
              )
            })}
          </div>
        )}

        <div className="p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-medium">Contacts</h3>
            <button
              onClick={() => setShowAddFriend(!showAddFriend)}
              className="p-1 hover:bg-secondary rounded"
              title="Add Friend"
            >
              <UserPlus size={16} />
            </button>
          </div>

          {showAddFriend && (
            <div className="mb-4 space-y-2">
              <input
                type="email"
                placeholder="Friend's email"
                value={friendEmail}
                onChange={(e) => setFriendEmail(e.target.value)}
                className="w-full px-3 py-2 border border-input rounded-md bg-background text-sm"
              />
              <div className="flex space-x-2">
                <button
                  onClick={handleAddFriend}
                  className="bg-primary text-primary-foreground px-3 py-1 rounded text-sm"
                >
                  Send Request
                </button>
                <button
                  onClick={() => setShowAddFriend(false)}
                  className="px-3 py-1 rounded text-sm hover:bg-secondary"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {fullUsers.length > 0 && (
            <div className="mb-4">
              <h4 className="text-sm font-medium text-muted-foreground mb-2 flex items-center">
                <Users size={14} className="mr-1" />
                Full Users
              </h4>
              {fullUsers
                .filter(user => user.displayName.toLowerCase().includes(searchTerm.toLowerCase()))
                .map(user => (
                  <div
                    key={user.id}
                    onClick={() => onSelectUser(user)}
                    className={`p-2 rounded-md cursor-pointer hover:bg-secondary mb-1 ${
                      selectedUser?.id === user.id ? 'bg-secondary' : ''
                    }`}
                  >
                    <div className="font-medium text-sm">{user.displayName}</div>
                    <div className="text-xs text-muted-foreground">{user.email}</div>
                  </div>
                ))}
            </div>
          )}

          {guestUsers.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-muted-foreground mb-2 flex items-center">
                <Users size={14} className="mr-1" />
                Guest Users
              </h4>
              {guestUsers
                .filter(user => user.displayName.toLowerCase().includes(searchTerm.toLowerCase()))
                .map(user => (
                  <div
                    key={user.id}
                    onClick={() => onSelectUser(user)}
                    className={`p-2 rounded-md cursor-pointer hover:bg-secondary mb-1 ${
                      selectedUser?.id === user.id ? 'bg-secondary' : ''
                    }`}
                  >
                    <div className="font-medium text-sm">{user.displayName}</div>
                    <div className="text-xs text-muted-foreground flex items-center">
                      Guest
                      <span className="ml-1 bg-primary text-primary-foreground text-xs px-1 rounded">[Guest]</span>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {friends.length === 0 && (
            <div className="text-center text-muted-foreground text-sm py-8">
              No contacts yet. Add some friends to start chatting!
            </div>
          )}
        </div>
      </div>
    </div>
  )
}