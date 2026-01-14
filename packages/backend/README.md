# KG Backend

This is the Express.js backend for the KG application.

## Project Structure

```
src/
├── index.ts              # Main application entry point
├── app.ts                # Express app configuration
├── middleware/           # Express middleware
├── routes/               # API routes
├── utils/                # Utility functions
├── services/             # Business logic services
├── types/                # TypeScript type definitions
└── app/                  # Next.js app (converted to Express routes)
```

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- SQLite (for development)

### Installation

1. Install dependencies:

```bash
npm install
```

2. Set up environment variables:

```bash
cp .env.example .env
```

3. Set up the database:

```bash
npm run db
```

### Development

Start the development server:

```bash
npm run dev
```

### Build

Build the project:

```bash
npm run build
```

### Production

Start the production server:

```bash
npm run start
```

## API Endpoints

### Users

- `GET /api/users/current` - Get current user
- `POST /api/users` - Create a new user
- `PUT /api/users` - Update user information

### Conversations

- `GET /api/conversations` - Get all conversations
- `POST /api/conversations` - Create a new conversation
- `GET /api/conversations/:id` - Get a specific conversation
- `PUT /api/conversations/:id` - Update a conversation
- `DELETE /api/conversations/:id` - Delete a conversation
- `GET /api/conversations/empty` - Find or create an empty conversation
- `POST /api/conversations/with-message` - Create a conversation with a message
- `PUT /api/conversations/:id/model` - Set model for a conversation
- `PUT /api/conversations/:id/config` - Save chat config for a conversation

### Messages

- `GET /api/messages/:conversationId` - Get messages for a conversation
- `POST /api/messages` - Create a new message

### Documents

- `GET /api/documents/:id` - Get a document by ID
- `GET /api/documents` - Get documents with pagination
- `POST /api/documents` - Create a document
- `PUT /api/documents/:id` - Update a document
- `DELETE /api/documents/:id` - Delete a document
- `POST /api/documents/upload` - Upload a document
- `GET /api/documents/:id/download` - Download a document
- `GET /api/documents/search` - Search documents

### Settings

- `GET /api/settings` - Get user settings
- `POST /api/settings` - Save user settings
- `POST /api/settings/default` - Set default configuration

### Providers

- `GET /api/providers` - Get all provider settings
- `GET /api/providers/:id` - Get provider by ID
- `GET /api/providers/combined/:combinedId` - Get provider and model by combined ID
- `GET /api/providers/:providerId/models/:type` - Get provider models by type
- `GET /api/providers/default` - Get default provider and model
- `PUT /api/providers/:id` - Update provider configuration

### Chat

- `POST /api/chat/stream` - Stream chat response
- `GET /api/chat/history/:sessionId` - Get chat history
- `POST /api/chat/cancel/:sessionId` - Cancel ongoing chat

### Graph

- `GET /api/graph/data` - Get graph data
- `GET /api/graph/chunk/:chunkId` - Get chunk and document

### Initialization

- `POST /api/initialization/initial-settings` - Save initial settings
- `GET /api/initialization/settings` - Load or create initialization settings
- `GET /api/initialization/status` - Check system initialization status
- `POST /api/initialization/complete` - Complete initialization

## Conversion from Next.js Server Actions

This project has been converted from Next.js server actions to Express API routes. The conversion maintains the same functionality but implements it using Express router APIs.

All server actions from `app/actions/` have been converted to Express routes in the `routes/` directory. The conversion preserves the same business logic while adapting it to the Express middleware pattern.