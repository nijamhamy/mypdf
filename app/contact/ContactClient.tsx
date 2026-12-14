'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import { Mail, Send, MapPin, CheckCircle2, Loader2, ShieldCheck, Clock } from 'lucide-react';

export default function ContactClient({ children, bottomContent }: { children?: ReactNode; bottomContent?: ReactNode }) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [subject, setSubject] = useState('General Question');
    const [message, setMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !email.trim() || !message.trim()) return;

        setIsSubmitting(true);
        const mailSubject = encodeURIComponent(`[MyPDF.site - ${subject}] Message from ${name}`);
        const mailBody = encodeURIComponent(`Name: ${name}\nEmail: ${email}\nTopic: ${subject}\n\nMessage:\n${message}`);
        window.location.href = `mailto:mypdfayan@gmail.com?subject=${mailSubject}&body=${mailBody}`;

        setTimeout(() => {
            setIsSubmitting(false);
            setSubmitted(true);
            setName('');
            setEmail('');
            setMessage('');
        }, 600);
    };

    return (
        <main className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-5xl mx-auto space-y-12">
                {children}

                <header className="text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl mb-4 shadow-sm">
                        <Mail className="w-8 h-8" aria-hidden="true" />
                    </div>
                    <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight mb-3">
                        Contact MyPDF.site Support
                    </h1>
                    <p className="text-lg text-gray-700 max-w-2xl mx-auto leading-relaxed">
                        Have questions, bug reports, feature suggestions, or privacy inquiries about MyPDF.site? Reach out directly and we will respond within 24–48 hours.
                    </p>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <aside className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm space-y-6 md:col-span-1">
                        <h2 className="text-xl font-bold text-gray-900">Contact Information</h2>
                        <p className="text-sm text-gray-600 leading-relaxed">
                            Send us an email directly or fill out the message form to open your email client with pre-filled details.
                        </p>

                        <div className="space-y-4 pt-4 border-t border-gray-100">
                            <div className="flex items-start gap-4">
                                <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
                                    <Mail className="w-5 h-5" aria-hidden="true" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Direct Email</p>
                                    <a href="mailto:mypdfayan@gmail.com" className="text-sm font-medium text-blue-700 hover:underline break-all">
                                        mypdfayan@gmail.com
                                    </a>
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <div className="w-10 h-10 bg-green-50 text-green-600 rounded-xl flex items-center justify-center shrink-0">
                                    <Clock className="w-5 h-5" aria-hidden="true" />
                                </div>
                                <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Response Time</p>
                                    <p className="text-sm font-medium text-gray-700">Within 24–48 hours</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shrink-0">
                                    <MapPin className="w-5 h-5" aria-hidden="true" />
                                </div>
                                <div>
                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Service</p>
                                    <p className="text-sm font-medium text-gray-700">Browser-Based PDF Utility Platform</p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-950 leading-relaxed">
                            <div className="flex items-start gap-2">
                                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                                <p>
                                    <strong>Privacy reminder:</strong> Never attach confidential PDFs, passwords, or ID documents when contacting support.
                                </p>
                            </div>
                        </div>
                    </aside>

                    <div className="bg-white p-8 sm:p-10 rounded-3xl border border-gray-200 shadow-sm md:col-span-2">
                        {submitted ? (
                            <div className="py-12 text-center space-y-4">
                                <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 text-green-600 rounded-full">
                                    <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
                                </div>
                                <h2 className="text-2xl font-bold text-gray-900">Email Draft Opened</h2>
                                <p className="text-gray-700 max-w-md mx-auto text-sm leading-relaxed">
                                    Your default email app has been opened to send your message to <strong>mypdfayan@gmail.com</strong>. If it did not open automatically, please email us directly.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setSubmitted(false)}
                                    className="mt-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2.5 px-6 rounded-xl transition-all shadow-md"
                                >
                                    Write Another Message
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <h2 className="text-2xl font-bold text-gray-900 mb-2">Send us a Message</h2>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    <div>
                                        <label htmlFor="contact-name" className="block text-sm font-medium text-gray-700 mb-2">Your Name</label>
                                        <input
                                            id="contact-name"
                                            type="text"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="Your name"
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="contact-email" className="block text-sm font-medium text-gray-700 mb-2">Your Email</label>
                                        <input
                                            id="contact-email"
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="you@example.com"
                                            required
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="contact-topic" className="block text-sm font-medium text-gray-700 mb-2">Topic</label>
                                    <select
                                        id="contact-topic"
                                        value={subject}
                                        onChange={(e) => setSubject(e.target.value)}
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"
                                    >
                                        <option value="General Question">General Question</option>
                                        <option value="Report a Tool Bug">Report a Tool Bug</option>
                                        <option value="Feature Suggestion">Feature Suggestion</option>
                                        <option value="Privacy or Legal Inquiry">Privacy or Legal Inquiry</option>
                                    </select>
                                </div>

                                <div>
                                    <label htmlFor="contact-message" className="block text-sm font-medium text-gray-700 mb-2">Message</label>
                                    <textarea
                                        id="contact-message"
                                        rows={5}
                                        value={message}
                                        onChange={(e) => setMessage(e.target.value)}
                                        placeholder="Describe your question, browser type, or issue..."
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm resize-none"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                                            <span>Preparing Email...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Send className="w-5 h-5" aria-hidden="true" />
                                            <span>Send Message</span>
                                        </>
                                    )}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
                {bottomContent}
            </div>
        </main>
    );
}