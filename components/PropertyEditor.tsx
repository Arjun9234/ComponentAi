"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Settings,
  Palette,
  Type,
  Layout,
  MousePointer,
  Code2,
  Wand2,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
} from "lucide-react"

interface ComponentProperty {
  id: string
  name: string
  type: "text" | "number" | "color" | "boolean" | "select" | "textarea"
  value: any
  options?: string[]
  category: "style" | "content" | "behavior" | "layout"
  description?: string
  cssProperty?: string
  jsxAttribute?: string
}

interface PropertyEditorProps {
  componentCode: string
  onPropertyChange: (properties: ComponentProperty[]) => void
  onApplyChanges: (updatedCode: string) => void
}

export default function PropertyEditor({ componentCode, onPropertyChange, onApplyChanges }: PropertyEditorProps) {
  const [properties, setProperties] = useState<ComponentProperty[]>([])
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(["style", "content"]))
  const [isVisible, setIsVisible] = useState(true)
  const [activeTab, setActiveTab] = useState("visual")

  useEffect(() => {
    if (componentCode) {
      extractProperties(componentCode)
    }
  }, [componentCode])

  const extractProperties = (code: string) => {
    const extractedProps: ComponentProperty[] = []

    // Extract text content
    const textMatches = code.match(/(['"`])((?:(?!\1)[^\\]|\\.)*)(\1)/g)
    if (textMatches) {
      textMatches.forEach((match, index) => {
        const cleanText = match.slice(1, -1)
        if (cleanText.length > 2 && !cleanText.includes("className") && !cleanText.includes("src")) {
          extractedProps.push({
            id: `text-${index}`,
            name: `Text Content ${index + 1}`,
            type: "text",
            value: cleanText,
            category: "content",
            description: "Editable text content",
            jsxAttribute: "children",
          })
        }
      })
    }

    // Extract colors from className or style
    const colorClasses = code.match(/(?:bg-|text-|border-)(?:red|blue|green|purple|yellow|pink|indigo|gray)-\d+/g)
    if (colorClasses) {
      const uniqueColors = Array.from(new Set(colorClasses))
      uniqueColors.forEach((colorClass, index) => {
        const colorValue = convertTailwindToHex(colorClass)
        extractedProps.push({
          id: `color-${index}`,
          name: `Color ${index + 1}`,
          type: "color",
          value: colorValue,
          category: "style",
          description: `Color from ${colorClass}`,
          cssProperty: colorClass.includes("bg-")
            ? "backgroundColor"
            : colorClass.includes("text-")
              ? "color"
              : "borderColor",
        })
      })
    }

    // Extract common style properties
    const sizeMatches = code.match(/(?:w-|h-|p-|m-|text-)\w+/g)
    if (sizeMatches) {
      const uniqueSizes = Array.from(new Set(sizeMatches))
      uniqueSizes.slice(0, 5).forEach((sizeClass, index) => {
        extractedProps.push({
          id: `size-${index}`,
          name: getSizePropertyName(sizeClass),
          type: "select",
          value: sizeClass,
          options: getSizeOptions(sizeClass),
          category: "layout",
          description: `Size property: ${sizeClass}`,
          cssProperty: getSizeCSSProperty(sizeClass),
        })
      })
    }

    // Extract boolean properties (like disabled, hidden, etc.)
    const booleanProps = ["disabled", "hidden", "required", "readOnly"]
    booleanProps.forEach((prop) => {
      if (code.includes(prop)) {
        extractedProps.push({
          id: `bool-${prop}`,
          name: prop.charAt(0).toUpperCase() + prop.slice(1),
          type: "boolean",
          value: true,
          category: "behavior",
          description: `Toggle ${prop} state`,
          jsxAttribute: prop,
        })
      }
    })

    // Add some common customizable properties
    extractedProps.push(
      {
        id: "border-radius",
        name: "Border Radius",
        type: "select",
        value: "rounded-md",
        options: ["rounded-none", "rounded-sm", "rounded-md", "rounded-lg", "rounded-xl", "rounded-full"],
        category: "style",
        description: "Component border radius",
        cssProperty: "borderRadius",
      },
      {
        id: "shadow",
        name: "Shadow",
        type: "select",
        value: "shadow-md",
        options: ["shadow-none", "shadow-sm", "shadow-md", "shadow-lg", "shadow-xl", "shadow-2xl"],
        category: "style",
        description: "Component shadow",
        cssProperty: "boxShadow",
      },
    )

    setProperties(extractedProps)
    onPropertyChange(extractedProps)
  }

  const convertTailwindToHex = (tailwindClass: string): string => {
    const colorMap: { [key: string]: string } = {
      "red-500": "#ef4444",
      "blue-500": "#3b82f6",
      "green-500": "#10b981",
      "purple-500": "#8b5cf6",
      "yellow-500": "#eab308",
      "pink-500": "#ec4899",
      "indigo-500": "#6366f1",
      "gray-500": "#6b7280",
    }

    const colorKey = tailwindClass.replace(/^(bg-|text-|border-)/, "")
    return colorMap[colorKey] || "#3b82f6"
  }

  const getSizePropertyName = (sizeClass: string): string => {
    if (sizeClass.startsWith("w-")) return "Width"
    if (sizeClass.startsWith("h-")) return "Height"
    if (sizeClass.startsWith("p-")) return "Padding"
    if (sizeClass.startsWith("m-")) return "Margin"
    if (sizeClass.startsWith("text-")) return "Text Size"
    return "Size"
  }

  const getSizeOptions = (sizeClass: string): string[] => {
    if (sizeClass.startsWith("w-") || sizeClass.startsWith("h-")) {
      return ["auto", "4", "8", "12", "16", "20", "24", "32", "40", "48", "64", "full"]
    }
    if (sizeClass.startsWith("p-") || sizeClass.startsWith("m-")) {
      return ["0", "1", "2", "3", "4", "5", "6", "8", "10", "12"]
    }
    if (sizeClass.startsWith("text-")) {
      return ["text-xs", "text-sm", "text-base", "text-lg", "text-xl", "text-2xl", "text-3xl"]
    }
    return []
  }

  const getSizeCSSProperty = (sizeClass: string): string => {
    if (sizeClass.startsWith("w-")) return "width"
    if (sizeClass.startsWith("h-")) return "height"
    if (sizeClass.startsWith("p-")) return "padding"
    if (sizeClass.startsWith("m-")) return "margin"
    if (sizeClass.startsWith("text-")) return "fontSize"
    return "size"
  }

  const updateProperty = (id: string, newValue: any) => {
    const updatedProperties = properties.map((prop) => (prop.id === id ? { ...prop, value: newValue } : prop))
    setProperties(updatedProperties)
    onPropertyChange(updatedProperties)
  }

  const applyChanges = () => {
    let updatedCode = componentCode

    // Apply text changes
    properties.forEach((prop) => {
      if (prop.type === "text" && prop.jsxAttribute === "children") {
        // This is a simplified approach - in a real implementation,
        // you'd need more sophisticated AST parsing
        const originalTexts = componentCode.match(/(['"`])((?:(?!\1)[^\\]|\\.)*)(\1)/g) || []
        originalTexts.forEach((originalText, index) => {
          if (prop.id === `text-${index}`) {
            const cleanOriginal = originalText.slice(1, -1)
            updatedCode = updatedCode.replace(originalText, `"${prop.value}"`)
          }
        })
      }
    })

    // Apply style changes
    properties.forEach((prop) => {
      if (prop.category === "style" && prop.cssProperty) {
        // Replace Tailwind classes
        if (prop.type === "select") {
          const classPattern = new RegExp(
            `\\b${
              prop.cssProperty.includes("border")
                ? "rounded-\\w+"
                : prop.cssProperty.includes("shadow")
                  ? "shadow-\\w+"
                  : "\\w+-\\w+"
            }\\b`,
            "g",
          )
          updatedCode = updatedCode.replace(classPattern, prop.value)
        }
      }
    })

    onApplyChanges(updatedCode)
  }

  const toggleCategory = (category: string) => {
    const newExpanded = new Set(expandedCategories)
    if (newExpanded.has(category)) {
      newExpanded.delete(category)
    } else {
      newExpanded.add(category)
    }
    setExpandedCategories(newExpanded)
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "style":
        return <Palette className="h-4 w-4" />
      case "content":
        return <Type className="h-4 w-4" />
      case "layout":
        return <Layout className="h-4 w-4" />
      case "behavior":
        return <MousePointer className="h-4 w-4" />
      default:
        return <Settings className="h-4 w-4" />
    }
  }

  const renderPropertyInput = (property: ComponentProperty) => {
    switch (property.type) {
      case "text":
        return (
          <Input
            value={property.value}
            onChange={(e) => updateProperty(property.id, e.target.value)}
            placeholder={property.description}
            className="text-sm"
          />
        )

      case "textarea":
        return (
          <Textarea
            value={property.value}
            onChange={(e) => updateProperty(property.id, e.target.value)}
            placeholder={property.description}
            className="text-sm min-h-[60px]"
          />
        )

      case "number":
        return (
          <Input
            type="number"
            value={property.value}
            onChange={(e) => updateProperty(property.id, Number.parseInt(e.target.value))}
            className="text-sm"
          />
        )

      case "color":
        return (
          <div className="flex gap-2">
            <Input
              type="color"
              value={property.value}
              onChange={(e) => updateProperty(property.id, e.target.value)}
              className="w-12 h-8 p-1 border rounded"
            />
            <Input
              value={property.value}
              onChange={(e) => updateProperty(property.id, e.target.value)}
              className="text-sm flex-1"
            />
          </div>
        )

      case "boolean":
        return (
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={property.value}
              onChange={(e) => updateProperty(property.id, e.target.checked)}
              className="rounded border-gray-300"
            />
            <span className="text-sm text-gray-600">{property.value ? "Enabled" : "Disabled"}</span>
          </div>
        )

      case "select":
        return (
          <select
            value={property.value}
            onChange={(e) => updateProperty(property.id, e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-md text-sm bg-white"
          >
            {property.options?.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        )

      default:
        return null
    }
  }

  const groupedProperties = properties.reduce(
    (acc, prop) => {
      if (!acc[prop.category]) {
        acc[prop.category] = []
      }
      acc[prop.category].push(prop)
      return acc
    },
    {} as Record<string, ComponentProperty[]>,
  )

  if (!isVisible) {
    return (
      <Button
        onClick={() => setIsVisible(true)}
        className="fixed right-4 top-1/2 transform -translate-y-1/2 z-50 bg-purple-600 hover:bg-purple-700 text-white p-2 rounded-l-lg shadow-lg"
      >
        <Settings className="h-4 w-4" />
      </Button>
    )
  }

  return (
    <Card className="fixed right-4 top-20 bottom-4 w-80 z-40 bg-white/95 backdrop-blur-sm border shadow-2xl">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Settings className="h-5 w-5 text-purple-600" />
            Property Editor
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={() => setIsVisible(false)} className="h-8 w-8 p-0">
            <EyeOff className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full">
          <TabsList className="grid w-full grid-cols-2 mx-4 mb-4">
            <TabsTrigger value="visual" className="text-xs">
              <Eye className="h-3 w-3 mr-1" />
              Visual
            </TabsTrigger>
            <TabsTrigger value="code" className="text-xs">
              <Code2 className="h-3 w-3 mr-1" />
              Advanced
            </TabsTrigger>
          </TabsList>

          <TabsContent value="visual" className="mt-0">
            <ScrollArea className="h-[calc(100vh-200px)] px-4">
              <div className="space-y-4">
                {Object.entries(groupedProperties).map(([category, props]) => (
                  <div key={category} className="border rounded-lg">
                    <button
                      onClick={() => toggleCategory(category)}
                      className="w-full flex items-center justify-between p-3 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        {getCategoryIcon(category)}
                        <span className="font-medium capitalize">{category}</span>
                        <Badge variant="secondary" className="text-xs">
                          {props.length}
                        </Badge>
                      </div>
                      {expandedCategories.has(category) ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </button>

                    {expandedCategories.has(category) && (
                      <div className="p-3 pt-0 space-y-3 border-t">
                        {props.map((property) => (
                          <div key={property.id} className="space-y-1">
                            <Label className="text-xs font-medium text-gray-700">{property.name}</Label>
                            {renderPropertyInput(property)}
                            {property.description && <p className="text-xs text-gray-500">{property.description}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="code" className="mt-0">
            <ScrollArea className="h-[calc(100vh-200px)] px-4">
              <div className="space-y-4">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-sm mb-2">Custom CSS</h4>
                  <Textarea placeholder="Add custom CSS styles..." className="text-xs font-mono" rows={6} />
                </div>

                <div className="p-3 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-sm mb-2">Custom Props</h4>
                  <Textarea placeholder="Add custom component props..." className="text-xs font-mono" rows={4} />
                </div>

                <div className="p-3 bg-gray-50 rounded-lg">
                  <h4 className="font-medium text-sm mb-2">Event Handlers</h4>
                  <div className="space-y-2">
                    <Input placeholder="onClick handler" className="text-xs" />
                    <Input placeholder="onChange handler" className="text-xs" />
                    <Input placeholder="onSubmit handler" className="text-xs" />
                  </div>
                </div>
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>

        <div className="p-4 border-t bg-gray-50">
          <Button
            onClick={applyChanges}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
          >
            <Wand2 className="h-4 w-4 mr-2" />
            Apply Changes
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
