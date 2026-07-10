import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import mongoose, { Model, Types } from 'mongoose'
import validator from 'validator'
import { Task } from './task.js'

export interface IUser {
  _id: Types.ObjectId
  name: string
  email: string
  password: string
  tokens: { token: string }[]
  avatar?: Buffer
  createdAt: Date
  updatedAt: Date
}

export interface IUserMethods {
  generateAuthToken(): Promise<string>
}

interface UserModel extends Model<IUser, {}, IUserMethods> {
  findByCredentials(email: string, password: string): Promise<UserDocument>
}

export type UserDocument = mongoose.HydratedDocument<IUser, IUserMethods>

const userSchema = new mongoose.Schema<IUser, UserModel, IUserMethods>(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      validate(value: string) {
        if (!validator.isEmail(value)) {
          throw new Error('Email is invalid')
        }
      }
    },
    password: {
      type: String,
      required: true,
      minlength: 7,
      trim: true,
      validate(value: string) {
        if (value.toLowerCase().includes('password')) {
          throw new Error('Password cannot contain the word "password"')
        }
      }
    },
    tokens: [
      {
        token: {
          type: String,
          required: true
        }
      }
    ],
    avatar: {
      type: Buffer
    }
  },
  {
    timestamps: true
  }
)

userSchema.virtual('tasks', {
  ref: 'Task',
  localField: '_id',
  foreignField: 'owner'
})

userSchema.method('generateAuthToken', async function generateAuthToken(this: UserDocument) {
  const token = jwt.sign({ _id: this._id.toString() }, process.env.JWT_SECRET as string, {
    expiresIn: '7d'
  })
  this.tokens = this.tokens.concat({ token })
  await this.save()
  return token
})

userSchema.methods.toJSON = function () {
  const userObject = this.toObject()
  delete userObject.password
  delete userObject.tokens
  delete userObject.avatar
  return userObject
}

userSchema.static('findByCredentials', async function findByCredentials(email: string, password: string) {
  const user = await this.findOne({ email })
  if (!user) {
    throw new Error('Unable to login')
  }

  const isMatch = await bcrypt.compare(password, user.password)
  if (!isMatch) {
    throw new Error('Unable to login')
  }

  return user
})

userSchema.pre('save', async function (next) {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 8)
  }
  next()
})

userSchema.pre<UserDocument>('remove', async function (next) {
  await Task.deleteMany({ owner: this._id })
  next()
})

export const User = mongoose.model<IUser, UserModel>('User', userSchema)
