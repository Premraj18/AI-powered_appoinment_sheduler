"use client"
import React, { useState, ChangeEvent } from 'react'
import axios from 'axios'

type ParseResult = {
  raw_text: string
  ocr_confidence: number
  entities: { date_phrase?: string; time_phrase?: string; department?: string }
  entities_confidence: number
  normalized?: { date?: string; time?: string; tz?: string; datetime_iso?: string }
  normalization_confidence?: number
  status: string
  suggestions?: string[]
}

export default function ParseForm() {
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<ParseResult | null>(null)
  const [loading, setLoading] = useState(false)

  const apiBase = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:4000'

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) setFile(e.target.files[0])
    else setFile(null)
  }

  const handleParse = async () => {
    setLoading(true)
    try {
      const form = new FormData()
      if (file) form.append('image', file)
      else form.append('text', text)

      const res = await axios.post(`${apiBase}/api/parse`, form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setResult(res.data)
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.error || err.message || 'Parse failed')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!result) return
    try {
      const res = await axios.post(`${apiBase}/api/appointments`, result)
      alert('Saved: ' + JSON.stringify(res.data))
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.error || err.message || 'Save failed')
    }
  }

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type request here (e.g., 'Book dentist next Friday at 3pm')"
          className="w-full h-36 p-3 border rounded-md focus:outline-none"
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Or upload an image</label>
          <input type="file" accept="image/*" onChange={handleFileChange} className='cursor-pointer bg-slate-100 p-2 rounded-2xl' />
          {file && <div className="mt-2 text-sm text-gray-600">{file.name}</div>}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          onClick={handleParse}
          disabled={loading}
          className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-60"
        >
          {loading ? 'Parsing...' : 'Parse'}
        </button>
        {result && (
          <button onClick={handleSave} className="ml-3 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">Confirm & Save</button>
        )}
      </div>

      {result && (
        <div className="mt-6 p-4 border rounded bg-gray-50">
          <h3 className="font-medium mb-2">Parse Result</h3>
          <pre className="whitespace-pre-wrap text-sm">{JSON.stringify(result, null, 2)}</pre>

          {result.status === 'needs_clarification' && (
            <div className="mt-3">
              <strong>Suggestions:</strong>
              <ul className="list-disc ml-6 mt-2 text-sm">
                {(result.suggestions || []).map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}