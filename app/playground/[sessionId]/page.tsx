"use client"

import { useEffect, useState, useRef } from "react"
import { useRouter, useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Send,
  Download,
  Copy,
  ArrowLeft,
  User,
  Bot,
  Code,
  Eye,
  Loader2,
  RefreshCw,
  Settings,
  Target,
} from "lucide-react"
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter"
import { tomorrow } from "react-syntax-highlighter/dist/esm/styles/prism"
import PropertyEditor from "@/components/PropertyEditor"
import ChatDrivenOverrides from "@/components/ChatDrivenOverrides"

interface Message {
  _id: string
  role: "user" | "assistant"
  content: string
  timestamp: string
}

interface Session {
  _id: string
  title: string
  messages: Message[]
  generatedCode: {
    jsx: string
    css: string
  }
}

export default function PlaygroundPage() {
  const params = useParams()
  const router = useRouter()
  const sessionId = params.sessionId as string

  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState("")
  const [activeTab, setActiveTab] = useState("preview")
  const [previewReady, setPreviewReady] = useState(false)
  const [showPropertyEditor, setShowPropertyEditor] = useState(false)
  const [showChatOverrides, setShowChatOverrides] = useState(false)
  const [rightPanelTab, setRightPanelTab] = useState<"properties" | "overrides">("properties")

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) {
      router.push("/auth/login")
      return
    }

    fetchSession()
  }, [sessionId, router])

  useEffect(() => {
    scrollToBottom()
  }, [session?.messages])

  useEffect(() => {
    if (session?.generatedCode?.jsx && previewReady && iframeRef.current) {
      updatePreview()
    }
  }, [session?.generatedCode, previewReady])

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === "PREVIEW_READY") {
        setPreviewReady(true)
      }
    }

    window.addEventListener("message", handleMessage)
    return () => window.removeEventListener("message", handleMessage)
  }, [])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  const fetchSession = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`/api/sessions/${sessionId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setSession(data.session)
      } else {
        router.push("/dashboard")
      }
    } catch (error) {
      console.error("Failed to fetch session:", error)
      router.push("/dashboard")
    } finally {
      setLoading(false)
    }
  }

  const sendMessage = async () => {
    if (!message.trim() || sending) return

    setSending(true)
    const userMessage = message
    setMessage("")

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`/api/sessions/${sessionId}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: userMessage }),
      })

      if (response.ok) {
        const data = await response.json()
        setSession(data.session)
      }
    } catch (error) {
      console.error("Failed to send message:", error)
    } finally {
      setSending(false)
    }
  }

  const updatePreview = () => {
    if (!iframeRef.current || !session?.generatedCode?.jsx) return

    iframeRef.current.contentWindow?.postMessage(
      {
        type: "UPDATE_COMPONENT",
        jsx: session.generatedCode.jsx,
        css: session.generatedCode.css || "",
      },
      "*",
    )
  }

  const refreshPreview = () => {
    if (iframeRef.current) {
      setPreviewReady(false)
      iframeRef.current.src = iframeRef.current.src
    }
  }

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code)
  }

  const downloadCode = () => {
    if (!session?.generatedCode) return

    const content = `// Component.jsx
${session.generatedCode.jsx}

// styles.css
${session.generatedCode.css || "/* No custom styles */"}

// README.md
# ${session.title}

This component was generated using ComponentAI.
`

    const blob = new Blob([content], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${session.title.replace(/\s+/g, "-").toLowerCase()}-component.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handlePropertyChange = (properties: any[]) => {
    // Handle property changes from the property editor
    console.log("Properties changed:", properties)
  }

  const handlePropertyApply = (updatedCode: string) => {
    if (session) {
      const updatedSession = {
        ...session,
        generatedCode: {
          ...session.generatedCode,
          jsx: updatedCode,
        },
      }
      setSession(updatedSession)
    }
  }

  const handleOverrideApplied = (updatedCode: string, override: any) => {
    if (session) {
      const updatedSession = {
        ...session,
        generatedCode: {
          ...session.generatedCode,
          jsx: updatedCode,
        },
      }
      setSession(updatedSession)
    }
  }

  const handleElementSelect = (element: any) => {
    console.log("Element selected:", element)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-purple-600"></div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Session not found</h2>
          <Button onClick={() => router.push("/dashboard")}>Back to Dashboard</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" size="sm" onClick={() => router.push("/dashboard")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-lg font-semibold">{session.title}</h1>
        </div>
        <div className="flex items-center space-x-2">
          {session.generatedCode?.jsx && (
            <>
              <Button
                variant={showPropertyEditor ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setShowPropertyEditor(!showPropertyEditor)
                  if (!showPropertyEditor) {
                    setRightPanelTab("properties")
                    setShowChatOverrides(false)
                  }
                }}
              >
                <Settings className="h-4 w-4 mr-2" />
                Properties
              </Button>
              <Button
                variant={showChatOverrides ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setShowChatOverrides(!showChatOverrides)
                  if (!showChatOverrides) {
                    setRightPanelTab("overrides")
                    setShowPropertyEditor(false)
                  }
                }}
              >
                <Target className="h-4 w-4 mr-2" />
                Overrides
              </Button>
              <Button variant="outline" size="sm" onClick={refreshPreview}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button variant="outline" size="sm" onClick={() => copyCode(session.generatedCode.jsx)}>
                <Copy className="h-4 w-4 mr-2" />
                Copy
              </Button>
              <Button variant="outline" size="sm" onClick={downloadCode}>
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
            </>
          )}
        </div>
      </header>

      <div className="flex-1 flex relative">
        {/* Chat Panel */}
        <div className="w-1/3 border-r bg-white flex flex-col">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-gray-900">Chat</h2>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-4">
              {session.messages.map((msg) => (
                <div key={msg._id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div className={`flex max-w-[80%] ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                    <div className={`flex-shrink-0 ${msg.role === "user" ? "ml-2" : "mr-2"}`}>
                      {msg.role === "user" ? (
                        <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
                          <User className="h-4 w-4 text-white" />
                        </div>
                      ) : (
                        <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                          <Bot className="h-4 w-4 text-white" />
                        </div>
                      )}
                    </div>
                    <div
                      className={`rounded-lg px-3 py-2 ${
                        msg.role === "user" ? "bg-purple-600 text-white" : "bg-gray-100 text-gray-900"
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          {/* Message Input */}
          <div className="p-4 border-t">
            <div className="flex space-x-2">
              <Textarea
                placeholder="Describe the component you want to build..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault()
                    sendMessage()
                  }
                }}
                className="flex-1 min-h-[60px] resize-none"
              />
              <Button onClick={sendMessage} disabled={sending || !message.trim()} size="sm">
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </div>

        {/* Preview Panel */}
        <div className={`flex-1 flex flex-col ${showPropertyEditor || showChatOverrides ? "mr-80" : ""}`}>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
            <div className="border-b bg-white px-4">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="preview">
                  <Eye className="h-4 w-4 mr-2" />
                  Preview {previewReady ? "✅" : "⏳"}
                </TabsTrigger>
                <TabsTrigger value="jsx">
                  <Code className="h-4 w-4 mr-2" />
                  JSX
                </TabsTrigger>
                <TabsTrigger value="css">
                  <Code className="h-4 w-4 mr-2" />
                  CSS
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="preview" className="flex-1 m-0">
              <div className="h-full bg-white">
                {session.generatedCode?.jsx ? (
                  <iframe
                    ref={iframeRef}
                    src="/preview.html"
                    className="w-full h-full border-0"
                    title="Component Preview"
                    onLoad={() => {
                      setTimeout(() => {
                        if (session.generatedCode?.jsx && previewReady) {
                          updatePreview()
                        }
                      }, 500)
                    }}
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <Code className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <p>No component generated yet</p>
                      <p className="text-sm">Start chatting to generate your first component</p>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="jsx" className="flex-1 m-0">
              <div className="h-full bg-gray-900">
                {session.generatedCode?.jsx ? (
                  <SyntaxHighlighter language="jsx" style={tomorrow} className="h-full text-sm" showLineNumbers>
                    {session.generatedCode.jsx}
                  </SyntaxHighlighter>
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-400">
                    <p>No JSX code generated yet</p>
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="css" className="flex-1 m-0">
              <div className="h-full bg-gray-900">
                {session.generatedCode?.css ? (
                  <SyntaxHighlighter language="css" style={tomorrow} className="h-full text-sm" showLineNumbers>
                    {session.generatedCode.css}
                  </SyntaxHighlighter>
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-400">
                    <p>No CSS code generated yet</p>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Panel - Property Editor & Chat Overrides */}
        {(showPropertyEditor || showChatOverrides) && (
          <div className="fixed right-0 top-16 bottom-0 w-80 z-40">
            {showPropertyEditor && (
              <PropertyEditor
                componentCode={session.generatedCode?.jsx || ""}
                onPropertyChange={handlePropertyChange}
                onApplyChanges={handlePropertyApply}
              />
            )}
            {showChatOverrides && (
              <ChatDrivenOverrides
                componentCode={session.generatedCode?.jsx || ""}
                onOverrideApplied={handleOverrideApplied}
                onElementSelect={handleElementSelect}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
