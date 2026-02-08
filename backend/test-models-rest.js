require('dotenv').config()

async function testGeminiAPI() {
  const apiKey = process.env.GOOGLE_API_KEY
  if (!apiKey) {
    console.error('GOOGLE_API_KEY not set')
    return
  }

  console.log('Testing Gemini API models...\n')

  const modelsToTest = [
    'gemini-1.5-pro',
    'gemini-1.5-flash', 
    'gemini-2.0-flash',
    'gemini-pro',
    'gemini-pro-vision'
  ]

  for (const modelName of modelsToTest) {
    try {
      console.log(`Testing: ${modelName}`)
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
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
        console.log(`✅ SUCCESS: ${modelName} works!`)
      } else {
        console.log(`❌ ${response.status}: ${data.error?.message || 'Unknown error'}`)
      }
    } catch (err) {
      console.log(`❌ Error: ${err.message}`)
    }
    console.log('')
  }
}

testGeminiAPI()
