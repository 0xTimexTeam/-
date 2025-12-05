# 狐 (Fox) Messenger

A modern, full-featured web messenger built with Next.js, TypeScript, and Firebase. Features dark theme by default with orange/amber accents, support for both full user accounts and guest accounts, and real-time messaging with image sharing.

## Features

### Authentication
- **Full User Accounts**: Email/password registration and login
- **Social Login**: Google authentication
- **Guest Accounts**: Temporary accounts with custom display names and [Guest] badges

### Contacts & Friends
- Friend request system
- Contacts separated into "Full Users" and "Guest Users"
- Guest users can only add other guest users as friends

### Messaging
- Real-time direct messages (DMs)
- Text messaging
- Image sharing with Firebase Storage
- Message history with timestamps

### UI/UX
- Dark theme by default
- Orange/Amber accent colors
- Responsive design
- Modern, clean interface

### Calls (Foundation)
- UI components for voice and video calls
- WebRTC integration ready (PeerJS included)
- Call buttons in chat interface

## Tech Stack

- **Frontend**: Next.js 14, React 18, TypeScript
- **Styling**: Tailwind CSS
- **Backend**: Firebase (Auth, Firestore, Storage)
- **Deployment**: Vercel (Serverless)
- **Icons**: Lucide React
- **WebRTC**: PeerJS (for future call implementation)

## Prerequisites

- Node.js 18+
- npm or yarn
- Firebase project with Authentication, Firestore, and Storage enabled

## Local Development

### 1. Clone and Install

```bash
git clone <repository-url>
cd fox-messenger
npm install
```

### 2. Firebase Setup

1. Create a new Firebase project at [https://console.firebase.google.com/](https://console.firebase.google.com/)
2. Enable Authentication with Email/Password and Google providers
3. Enable Firestore Database
4. Enable Storage
5. Get your Firebase config from Project Settings

### 3. Environment Variables

Copy `.env.local.example` to `.env.local` and fill in your Firebase config:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deployment to Vercel

### 1. Prepare Your Project

Ensure your project is pushed to a Git repository (GitHub, GitLab, or Bitbucket).

### 2. Connect to Vercel

1. Go to [vercel.com](https://vercel.com) and sign up/login
2. Click "New Project"
3. Import your Git repository
4. Configure the project:
   - **Framework Preset**: Next.js
   - **Root Directory**: `./` (leave default)
   - **Build Command**: `npm run build` (default)
   - **Output Directory**: `.next` (default)

### 3. Environment Variables

In your Vercel project settings, add the same environment variables as in `.env.local`:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

### 4. Firebase Security Rules

Update your Firestore and Storage security rules for production:

**Firestore Rules:**
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    // Messages between users
    match /messages/{messageId} {
      allow read, write: if request.auth != null &&
        (request.auth.uid == resource.data.senderId ||
         request.auth.uid == resource.data.receiverId);
    }

    // Friend requests
    match /friendRequests/{requestId} {
      allow read, write: if request.auth != null &&
        (request.auth.uid == resource.data.fromId ||
         request.auth.uid == resource.data.toId);
    }

    // Friendships
    match /friendships/{friendshipId} {
      allow read, write: if request.auth != null &&
        request.auth.uid in resource.data.users;
    }
  }
}
```

**Storage Rules:**
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /images/{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### 5. Deploy

1. Click "Deploy" in Vercel
2. Wait for the build to complete
3. Your app will be available at `https://your-project-name.vercel.app`

## Project Structure

```
fox-messenger/
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Root layout with theme
│   │   ├── page.tsx            # Main page with auth check
│   │   └── globals.css         # Global styles and Tailwind
│   ├── components/
│   │   ├── Auth/
│   │   │   └── LoginForm.tsx   # Authentication component
│   │   └── Messenger/
│   │       ├── Messenger.tsx   # Main messenger layout
│   │       ├── Sidebar.tsx     # Contacts and friends
│   │       └── ChatArea.tsx    # Chat interface
│   ├── contexts/
│   │   └── AuthContext.tsx     # Authentication context
│   ├── lib/
│   │   └── firebase.ts         # Firebase configuration
│   └── types/
│       └── index.ts            # TypeScript types
├── .env.local.example          # Environment variables template
├── next.config.js              # Next.js configuration
├── tailwind.config.js          # Tailwind configuration
├── tsconfig.json               # TypeScript configuration
└── README.md                   # This file
```

## Future Enhancements

- **Voice/Video Calls**: Implement WebRTC signaling server for peer-to-peer calls
- **Group Chats**: Support for multiple participants
- **Message Reactions**: Emoji reactions to messages
- **File Sharing**: Support for various file types
- **Push Notifications**: Browser notifications for new messages
- **Message Encryption**: End-to-end encryption for security

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.