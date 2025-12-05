export interface User {
  id: string
  email?: string
  displayName: string
  isGuest: boolean
  avatar?: string
  createdAt: Date
}

export interface Message {
  id: string
  senderId: string
  receiverId: string
  content: string
  type: 'text' | 'image'
  imageUrl?: string
  timestamp: Date
}

export interface FriendRequest {
  id: string
  fromId: string
  toId: string
  status: 'pending' | 'accepted' | 'declined'
  timestamp: Date
}

export interface Call {
  id: string
  callerId: string
  receiverId: string
  type: 'audio' | 'video'
  status: 'ringing' | 'connected' | 'ended'
  startTime?: Date
  endTime?: Date
}