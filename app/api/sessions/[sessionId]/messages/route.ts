
import { type NextRequest, NextResponse } from "next/server"
import { generateText } from "ai"
import { openai } from "@ai-sdk/openai"
import { connectDB } from "@/lib/mongodb"
import { verifyToken, getTokenFromRequest } from "@/lib/auth"
import Session, { type ISession, type IMessage } from "@/models/Session"
import type { ApiError } from "@/types"

export async function POST(request: NextRequest, { params }: { params: { sessionId: string } }) {
  try {
    await connectDB()

    const token = getTokenFromRequest(request)
    if (!token) {
      const errorResponse: ApiError = { message: "Unauthorized" }
      return NextResponse.json(errorResponse, { status: 401 })
    }

    const decoded = verifyToken(token)
    const { message } = await request.json()

    const session: ISession | null = await Session.findOne({
      _id: params.sessionId,
      userId: decoded.userId,
    })

    if (!session) {
      const errorResponse: ApiError = { message: "Session not found" }
      return NextResponse.json(errorResponse, { status: 404 })
    }

    // Add user message
    const userMessage: IMessage = {
      role: "user",
      content: message,
      timestamp: new Date(),
    }

    session.messages.push(userMessage)

    // Generate AI response
    const conversationHistory = session.messages.map((msg: IMessage) => `${msg.role}: ${msg.content}`).join("\n")

    const systemPrompt = `You are an expert React component generator. Generate clean, functional React components with both JSX and CSS code.

IMPORTANT RULES:
1. DO NOT include any import statements (import React, import { useState }, etc.)
2. DO NOT include export statements (export default, export)
3. Use function declarations for components
4. React hooks (useState, useEffect, etc.) are available globally
5. Generate BOTH JSX and CSS code
6. For JSX: Use className attributes that match the CSS classes
7. For CSS: Provide actual CSS rules, not just Tailwind classes
8. Make components responsive and accessible

RESPONSE FORMAT:
First provide the JSX code in a jsx code block:
\`\`\`jsx
function ComponentName() {
  // component code with className attributes
}
\`\`\`

Then provide the CSS code in a css code block:
\`\`\`css
.component-container {
  /* CSS rules */
}
.component-button {
  /* CSS rules */
}
\`\`\`

EXAMPLE:
\`\`\`jsx
function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  return (
    <div className="login-form">
      <h2 className="login-title">Login</h2>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        className="login-input"
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        className="login-input"
      />
      <button className="login-button">Login</button>
    </div>
  );
}
\`\`\`

\`\`\`css
.login-form {
  max-width: 400px;
  margin: 0 auto;
  padding: 24px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.login-title {
  font-size: 24px;
  font-weight: bold;
  margin-bottom: 16px;
  text-align: center;
}

.login-input {
  width: 100%;
  padding: 12px;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  margin-bottom: 16px;
  font-size: 16px;
}

.login-input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.login-button {
  width: 100%;
  padding: 12px;
  background-color: #3b82f6;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.login-button:hover {
  background-color: #2563eb;
}
\`\`\`

Current conversation:
${conversationHistory}

Generate a React component with both JSX and CSS based on the latest user request. Remember: NO imports, NO exports, provide both JSX and CSS code blocks.`

    const { text: aiResponse } = await generateText({
      model: openai("gpt-4o-mini"),
      prompt: systemPrompt,
    })

    // Extract JSX and CSS code from AI response
    const jsxMatch = aiResponse.match(/```(?:jsx|tsx|javascript)?\n?([\s\S]*?)\n?```/)
    const cssMatch = aiResponse.match(/```css\n?([\s\S]*?)\n?```/)

    const extractedJSX = jsxMatch ? jsxMatch[1] : ""
    const extractedCSS = cssMatch ? cssMatch[1] : ""

    // Add AI message
    const aiMessage: IMessage = {
      role: "assistant",
      content: aiResponse,
      timestamp: new Date(),
    }

    session.messages.push(aiMessage)

    // Update generated code with both JSX and CSS
    if (extractedJSX && (extractedJSX.includes("function") || extractedJSX.includes("const"))) {
      session.generatedCode.jsx = extractedJSX
    }

    if (extractedCSS) {
      session.generatedCode.css = extractedCSS
    }

    session.updatedAt = new Date()
    await session.save()

    return NextResponse.json({ session })
  } catch (error) {
    console.error("Send message error:", error)
    const errorResponse: ApiError = {
      message: "Internal server error",
      error: error instanceof Error ? error.message : "Unknown error",
    }
    return NextResponse.json(errorResponse, { status: 500 })
  }
}
