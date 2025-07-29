import { type NextRequest, NextResponse } from "next/server"
import { connectDB } from "@/lib/mongodb"
import { verifyToken, getTokenFromRequest } from "@/lib/auth"
import Session, { type ISession } from "@/models/Session"
import type { SessionListItem, ApiError } from "@/types"

export async function GET(request: NextRequest) {
  try {
    console.log("Connecting to database...")
    await connectDB()
    console.log("Database connected successfully")

    const token = getTokenFromRequest(request)
    if (!token) {
      console.log("No token provided")
      const errorResponse: ApiError = { message: "Unauthorized" }
      return NextResponse.json(errorResponse, { status: 401 })
    }

    console.log("Verifying token...")
    const decoded = verifyToken(token)
    console.log("Token verified for user:", decoded.userId)

    console.log("Fetching sessions...")
    const sessions = await Session.find({ userId: decoded.userId })
      .sort({ updatedAt: -1 })
      .select("title createdAt updatedAt messages generatedCode")
      .lean<ISession[]>()

    console.log("Found sessions:", sessions.length)

    const sessionsWithMetadata: SessionListItem[] = sessions.map((session: ISession) => ({
      _id: session._id.toString(),
      title: session.title,
      createdAt: session.createdAt.toISOString(),
      updatedAt: session.updatedAt.toISOString(),
      messageCount: session.messages?.length || 0,
      hasCode: !!session.generatedCode?.jsx,
    }))

    return NextResponse.json({ sessions: sessionsWithMetadata })
  } catch (error) {
    console.error("Get sessions error:", error)
    const errorResponse: ApiError = {
      message: "Internal server error",
      error: error instanceof Error ? error.message : "Unknown error",
    }
    return NextResponse.json(errorResponse, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log("Creating new session...")
    await connectDB()

    const token = getTokenFromRequest(request)
    if (!token) {
      const errorResponse: ApiError = { message: "Unauthorized" }
      return NextResponse.json(errorResponse, { status: 401 })
    }

    const decoded = verifyToken(token)
    const { title } = await request.json()

    const session = await Session.create({
      userId: decoded.userId,
      title: title || "New Session",
      messages: [],
      generatedCode: { jsx: "", css: "" },
    })

    console.log("Session created:", session._id.toString())
    return NextResponse.json({ session })
  } catch (error) {
    console.error("Create session error:", error)
    const errorResponse: ApiError = {
      message: "Internal server error",
      error: error instanceof Error ? error.message : "Unknown error",
    }
    return NextResponse.json(errorResponse, { status: 500 })
  }
}
