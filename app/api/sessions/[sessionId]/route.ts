import { type NextRequest, NextResponse } from "next/server"
import { connectDB } from "@/lib/mongodb"
import { verifyToken, getTokenFromRequest } from "@/lib/auth"
import Session, { type ISession } from "@/models/Session"
import type { ApiError } from "@/types"

export async function GET(request: NextRequest, { params }: { params: { sessionId: string } }) {
  try {
    await connectDB()

    const token = getTokenFromRequest(request)
    if (!token) {
      const errorResponse: ApiError = { message: "Unauthorized" }
      return NextResponse.json(errorResponse, { status: 401 })
    }

    const decoded = verifyToken(token)

    const session: ISession | null = await Session.findOne({
      _id: params.sessionId,
      userId: decoded.userId,
    })

    if (!session) {
      const errorResponse: ApiError = { message: "Session not found" }
      return NextResponse.json(errorResponse, { status: 404 })
    }

    return NextResponse.json({ session })
  } catch (error) {
    console.error("Get session error:", error)
    const errorResponse: ApiError = {
      message: "Internal server error",
      error: error instanceof Error ? error.message : "Unknown error",
    }
    return NextResponse.json(errorResponse, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { sessionId: string } }) {
  try {
    await connectDB()

    const token = getTokenFromRequest(request)
    if (!token) {
      const errorResponse: ApiError = { message: "Unauthorized" }
      return NextResponse.json(errorResponse, { status: 401 })
    }

    const decoded = verifyToken(token)

    const session: ISession | null = await Session.findOneAndDelete({
      _id: params.sessionId,
      userId: decoded.userId,
    })

    if (!session) {
      const errorResponse: ApiError = { message: "Session not found" }
      return NextResponse.json(errorResponse, { status: 404 })
    }

    return NextResponse.json({ message: "Session deleted successfully" })
  } catch (error) {
    console.error("Delete session error:", error)
    const errorResponse: ApiError = {
      message: "Internal server error",
      error: error instanceof Error ? error.message : "Unknown error",
    }
    return NextResponse.json(errorResponse, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { sessionId: string } }) {
  try {
    await connectDB()

    const token = getTokenFromRequest(request)
    if (!token) {
      const errorResponse: ApiError = { message: "Unauthorized" }
      return NextResponse.json(errorResponse, { status: 401 })
    }

    const decoded = verifyToken(token)
    const { title } = await request.json()

    const session: ISession | null = await Session.findOneAndUpdate(
      {
        _id: params.sessionId,
        userId: decoded.userId,
      },
      { title },
      { new: true },
    )

    if (!session) {
      const errorResponse: ApiError = { message: "Session not found" }
      return NextResponse.json(errorResponse, { status: 404 })
    }

    return NextResponse.json({ session })
  } catch (error) {
    console.error("Update session error:", error)
    const errorResponse: ApiError = {
      message: "Internal server error",
      error: error instanceof Error ? error.message : "Unknown error",
    }
    return NextResponse.json(errorResponse, { status: 500 })
  }
}
