import Image from "next/image";
import Head from 'next/head'
import ParseForm from '../components/ParseForm'

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Head>
        <title>AI Appointment Scheduler</title>
      </Head>
      <main className="max-w-4xl mx-auto p-6">
        <h1 className="text-3xl font-semibold mb-2">AI Appointment Scheduler</h1>
        <p className="text-sm text-gray-600 mb-6">Upload text or an image to parse and create appointments.</p>
        <div className="bg-white rounded-lg shadow p-6">
          <ParseForm />
        </div>
      </main>
    </div>
  );
}
