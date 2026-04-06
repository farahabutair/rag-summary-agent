# RAG Summary Agent

A fully grounded document Q&A agent built with Node.js, Groq, and SQLite.

## Features
- Upload PDF, DOCX, and TXT documents
- Semantic search with vector embeddings
- Grounded answers with citations
- 20-question evaluation set
- Session history

## Setup

1. Install dependencies:
   npm install

2. Add your Groq API key to .env:
   GROQ_API_KEY=your_key_here

3. Start the server:
   npm run dev

4. Open http://localhost:3000

## Stack
- Backend: Node.js, Express
- LLM: Groq (llama-3.3-70b-versatile)
- Storage: SQLite via better-sqlite3
- Frontend: Vanilla HTML/CSS/JS