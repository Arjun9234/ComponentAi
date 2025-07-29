import { type NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { connectDB } from "@/lib/mongodb"
import { signToken } from "@/lib/auth"
import User, { type IUser } from "@/models/User"
import type { AuthResponse, ApiError } from "@/types"

export async function POST(request: NextRequest) {
  try {
    await connectDB()

    const { email, password } = await request.json()

    // Validate input
    if (!email || !password) {
      const errorResponse: ApiError = { message: "Email and password are required" }
      return NextResponse.json(errorResponse, { status: 400 })
    }

    // Find user
    const user: IUser | null = await User.findOne({ email })
    if (!user) {
      const errorResponse: ApiError = { message: "Invalid credentials" }
      return NextResponse.json(errorResponse, { status: 401 })
    }

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password)
    if (!isPasswordValid) {
      const errorResponse: ApiError = { message: "Invalid credentials" }
      return NextResponse.json(errorResponse, { status: 401 })
    }

    // Generate JWT token
    const token = signToken({ userId: user._id.toString() })

    const response: AuthResponse = {
      message: "Login successful",
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      },
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error("Login error:", error)
    const errorResponse: ApiError = {
      message: "Internal server error",
      error: error instanceof Error ? error.message : "Unknown error",
    }
    return NextResponse.json(errorResponse, { status: 500 })
  }
}
