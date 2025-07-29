"use client"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Target,
  Send,
  MousePointer,
  Code,
  Palette,
  Type,
  Layout,
  Zap,
  CheckCircle,
  AlertCircle,
  Loader2,
} from "lucide-react"

interface TargetElement {
  id: string
  type: string
  selector: string
  description: string
  properties: string[]
}

interface Override {
  id: string
  target: string
  instruction: string
  status: "pending" | "applied" | "failed"
  timestamp: Date
  changes?: string
}

interface ChatDrivenOverridesProps {
  componentCode: string
  onOverrideApplied: (updatedCode: string, override: Override) => void
  onElementSelect: (element: TargetElement) => void
}

export default function ChatDrivenOverrides({
  componentCode,
  onOverrideApplied,
  onElementSelect,
}: ChatDrivenOverridesProps) {
  const [targetElements, setTargetElements] = useState<TargetElement[]>([])
  const [selectedElement, setSelectedElement] = useState<TargetElement | null>(null)
  const [overrideInstruction, setOverrideInstruction] = useState("")
  const [overrides, setOverrides] = useState<Override[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [isTargetMode, setIsTargetMode] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (componentCode) {
      analyzeComponentElements()
    }
  }, [componentCode])

  const analyzeComponentElements = () => {
    const elements: TargetElement[] = []

    // Extract JSX elements
    const jsxElementRegex = /<(\w+)(?:\s+[^>]*)?>/g
    let match
    const elementCounts: { [key: string]: number } = {}

    while ((match = jsxElementRegex.exec(componentCode)) !== null) {
      const elementType = match[1]
      elementCounts[elementType] = (elementCounts[elementType] || 0) + 1

      const elementId = `${elementType}-${elementCounts[elementType]}`

      elements.push({
        id: elementId,
        type: elementType,
        selector: elementType.toLowerCase(),
        description: `${elementType} element ${elementCounts[elementType]}`,
        properties: getElementProperties(elementType),
      })
    }

    // Extract elements with className
    const classNameRegex = /className=["']([^"']+)["']/g
    while ((match = classNameRegex.exec(componentCode)) !== null) {
      const className = match[1]
      const mainClass = className.split(" ")[0]

      elements.push({
        id: `class-${mainClass}`,
        type: "className",
        selector: `.${mainClass}`,
        description: `Element with class "${mainClass}"`,
        properties: ["style", "layout", "color", "typography"],
      })
    }

    // Extract text content
    const textRegex = />([^<>{]+)</g
    let textIndex = 1
    while ((match = textRegex.exec(componentCode)) !== null) {
      const text = match[1].trim()
      if (text && text.length > 2 && !text.includes("{")) {
        elements.push({
          id: `text-${textIndex}`,
          type: "text",
          selector: `text:"${text}"`,
          description: `Text: "${text.substring(0, 30)}${text.length > 30 ? "..." : ""}"`,
          properties: ["content", "typography", "color"],
        })
        textIndex++
      }
    }

    setTargetElements(elements)
  }

  const getElementProperties = (elementType: string): string[] => {
    const commonProps = ["style", "className", "onClick"]

    switch (elementType.toLowerCase()) {
      case "button":
        return [...commonProps, "disabled", "type", "variant", "size"]
      case "input":
        return [...commonProps, "type", "placeholder", "value", "disabled", "required"]
      case "div":
        return [...commonProps, "layout", "background", "border"]
      case "h1":
      case "h2":
      case "h3":
      case "h4":
      case "h5":
      case "h6":
        return [...commonProps, "typography", "color", "alignment"]
      case "p":
        return [...commonProps, "typography", "color", "lineHeight"]
      case "img":
        return [...commonProps, "src", "alt", "width", "height"]
      default:
        return commonProps
    }
  }

  const processOverride = async () => {
    if (!overrideInstruction.trim()) return

    setIsProcessing(true)

    const newOverride: Override = {
      id: `override-${Date.now()}`,
      target: selectedElement ? selectedElement.description : "General",
      instruction: overrideInstruction,
      status: "pending",
      timestamp: new Date(),
    }

    setOverrides((prev) => [newOverride, ...prev])
    setOverrideInstruction("")

    try {
      // Simulate AI processing with more sophisticated logic
      await new Promise((resolve) => setTimeout(resolve, 1500))

      const updatedCode = await applyIntelligentOverride(componentCode, overrideInstruction, selectedElement)

      const completedOverride = {
        ...newOverride,
        status: "applied" as const,
        changes: generateChangeDescription(overrideInstruction, selectedElement),
      }

      setOverrides((prev) => prev.map((o) => (o.id === newOverride.id ? completedOverride : o)))
      onOverrideApplied(updatedCode, completedOverride)
    } catch (error) {
      const failedOverride = {
        ...newOverride,
        status: "failed" as const,
      }
      setOverrides((prev) => prev.map((o) => (o.id === newOverride.id ? failedOverride : o)))
    } finally {
      setIsProcessing(false)
    }
  }

  const applyIntelligentOverride = async (
    code: string,
    instruction: string,
    target: TargetElement | null,
  ): Promise<string> => {
    let updatedCode = code

    // Parse instruction for common patterns
    const lowerInstruction = instruction.toLowerCase()

    // Color changes
    if (
      lowerInstruction.includes("color") ||
      lowerInstruction.includes("blue") ||
      lowerInstruction.includes("red") ||
      lowerInstruction.includes("green")
    ) {
      const colorMatch = lowerInstruction.match(/(red|blue|green|purple|yellow|pink|indigo|gray)-?\d*/)
      if (colorMatch) {
        const newColor = colorMatch[0]
        if (target?.type === "className") {
          updatedCode = updatedCode.replace(/(?:bg-|text-|border-)\w+-\d+/g, `bg-${newColor}-500`)
        }
      }
    }

    // Size changes
    if (lowerInstruction.includes("larger") || lowerInstruction.includes("bigger")) {
      updatedCode = updatedCode.replace(/text-\w+/g, "text-xl")
      updatedCode = updatedCode.replace(/p-\d+/g, "p-6")
    }

    if (lowerInstruction.includes("smaller")) {
      updatedCode = updatedCode.replace(/text-\w+/g, "text-sm")
      updatedCode = updatedCode.replace(/p-\d+/g, "p-2")
    }

    // Text changes
    if (lowerInstruction.includes("change text") || lowerInstruction.includes("update text")) {
      const textMatch = instruction.match(/["']([^"']+)["']/)
      if (textMatch && target?.type === "text") {
        const newText = textMatch[1]
        const originalText = target.selector.replace('text:"', "").replace('"', "")
        updatedCode = updatedCode.replace(originalText, newText)
      }
    }

    // Style changes
    if (lowerInstruction.includes("rounded") || lowerInstruction.includes("border radius")) {
      updatedCode = updatedCode.replace(/rounded-\w+/g, "rounded-lg")
    }

    if (lowerInstruction.includes("shadow")) {
      if (!updatedCode.includes("shadow-")) {
        updatedCode = updatedCode.replace(/className="([^"]*)"/, 'className="$1 shadow-lg"')
      }
    }

    // Layout changes
    if (lowerInstruction.includes("center")) {
      updatedCode = updatedCode.replace(/className="([^"]*)"/, 'className="$1 text-center"')
    }

    if (lowerInstruction.includes("flex") || lowerInstruction.includes("horizontal")) {
      updatedCode = updatedCode.replace(/className="([^"]*)"/, 'className="$1 flex items-center"')
    }

    return updatedCode
  }

  const generateChangeDescription = (instruction: string, target: TargetElement | null): string => {
    const targetDesc = target ? ` to ${target.description}` : ""
    return `Applied "${instruction}"${targetDesc}`
  }

  const handleElementSelect = (element: TargetElement) => {
    setSelectedElement(element)
    onElementSelect(element)
    setIsTargetMode(false)
    inputRef.current?.focus()
  }

  const getStatusIcon = (status: Override["status"]) => {
    switch (status) {
      case "pending":
        return <Loader2 className="h-4 w-4 animate-spin text-yellow-500" />
      case "applied":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "failed":
        return <AlertCircle className="h-4 w-4 text-red-500" />
    }
  }

  const getElementIcon = (type: string) => {
    switch (type) {
      case "button":
      case "input":
        return <MousePointer className="h-4 w-4 text-blue-500" />
      case "text":
        return <Type className="h-4 w-4 text-green-500" />
      case "className":
        return <Palette className="h-4 w-4 text-purple-500" />
      case "div":
        return <Layout className="h-4 w-4 text-orange-500" />
      default:
        return <Code className="h-4 w-4 text-gray-500" />
    }
  }

  const quickActions = [
    { label: "Make it blue", instruction: "change the color to blue" },
    { label: "Add shadow", instruction: "add a shadow effect" },
    { label: "Make larger", instruction: "make it larger" },
    { label: "Center align", instruction: "center align the content" },
    { label: "Round corners", instruction: "make the corners more rounded" },
    { label: "Bold text", instruction: "make the text bold" },
  ]

  return (
    <Card className="h-full bg-white/95 backdrop-blur-sm border shadow-lg">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Target className="h-5 w-5 text-blue-600" />
          Chat-Driven Overrides
          <Badge variant="secondary" className="ml-auto">
            AI Powered
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Target Selection */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Target Element</label>
            <Button
              variant={isTargetMode ? "default" : "outline"}
              size="sm"
              onClick={() => setIsTargetMode(!isTargetMode)}
              className="text-xs"
            >
              <MousePointer className="h-3 w-3 mr-1" />
              {isTargetMode ? "Cancel" : "Select"}
            </Button>
          </div>

          {selectedElement ? (
            <div className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg border border-blue-200">
              {getElementIcon(selectedElement.type)}
              <span className="text-sm font-medium">{selectedElement.description}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedElement(null)}
                className="ml-auto h-6 w-6 p-0"
              >
                ×
              </Button>
            </div>
          ) : (
            <div className="text-sm text-gray-500 p-2 border border-dashed rounded-lg">
              {isTargetMode ? "Click on an element below to target it" : "No element selected (will apply globally)"}
            </div>
          )}
        </div>

        {/* Element List */}
        {isTargetMode && (
          <ScrollArea className="h-32 border rounded-lg">
            <div className="p-2 space-y-1">
              {targetElements.map((element) => (
                <button
                  key={element.id}
                  onClick={() => handleElementSelect(element)}
                  className="w-full flex items-center gap-2 p-2 hover:bg-gray-50 rounded text-left text-sm"
                >
                  {getElementIcon(element.type)}
                  <span className="flex-1">{element.description}</span>
                  <Badge variant="outline" className="text-xs">
                    {element.type}
                  </Badge>
                </button>
              ))}
            </div>
          </ScrollArea>
        )}

        {/* Quick Actions */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Quick Actions</label>
          <div className="grid grid-cols-2 gap-2">
            {quickActions.map((action) => (
              <Button
                key={action.label}
                variant="outline"
                size="sm"
                onClick={() => setOverrideInstruction(action.instruction)}
                className="text-xs justify-start"
              >
                <Zap className="h-3 w-3 mr-1" />
                {action.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Override Input */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Override Instruction</label>
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              value={overrideInstruction}
              onChange={(e) => setOverrideInstruction(e.target.value)}
              placeholder="Describe what you want to change..."
              className="text-sm"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  processOverride()
                }
              }}
            />
            <Button
              onClick={processOverride}
              disabled={!overrideInstruction.trim() || isProcessing}
              size="sm"
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Override History */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Recent Overrides</label>
          <ScrollArea className="h-40 border rounded-lg">
            <div className="p-2 space-y-2">
              {overrides.length === 0 ? (
                <div className="text-sm text-gray-500 text-center py-4">No overrides applied yet</div>
              ) : (
                overrides.map((override) => (
                  <div key={override.id} className="flex items-start gap-2 p-2 bg-gray-50 rounded text-sm">
                    {getStatusIcon(override.status)}
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{override.instruction}</div>
                      <div className="text-xs text-gray-500">
                        {override.target} • {override.timestamp.toLocaleTimeString()}
                      </div>
                      {override.changes && <div className="text-xs text-green-600 mt-1">{override.changes}</div>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Help Text */}
        <div className="text-xs text-gray-500 p-2 bg-gray-50 rounded-lg">
          <strong>Pro tip:</strong> Try instructions like "make the button blue", "add shadow to the card", "change text
          to 'Hello World'", or "make it larger"
        </div>
      </CardContent>
    </Card>
  )
}
