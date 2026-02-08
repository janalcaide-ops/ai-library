require('dotenv').config()
const { GoogleGenerativeAI } = require('@google/generative-ai')

async function listAvailableModels() {
  const geminiKey = process.env.GOOGLE_API_KEY
  if (!geminiKey) {
    console.error('GOOGLE_API_KEY not set')
    return
  }

  try {
    const genAI = new GoogleGenerativeAI(geminiKey)
    const models = await genAI.listModels()
    
    console.log('\n=== Available Models ===')
    for (const model of models.models) {
      console.log(`\nModel: ${model.name}`)
      console.log(`Display Name: ${model.displayName}`)
      if (model.supportedGenerationMethods) {
        console.log(`Supported Methods: ${model.supportedGenerationMethods.join(', ')}`)
      }
    }
  } catch (err) {
    console.error('Error listing models:', err.message)
  }
}

listAvailableModels()
