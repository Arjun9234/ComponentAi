"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Sparkles, Plus, Clock, Code, LogOut, Search, Grid, List, Trash2, Edit, Star } from "lucide-react"
import { formatDistanceToNow } from "date-fns"

interface Session {
  _id: string
  title: string
  createdAt: string
  updatedAt: string
  messageCount: number
  hasCode: boolean
}

interface User {
  name: string
  email: string
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null)
  const [sessions, setSessions] = useState<Session[]>([])
  const [filteredSessions, setFilteredSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [filterMode, setFilterMode] = useState<"all" | "with-code" | "recent">("all")
  const [showWelcome, setShowWelcome] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const token = localStorage.getItem("token")
    const userData = localStorage.getItem("user")

    if (!token) {
      router.push("/auth/login")
      return
    }

    if (userData) {
      const parsedUser = JSON.parse(userData)
      setUser(parsedUser)

      // Show welcome message for new users
      const isNewUser = !localStorage.getItem("hasVisitedDashboard")
      if (isNewUser) {
        setShowWelcome(true)
        localStorage.setItem("hasVisitedDashboard", "true")
      }
    }

    fetchSessions()
  }, [router])

  useEffect(() => {
    filterSessions()
  }, [sessions, searchQuery, filterMode])

  const filterSessions = () => {
    let filtered = sessions

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter((session) => session.title.toLowerCase().includes(searchQuery.toLowerCase()))
    }

    // Apply category filter
    switch (filterMode) {
      case "with-code":
        filtered = filtered.filter((session) => session.hasCode)
        break
      case "recent":
        const oneWeekAgo = new Date()
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)
        filtered = filtered.filter((session) => new Date(session.updatedAt) > oneWeekAgo)
        break
    }

    setFilteredSessions(filtered)
  }

  const fetchSessions = async () => {
    try {
      const token = localStorage.getItem("token")
      if (!token) {
        router.push("/auth/login")
        return
      }

      const response = await fetch("/api/sessions", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.status === 401) {
        localStorage.removeItem("token")
        localStorage.removeItem("user")
        router.push("/auth/login")
        return
      }

      if (response.ok) {
        const data = await response.json()
        setSessions(data.sessions || [])
      } else {
        console.error("Failed to fetch sessions:", response.statusText)
        setSessions([])
      }
    } catch (error) {
      console.error("Failed to fetch sessions:", error)
      setSessions([])
    } finally {
      setLoading(false)
    }
  }

  const createNewSession = async () => {
    try {
      const token = localStorage.getItem("token")
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: `New Session ${new Date().toLocaleDateString()}`,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        router.push(`/playground/${data.session._id}`)
      }
    } catch (error) {
      console.error("Failed to create session:", error)
    }
  }

  const deleteSession = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation()

    if (!confirm("Are you sure you want to delete this session?")) return

    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`/api/sessions/${sessionId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        setSessions(sessions.filter((s) => s._id !== sessionId))
      }
    } catch (error) {
      console.error("Failed to delete session:", error)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    localStorage.removeItem("hasVisitedDashboard")
    router.push("/")
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-blue-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-purple-600 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your workspace...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <Sparkles className="h-8 w-8 text-purple-600" />
            <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
              ComponentAI
            </h1>
          </div>
          <div className="flex items-center space-x-4">
            <div className="hidden md:flex items-center space-x-2 text-sm text-gray-600">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <span>Welcome, {user?.name}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="hover:bg-red-50 hover:text-red-600">
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Message */}
        {showWelcome &&
          (
            <Card className="mb-8 bg-gradient-to-r from-purple-500 to-blue-500 text-white border-0 relative overflow-hidden">
            
            <CardContent className="p-6 relative z-10">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold mb-2">🎉 Welcome to ComponentAI!</h2>
                  <p className="opacity-90 mb-4">Start building amazing React components with AI assistance. Create your first session to get started.</p>
                  <Button 
                    onClick={createNewSession}
                    className="bg-white text-purple-600 hover:bg-gray-100"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create First Session
                  </Button>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setShowWelcome(false)}
                  className="text-white hover:bg-white/20"
                >
                  ×
                </Button>
              </div>
            </CardContent>
          </Card>
          )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm">Total Sessions</p>
                  <p className="text-3xl font-bold">{sessions.length}</p>
                </div>
                <Code className="h-8 w-8 text-purple-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm">With Code</p>
                  <p className="text-3xl font-bold">{sessions.filter((s) => s.hasCode).length}</p>
                </div>
                <Star className="h-8 w-8 text-blue-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm">This Week</p>
                  <p className="text-3xl font-bold">
                    {
                      sessions.filter((s) => {
                        const oneWeekAgo = new Date()
                        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7)
                        return new Date(s.updatedAt) > oneWeekAgo
                      }).length
                    }
                  </p>
                </div>
                <Clock className="h-8 w-8 text-green-200" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100 text-sm">Messages</p>
                  <p className="text-3xl font-bold">{sessions.reduce((total, s) => total + s.messageCount, 0)}</p>
                </div>
                <Sparkles className="h-8 w-8 text-orange-200" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Controls */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search sessions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white/80 backdrop-blur-sm border-gray-200"
              />
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              variant={filterMode === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterMode("all")}
            >
              All
            </Button>
            <Button
              variant={filterMode === "with-code" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterMode("with-code")}
            >
              With Code
            </Button>
            <Button
              variant={filterMode === "recent" ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterMode("recent")}
            >
              Recent
            </Button>
          </div>

          <div className="flex gap-2">
            <Button variant={viewMode === "grid" ? "default" : "outline"} size="sm" onClick={() => setViewMode("grid")}>
              <Grid className="h-4 w-4" />
            </Button>
            <Button variant={viewMode === "list" ? "default" : "outline"} size="sm" onClick={() => setViewMode("list")}>
              <List className="h-4 w-4" />
            </Button>
          </div>

          <Button
            onClick={createNewSession}
            className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Session
          </Button>
        </div>

        {/* Sessions Grid/List */}
        {filteredSessions.length === 0 ? (
          <Card className="bg-white/80 backdrop-blur-sm border-gray-200">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Code className="h-16 w-16 text-gray-400 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {sessions.length === 0 ? "No sessions yet" : "No sessions found"}
              </h3>
              <p className="text-gray-600 text-center mb-4">
                {sessions.length === 0
                  ? "Create your first session to start building components with AI"
                  : "Try adjusting your search or filter criteria"}
              </p>
              {sessions.length === 0 && (
                <Button onClick={createNewSession} className="bg-gradient-to-r from-purple-600 to-blue-600">
                  <Plus className="h-4 w-4 mr-2" />
                  Create First Session
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className={viewMode === "grid" ? "grid gap-6 md:grid-cols-2 lg:grid-cols-3" : "space-y-4"}>
            {filteredSessions.map((session) => (
              <Card
                key={session._id}
                className={`group cursor-pointer hover:shadow-xl hover:shadow-purple-500/10 transition-all duration-300 transform hover:-translate-y-1 bg-white/80 backdrop-blur-sm border-gray-200 ${
                  viewMode === "list" ? "flex-row" : ""
                }`}
                onClick={() => router.push(`/playground/${session._id}`)}
              >
                <CardHeader className={viewMode === "list" ? "flex-1" : ""}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-lg group-hover:text-purple-600 transition-colors">
                        {session.title}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-1">
                        <span>{session.messageCount} messages</span>
                        {session.hasCode && (
                          <Badge variant="secondary" className="bg-green-100 text-green-700">
                            <Code className="h-3 w-3 mr-1" />
                            Code
                          </Badge>
                        )}
                      </CardDescription>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          // Edit functionality
                        }}
                        className="h-8 w-8 p-0 hover:bg-blue-100 hover:text-blue-600"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => deleteSession(session._id, e)}
                        className="h-8 w-8 p-0 hover:bg-red-100 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className={viewMode === "list" ? "flex items-center" : ""}>
                  <div className="flex items-center text-sm text-gray-500">
                    <Clock className="h-4 w-4 mr-1" />
                    Updated {formatDistanceToNow(new Date(session.updatedAt), { addSuffix: true })}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
