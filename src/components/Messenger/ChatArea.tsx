'use client'

import { useEffect, useState, useRef } from 'react'
import { collection, query, where, onSnapshot, addDoc, orderBy, doc, getDoc } from 'firebase/firestore'
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'
import { db, storage } from '@/lib/firebase'
import { User, Message } from '@/types'
import { Send, Image as ImageIcon, Phone, Video } from 'lucide-react'
import Image from 'next/image'

interface ChatAreaProps {
  currentUser: User
  selectedUser: User | null
}

export default function ChatArea({ currentUser, selectedUser }: ChatAreaProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!selectedUser) return

    const chatId = [currentUser.id, selectedUser.id].sort().join('_')
    const messagesQuery = query(
      collection(db, 'messages'),
      where('chatId', '==', chatId),
      orderBy('timestamp', 'asc')
    )

    const unsubscribe = onSnapshot(messagesQuery, (snapshot) => {
      const messagesData = snapshot.docs.map(doc => {
        const data = doc.data()
        return {
          id: doc.id,
          ...data,
          timestamp: data.timestamp?.toDate() || new Date()
        } as Message
      })
      setMessages(messagesData)
    })

    return unsubscribe
  }, [currentUser, selectedUser])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSendMessage = async () => {
    if (!selectedUser || (!newMessage.trim() && !imageFile)) return

    setLoading(true)
    try {
      const chatId = [currentUser.id, selectedUser.id].sort().join('_')
      let imageUrl = ''

      if (imageFile) {
        const imageRef = ref(storage, `images/${Date.now()}_${imageFile.name}`)
        await uploadBytes(imageRef, imageFile)
        imageUrl = await getDownloadURL(imageRef)
      }

      await addDoc(collection(db, 'messages'), {
        chatId,
        senderId: currentUser.id,
        receiverId: selectedUser.id,
        content: newMessage.trim(),
        type: imageFile ? 'image' : 'text',
        imageUrl,
        timestamp: new Date(),
      })

      setNewMessage('')
      setImageFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    } catch (error) {
      console.error('Error sending message:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.type.startsWith('image/')) {
      setImageFile(file)
    }
  }

  if (!selectedUser) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <div className="text-center text-muted-foreground">
          <div className="text-6xl mb-4">💬</div>
          <h2 className="text-xl font-medium mb-2">Select a contact to start chatting</h2>
          <p>Choose someone from your contacts list to begin a conversation.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col bg-background">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-medium">
            {selectedUser.displayName[0].toUpperCase()}
          </div>
          <div>
            <h3 className="font-medium">{selectedUser.displayName}</h3>
            <div className="text-sm text-muted-foreground flex items-center">
              {selectedUser.isGuest && (
                <>
                  Guest
                  <span className="ml-1 bg-primary text-primary-foreground text-xs px-1 rounded">[Guest]</span>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="flex space-x-2">
          <button className="p-2 hover:bg-secondary rounded-md" title="Voice Call">
            <Phone size={20} />
          </button>
          <button className="p-2 hover:bg-secondary rounded-md" title="Video Call">
            <Video size={20} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.senderId === currentUser.id ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                message.senderId === currentUser.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-secondary-foreground'
              }`}
            >
              {message.type === 'image' && message.imageUrl && (
                <div className="mb-2">
                  <Image
                    src={message.imageUrl}
                    alt="Shared image"
                    width={200}
                    height={200}
                    className="rounded-md max-w-full h-auto"
                  />
                </div>
              )}
              {message.content && <p className="text-sm">{message.content}</p>}
              <p className="text-xs opacity-70 mt-1">
                {message.timestamp.toLocaleTimeString()}
              </p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 border-t border-border">
        {imageFile && (
          <div className="mb-2 flex items-center space-x-2">
            <span className="text-sm text-muted-foreground">Image selected: {imageFile.name}</span>
            <button
              onClick={() => {
                setImageFile(null)
                if (fileInputRef.current) fileInputRef.current.value = ''
              }}
              className="text-destructive text-sm hover:underline"
            >
              Remove
            </button>
          </div>
        )}
        <div className="flex space-x-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type a message..."
            className="flex-1 px-3 py-2 border border-input rounded-md bg-background"
            disabled={loading}
          />
          <input
            type="file"
            accept="image/*"
            onChange={handleImageSelect}
            ref={fileInputRef}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 hover:bg-secondary rounded-md"
            title="Attach image"
          >
            <ImageIcon size={20} />
          </button>
          <button
            onClick={handleSendMessage}
            disabled={loading || (!newMessage.trim() && !imageFile)}
            className="p-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  )
}