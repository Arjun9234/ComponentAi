import type mongoose from "mongoose"

export interface User {
  id: string
  name: string
  email: string
}

export interface Message {
  _id?: string
  role: "user" | "assistant"
  content: string
  timestamp: string
}

export interface Session {
  _id: string
  userId: string
  title: string
  messages: Message[]
  generatedCode: {
    jsx: string
    css: string
  }
  createdAt: string
  updatedAt: string
}

export interface SessionListItem {
  _id: string
  title: string
  createdAt: string
  updatedAt: string
  messageCount: number
  hasCode: boolean
}

export interface AuthResponse {
  message: string
  token: string
  user: User
}

export interface ApiError {
  message: string
  error?: string
}

// Mongoose document types
export interface MongooseSession {
  _id: mongoose.Types.ObjectId
  userId: mongoose.Types.ObjectId
  title: string
  messages: Array<{
    role: "user" | "assistant"
    content: string
    timestamp: Date
  }>
  generatedCode: {
    jsx: string
    css: string
  }
  createdAt: Date
  updatedAt: Date
}
