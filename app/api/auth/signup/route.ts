import { type NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { connectDB } from "@/lib/mongodb"
import { signToken } from "@/lib/auth"
import User, { type IUser } from "@/models/User"
import type { AuthResponse, ApiError } from "@/types"

export async function POST(request: NextRequest) {
  try {
    await connectDB()

    const { name, email, password } = await request.json()

    // Validate input
    if (!name || !email || !password) {
      const errorResponse: ApiError = { message: "All fields are required" }
      return NextResponse.json(errorResponse, { status: 400 })
    }

    if (password.length < 6) {
      const errorResponse: ApiError = { message: "Password must be at least 6 characters long" }
      return NextResponse.json(errorResponse, { status: 400 })
    }

    // Check if user already exists
    const existingUser: IUser | null = await User.findOne({ email })
    if (existingUser) {
      const errorResponse: ApiError = { message: "User already exists with this email" }
      return NextResponse.json(errorResponse, { status: 400 })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    // Create user
    const user: IUser = await User.create({
      name,
      email,
      password: hashedPassword,
    })

    // Generate JWT token
    const token = signToken({ userId: user._id.toString() })

    const response: AuthResponse = {
      message: "User created successfully",
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
      },
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error("Signup error:", error)
    const errorResponse: ApiError = {
      message: "Internal server error",
      error: error instanceof Error ? error.message : "Unknown error",
    }
    return NextResponse.json(errorResponse, { status: 500 })
  }
}
