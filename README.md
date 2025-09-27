# AI-Powered Appointment Scheduler (MERN + Next.js + Tailwind)

This project is a full-stack **AI-powered Appointment Scheduler** that accepts natural language or scanned notes/emails as input, extracts entities (date, time, department), normalizes them, and produces structured appointment JSON. The backend is built with **MERN stack + OpenAI integration**, while the frontend is built with **Next.js (TypeScript) + TailwindCSS**.

---

## 📂 Project Structure

```
project/
├── backend/                # Node.js + Express + MongoDB backend
│   ├── index.js             # Main entry point
│   ├── config/db.js         # MongoDB connection
│   ├── models/              # Mongoose models (Appointment)
│   ├── routes/              # API routes
│   ├── controllers/         # Business logic
│   ├── utils/               # OCR, entity extraction, normalization, LLM
│   ├── middleware/          # Multer upload handling
│   ├── uploads/             # Uploaded images (if disk storage is used)
│   ├── .env.example         # Backend environment variables
│   └── package.json
│
└── frontend-next-ts/       # Next.js (TypeScript) + Tailwind frontend
    ├── pages/               # Next.js pages
    ├── components/          # React components (ParseForm, etc.)
    ├── styles/              # Tailwind global styles
    ├── public/              # Static assets
    ├── .env.example         # Frontend environment variables
    └── package.json
```

---

## ⚙️ Backend Setup (MERN)

### 1. Install dependencies
```bash
cd backend
npm install
```

### 2. Configure environment variables
Copy `.env.example` → `.env` and edit:
```env
MONGO_URI=mongodb://localhost:27017/appointments
PORT=4000
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-3.5-turbo
USE_LLM=true
```

### 3. Run backend
```bash
npm run dev   # uses nodemon
```
Backend runs at `http://localhost:4000`.

### 4. Backend endpoints
- `POST /api/parse`
  - Accepts `text` (JSON) or `image` (form-data)
  - Runs OCR → Entity Extraction → Normalization → Returns structured JSON
- `POST /api/appointments`
  - Save parsed appointment to MongoDB
- `GET /api/appointments`
  - Fetch last 100 saved appointments

### 5. Backend Features
- **OCR**: via [tesseract.js]
- **Entity Extraction**: via chrono-node + fuzzy matching + optional LLM (OpenAI)
- **Normalization**: converts phrases to ISO datetime (Asia/Kolkata)
- **Guardrails**: returns `needs_clarification` if confidence is low
- **Database**: MongoDB with Mongoose

---

## 💻 Frontend Setup (Next.js + Tailwind)

### 1. Install dependencies
```bash
cd frontend-next-ts
npm install
```

### 2. Configure environment variables
Copy `.env.example` → `.env`:
```env
NEXT_PUBLIC_API_BASE=http://localhost:4000
```

### 3. Run frontend
```bash
npm run dev
```
Frontend runs at `http://localhost:3000`.

### 4. Features
- Enter text request or upload an image
- Calls `/api/parse` → displays structured result with confidence + suggestions
- Confirm & Save → posts to `/api/appointments`
- TailwindCSS styling for responsive UI

---

## 🚀 AI Integration (OpenAI)
- Integrated via official OpenAI Node.js SDK (`openai` npm package)
- Used for entity extraction fallback or full replacement
- Configurable via `.env`:
  - `USE_LLM=true` → enable LLM extraction
  - `OPENAI_MODEL=gpt-3.5-turbo` (default, change if you have GPT-4 access)

> ⚠️ If quota is exceeded (`insufficient_quota`), set `USE_LLM=false` to continue using rule-based extraction.

---

## 🧪 Testing with Postman / curl

### Parse typed text
```bash
curl -X POST http://localhost:4000/api/parse \
  -H "Content-Type: application/json" \
  -d '{"text":"Book dentist next Friday at 3pm"}'
```

### Parse image
```bash
curl -X POST http://localhost:4000/api/parse \
  -F "image=@/path/to/note.png"
```

### Save appointment
```bash
curl -X POST http://localhost:4000/api/appointments \
  -H "Content-Type: application/json" \
  -d @appointment.json
```

### List appointments
```bash
curl http://localhost:4000/api/appointments
```

---

## 🛡️ Guardrails & Exit Conditions
If ambiguity detected (low confidence):
```json
{
  "status": "needs_clarification",
  "message": "Ambiguous date/time or department"
}
```

---

## 📌 Future Improvements
- Editable entity fields in frontend before saving
- Better OCR preprocessing (sharp/jimp)
- Docker Compose for fullstack setup
- CI/CD deployment pipeline

---

## 📜 License
MIT
