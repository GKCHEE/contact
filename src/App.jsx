import { useState } from 'react'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from './firebase'
import emailjs from '@emailjs/browser'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { Send, Sparkles, Loader2 } from 'lucide-react'

const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY
const GEMINI_API_KEY = import.meta.env.VITE_GOOGLE_GENERATIVE_AI_API_KEY

function App() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: '',
  })
  const [status, setStatus] = useState({ type: null, text: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPolishing, setIsPolishing] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    setStatus({ type: null, text: '' })
  }

  const polishWithAI = async () => {
    if (!formData.message.trim()) {
      setStatus({ type: 'error', text: 'Please enter a message first.' })
      return
    }

    setIsPolishing(true)
    setStatus({ type: null, text: '' })

    try {
      if (GEMINI_API_KEY) {
        const genAI = new GoogleGenerativeAI(GEMINI_API_KEY)
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' })
        const result = await model.generateContent(
          `Improve this message to be more professional, clear, and polished. Return only the improved text, no explanations:\n\n${formData.message}`
        )
        const response = await result.response
        const polished = response.text().trim()
        setFormData((prev) => ({ ...prev, message: polished }))
        setStatus({ type: 'success', text: 'Message polished!' })
      } else {
        await new Promise((r) => setTimeout(r, 1500))
        const mockPolished =
          formData.message.trim() +
          '\n\n[Polished with AI – please add VITE_GOOGLE_GENERATIVE_AI_API_KEY for real AI enhancement]'
        setFormData((prev) => ({ ...prev, message: mockPolished }))
        setStatus({ type: 'success', text: 'Message polished (mock)!' })
      }
    } catch (err) {
      setStatus({ type: 'error', text: err.message || 'AI polish failed.' })
    } finally {
      setIsPolishing(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setStatus({ type: 'error', text: 'Please fill in all fields.' })
      return
    }

    setIsSubmitting(true)
    setStatus({ type: null, text: '' })

    try {
      await addDoc(collection(db, 'messages'), {
        name: formData.name.trim(),
        email: formData.email.trim(),
        message: formData.message.trim(),
        createdAt: serverTimestamp(),
      })
    } catch (err) {
      setStatus({ type: 'error', text: `Firebase: ${err.message}` })
      setIsSubmitting(false)
      return
    }

    try {
      if (EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY) {
        await emailjs.send(
          EMAILJS_SERVICE_ID,
          EMAILJS_TEMPLATE_ID,
          {
            from_name: formData.name.trim(),
            from_email: formData.email.trim(),
            message: formData.message.trim(),
          },
          { publicKey: EMAILJS_PUBLIC_KEY }
        )
      }
    } catch (err) {
      setStatus({ type: 'error', text: `Email: ${err.message}` })
      setIsSubmitting(false)
      return
    }

    setFormData({ name: '', email: '', message: '' })
    setStatus({ type: 'success', text: 'Message sent successfully!' })
    setIsSubmitting(false)
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg">
        <header className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-slate-800">
            Connect with Chin Cheong Ghee
          </h1>
          <p className="text-slate-600 mt-1 text-sm">
            Send a message and we&apos;ll get back to you soon.
          </p>
        </header>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1">
                Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                placeholder="Your name"
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none transition text-slate-800 placeholder-slate-400"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none transition text-slate-800 placeholder-slate-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="message" className="block text-sm font-medium text-slate-700">
                  Message
                </label>
                <button
                  type="button"
                  onClick={polishWithAI}
                  disabled={isPolishing || !formData.message.trim()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
                >
                  {isPolishing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  AI Polish
                </button>
              </div>
              <textarea
                id="message"
                name="message"
                value={formData.message}
                onChange={handleChange}
                placeholder="Your message..."
                rows={5}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-slate-400 focus:border-slate-400 outline-none transition text-slate-800 placeholder-slate-400 resize-none"
              />
            </div>

            {status.text && (
              <p
                className={`text-sm ${
                  status.type === 'error' ? 'text-red-600' : 'text-emerald-600'
                }`}
              >
                {status.text}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-slate-800 text-white font-medium hover:bg-slate-700 disabled:opacity-60 disabled:cursor-not-allowed transition"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default App
