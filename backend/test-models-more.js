require('dotenv').config()

async function testMoreModels() {
  const apiKey = process.env.GOOGLE_API_KEY
  if (!apiKey) {
    console.error('GOOGLE_API_KEY not set')
    return
  }

  console.log('Testing additional model variations...\n')

  const modelsToTest = [
    { name: 'gemini-2.0-flash-exp', api: 'v1beta' },
    { name: 'gemini-2.5-pro', api: 'v1beta' },
    { name: 'gemini-2.5-flash', api: 'v1beta' },
    { name: 'gemini-exp-1121', api: 'v1beta' },
    { name: 'models/gemini-2.0-flash', api: 'v1beta' },
    { name: 'gemini-pro-unlimited', api: 'v1beta' }
  ]

  for (const {name, api} of modelsToTest) {
    try {
      console.log(`Testing ${api}: ${name}`)
      const response = await fetch(
        `https://generativelanguage.googleapis.com/${api}/models/${name}:generateContent?key=${apiKey}`,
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
        console.log(`✅ SUCCESS: ${name} works!`)
      } else if (response.status === 429) {
        console.log(`⚠️  429 (Quota): Model exists but quota exceeded - ${name}`)
      } else {
        console.log(`❌ ${response.status}: ${data.error?.message?.split('\n')[0] || 'Unknown error'}`)
      }
    } catch (err) {
      console.log(`❌ Error: ${err.message}`)
    }
    console.log('')
  }
}

testMoreModels()
