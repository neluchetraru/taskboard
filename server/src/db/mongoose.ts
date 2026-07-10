import mongoose from 'mongoose'

const mongoUrl = process.env.MONGODB_URL
if (!mongoUrl) {
  throw new Error('MONGODB_URL is not set')
}

mongoose.connect(mongoUrl).catch((error) => {
  console.error('Failed to connect to MongoDB:', error.message)
  process.exit(1)
})
