# AI Library Chatbot Setup Guide

## Overview
The AI Library Chatbot is an intelligent assistant that:
- Accesses your library database in real-time
- Provides information about books, availability, and borrowing
- Answers questions about library policies and procedures
- Makes personalized recommendations
- Integrates with OpenAI GPT-4 or Google Gemini for natural conversations
- Has smart fallback responses when AI APIs are unavailable

## Features

✅ **Real-time Database Integration**: Automatically accesses your library data
✅ **Multiple AI Providers**: Works with OpenAI or Google Gemini (or both for redundancy)
✅ **Smart Fallback**: Provides intelligent responses even without AI API keys
✅ **Natural Conversations**: Understands context and provides helpful library guidance
✅ **Book Search**: Helps users find books by title, author, or topic
✅ **Availability Tracking**: Tells users about book availability and copies
✅ **Appointment Management**: Guides users through reservation and return processes

## Setup Instructions

### Option 1: OpenAI (Recommended)

1. **Get OpenAI API Key**:
   - Visit https://platform.openai.com/api-keys
   - Sign up / Log in to your account
   - Create a new API key
   - Copy your API key

2. **Add to .env file** (in `backend/` directory):
   ```
   OPENAI_API_KEY=sk-your-api-key-here
   ```

3. **Pricing**: OpenAI uses a pay-as-you-go model (~$0.10 per 1,000 tokens for GPT-4o-mini)

### Option 2: Google Gemini (Free Alternative)

1. **Get Google API Key**:
   - Visit https://aistudio.google.com/app/apikey
   - Click "Create API Key"
   - Select your Google Cloud project or create a new one
   - Copy your API key

2. **Add to .env file** (in `backend/` directory):
   ```
   GOOGLE_API_KEY=your-google-api-key-here
   ```

3. **Pricing**: Free tier available with usage limits (1,500 requests/day)

### Option 3: Both (for Redundancy)

Add both API keys to your `.env` file. The system will try OpenAI first, then fall back to Gemini.

```
OPENAI_API_KEY=sk-your-openai-key-here
GOOGLE_API_KEY=your-google-ai-key-here
```

## Using the Chatbot

### Frontend Usage
The chatbot appears as a floating widget in the bottom-right corner of your library application.

**Quick Actions**:
- Click buttons for suggested questions
- Type custom questions about books and library services
- See real-time responses from the AI

**Example Questions**:
- "What books are available?"
- "Is [Book Title] available?"
- "How do I reserve a book?"
- "What are the return policies?"
- "Can you recommend a good science fiction book?"
- "How many copies do we have of [Book Title]?"

### Backend API
The chatbot uses the `/api/chat` endpoint:

```bash
curl -X POST http://localhost:4000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "What books are available?"}'
```

**Response**:
```json
{
  "reply": "We have [X] books in our library including..."
}
```

## Library Data Access

The chatbot has access to:
- **Books**: All titles, authors, and available copies
- **Appointments**: Current reservations
- **Borrowing**: Currently borrowed books
- **Wishlists**: User reading lists

This data is automatically provided to the AI for context-aware responses.

## Troubleshooting

### Chatbot not responding?
1. Check if backend server is running: `npm run dev` (from `backend/` directory)
2. Check browser console for errors (F12)
3. Verify API keys are correctly set in `.env` file
4. Restart the backend server after adding/modifying API keys

### API Key errors?
- Ensure API key is correctly copied (no extra spaces)
- Check API key hasn't expired or been revoked
- Visit the respective API dashboard to verify key status

### Rate Limit Errors?
- If using Gemini free tier, you may hit daily limits (1,500 requests)
- Consider switching to OpenAI or upgrading Gemini plan
- Implement request caching for frequent queries

## Architecture

```
┌─────────────────────────────────────────┐
│  Frontend (ChatbotNLP.jsx)              │
│  - User interface                       │
│  - Message display                      │
│  - Input handling                       │
└──────────────┬──────────────────────────┘
               │
               └─────► /api/chat
                       │
         ┌─────────────┴─────────────┐
         │                           │
      ┌──▼──┐                  ┌────▼─────┐
      │ DB  │  ◄────────────   │ AI Route │
      └─────┘   (library       └────┬─────┘
                 context)            │
                            ┌────────┴──────────┐
                            │                   │
                        ┌───▼────┐         ┌───▼─────┐
                        │ OpenAI │         │ Gemini  │
                        └────────┘         └─────────┘
```

## Performance Notes

- **Response Time**: 1-3 seconds with API (depends on API provider)
- **Fallback Response**: <100ms without API keys
- **Database Context**: Automatically fetched on each request
- **Message History**: Stored locally in component state (not persisted)

## Future Enhancements

Potential improvements:
- [ ] Message history persistence
- [ ] User preference learning
- [ ] Advanced book recommendations based on reading history
- [ ] Multi-language support
- [ ] Voice input/output integration
- [ ] Integration with external book APIs (Goodreads, Open Library)
- [ ] Admin chat analytics dashboard

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review API provider documentation:
   - OpenAI: https://platform.openai.com/docs
   - Google Gemini: https://ai.google.dev/docs
3. Check your `.env` file configuration
4. Enable debug logging in browser console
