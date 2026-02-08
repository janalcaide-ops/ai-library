require('dotenv').config()

async function testGeminiModelsV1() {
  const apiKey = process.env.GOOGLE_API_KEY
  if (!apiKey) {
    console.error('GOOGLE_API_KEY not set')
    return
  }

  console.log('Testing Gemini API models with v1 endpoint...\n')

  const modelsToTest = [
    'gemini-1.5-pro',
    'gemini-1.5-flash',
    'gemini-2.0-flash',
    'gemini-pro'
  ]

  for (const modelName of modelsToTest) {
    try {
      console.log(`Testing v1: ${modelName}`)
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1/models/${modelName}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: 'test' }] }]
          })
        }
      )
      
      const data = await response.json()
      
      if (response.ok) {
        console.log(`✅ SUCCESS (v1): ${modelName} works!`)
      } else {
        console.log(`❌ ${response.status}: ${data.error?.message || 'Unknown error'}`)
      }
    } catch (err) {
      console.log(`❌ Error: ${err.message}`)
    }
    console.log('')
  }
}

testGeminiModelsV1()
