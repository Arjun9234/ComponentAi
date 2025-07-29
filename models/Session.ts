import mongoose, { type Document, Schema } from "mongoose"

export interface IMessage {
  _id?: mongoose.Types.ObjectId
  role: "user" | "assistant"
  content: string
  timestamp: Date
}

export interface ISession extends Document {
  _id: mongoose.Types.ObjectId
  userId: mongoose.Types.ObjectId
  title: string
  messages: IMessage[]
  generatedCode: {
    jsx: string
    css: string
  }
  createdAt: Date
  updatedAt: Date
}

const MessageSchema = new Schema<IMessage>({
  role: {
    type: String,
    enum: ["user", "assistant"],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
})

const SessionSchema = new Schema<ISession>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    messages: [MessageSchema],
    generatedCode: {
      jsx: {
        type: String,
        default: "",
      },
      css: {
        type: String,
        default: "",
      },
    },
  },
  {
    timestamps: true,
  },
)

export default mongoose.models.Session || mongoose.model<ISession>("Session", SessionSchema)
