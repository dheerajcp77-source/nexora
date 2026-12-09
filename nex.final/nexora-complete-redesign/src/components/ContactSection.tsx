import {
  CheckCircle2,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  Send,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  buildInstagramUrl,
  buildTelUrl,
  buildWhatsAppUrl,
  validateInquiryInput,
} from '../lib/validation';
import type { ContactInfo, ServiceItem } from '../types/site';

interface ContactSectionProps {
  contact: ContactInfo;
  services: ServiceItem[];
  preselectedService: string;
}

export function ContactSection({
  contact,
  services,
  preselectedService,
}: ContactSectionProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState(
    preselectedService || services[0]?.title || 'Business Website Development'
  );
  const [message, setMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    phone?: string;
    service?: string;
    message?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedInfo, setSubmittedInfo] = useState<{
    name: string;
    service: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (preselectedService) {
      setService(preselectedService);
    }
  }, [preselectedService]);

  const serviceOptions = Array.from(
    new Set([
      ...services.map((s) => s.title),
      ...(preselectedService ? [preselectedService] : []),
    ])
  );

  const whatsappDirectUrl = buildWhatsAppUrl(
    contact.whatsapp || contact.phone,
    `Hello ${contact.businessName}, I would like to inquire about website development services.`
  );
  const telUrl = buildTelUrl(contact.phone);
  const instaUrl = buildInstagramUrl(contact.instagramUrl || contact.instagramHandle);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    const validation = validateInquiryInput({ name, phone, service, message });
    setFieldErrors(validation.errors);
    if (!validation.valid) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, service, message }),
      });
      const data = (await res.json()) as { error?: string; errors?: Record<string, string> };
      if (!res.ok) {
        if (data.errors) setFieldErrors(data.errors);
        setSubmitError(data.error || 'Could not send inquiry. Please try again.');
        return;
      }
      setSubmittedInfo({ name: name.trim(), service, message: message.trim() });
      setName('');
      setPhone('');
      setMessage('');
      setFieldErrors({});
    } catch {
      setSubmitError('Network error while sending your message. Please call or WhatsApp us directly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section
        id="contact"
        className="relative overflow-hidden bg-gradient-to-br from-[#061229] via-[#0B224D] to-[#0A306B] py-16 lg:py-24 text-white"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.22),transparent_50%),radial-gradient(circle_at_bottom_left,rgba(37,99,235,0.28),transparent_55%)]"
        />

        <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Direct Contact Info & Prominent Action Buttons */}
            <div className="lg:col-span-5 space-y-6">
              <p className="text-xs font-bold tracking-[0.16em] text-cyan-300 uppercase">
                Contact Us
              </p>
              <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-tight tracking-tight text-white [text-wrap:balance]">
                {contact.heading}
              </h2>
              <p className="text-base text-blue-100/90 leading-relaxed">
                {contact.subheading}
              </p>

              {/* Prominent Action Buttons */}
              <div className="space-y-3 pt-1">
                <a
                  href={whatsappDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[54px] inline-flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-blue-500 via-blue-600 to-cyan-500 px-6 py-3.5 text-base font-bold text-white shadow-xl shadow-blue-950/50 hover:from-blue-400 hover:to-cyan-400 transition-all"
                >
                  <MessageCircle className="h-5 w-5 shrink-0" />
                  <span>{contact.primaryButtonText || 'CONTACT NOW'} ON WHATSAPP</span>
                </a>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <a
                    href={telUrl}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-blue-400/40 bg-blue-950/50 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-900/60 transition-colors"
                  >
                    <Phone className="h-4 w-4 text-cyan-300 shrink-0" />
                    <span className="tabular-nums">Call {contact.phone}</span>
                  </a>

                  <a
                    href={instaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl border border-blue-400/40 bg-blue-950/50 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-900/60 transition-colors"
                  >
                    <Instagram className="h-4 w-4 text-cyan-300 shrink-0" />
                    <span className="truncate">Instagram</span>
                  </a>
                </div>
              </div>

              {/* Verified Business Details */}
              <div className="rounded-2xl border border-blue-400/25 bg-[#071530]/75 p-6 space-y-4">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-blue-300 uppercase">
                    Business
                  </p>
                  <p className="mt-1 font-display text-base font-bold text-white">
                    {contact.businessName}
                  </p>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-blue-300">Location</p>
                    <p className="text-sm font-medium text-white">{contact.location}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <PhoneCall className="h-5 w-5 text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-blue-300">Phone / WhatsApp</p>
                    <a
                      href={telUrl}
                      className="text-sm font-semibold text-white hover:text-cyan-300 tabular-nums"
                    >
                      {contact.phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Instagram className="h-5 w-5 text-cyan-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs text-blue-300">Instagram</p>
                    <a
                      href={instaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-white hover:text-cyan-300 break-all"
                    >
                      @{contact.instagramHandle}
                    </a>
                  </div>
                </div>

                {contact.email && (
                  <div className="flex items-start gap-3">
                    <Mail className="h-5 w-5 text-cyan-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs text-blue-300">Email</p>
                      <a
                        href={`mailto:${contact.email}`}
                        className="text-sm font-semibold text-white hover:text-cyan-300 break-all"
                      >
                        {contact.email}
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Lead Capture Form */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-blue-200/20 bg-white p-6 sm:p-8 text-slate-900 shadow-2xl">
                <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                  Send a Project Inquiry
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Tell us what you want to build and our team in Koppa will respond quickly.
                </p>

                {submittedInfo ? (
                  <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-6 space-y-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-display text-base font-bold text-emerald-950">
                          Thank you, {submittedInfo.name}!
                        </h4>
                        <p className="mt-1 text-sm text-emerald-800">
                          Your inquiry for <strong>{submittedInfo.service}</strong> has been saved. We will contact you shortly on your phone number.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <a
                        href={buildWhatsAppUrl(
                          contact.whatsapp || contact.phone,
                          `Hello ${contact.businessName}, my name is ${submittedInfo.name}. I am interested in ${submittedInfo.service}. ${submittedInfo.message}`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>Continue on WhatsApp</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setSubmittedInfo(null)}
                        className="min-h-[42px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Send Another Inquiry
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                    {submitError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                      >
                        {submitError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="block text-sm font-semibold text-slate-800 mb-1.5"
                        >
                          Your Name
                        </label>
                        <input
                          id="contact-name"
                          name="name"
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Enter your full name"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                        />
                        {fieldErrors.name && (
                          <p className="mt-1.5 text-xs font-medium text-red-600">
                            {fieldErrors.name}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="contact-phone"
                          className="block text-sm font-semibold text-slate-800 mb-1.5"
                        >
                          Phone / WhatsApp Number
                        </label>
                        <input
                          id="contact-phone"
                          name="phone"
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. 9481033743"
                          className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 tabular-nums"
                        />
                        {fieldErrors.phone && (
                          <p className="mt-1.5 text-xs font-medium text-red-600">
                            {fieldErrors.phone}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-service"
                        className="block text-sm font-semibold text-slate-800 mb-1.5"
                      >
                        Service Interested In
                      </label>
                      <select
                        id="contact-service"
                        name="service"
                        value={service}
                        onChange={(e) => setService(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                      >
                        {serviceOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                        <option value="General Inquiry">General Inquiry</option>
                      </select>
                      {fieldErrors.service && (
                        <p className="mt-1.5 text-xs font-medium text-red-600">
                          {fieldErrors.service}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-message"
                        className="block text-sm font-semibold text-slate-800 mb-1.5"
                      >
                        Project Details / Message
                      </label>
                      <textarea
                        id="contact-message"
                        name="message"
                        rows={4}
                        required
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Tell us about your business, website goals, or timeline..."
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                      />
                      {fieldErrors.message && (
                        <p className="mt-1.5 text-xs font-medium text-red-600">
                          {fieldErrors.message}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-blue-600 to-cyan-500 px-6 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg shadow-blue-600/25 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-60 transition-all"
                    >
                      <Send className="h-4 w-4" />
                      <span>{submitting ? 'Sending Inquiry...' : 'Send Message'}</span>
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Floating WhatsApp Button (Mobile & Desktop) */}
      <a
        href={whatsappDirectUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with NEXORA TECHNOLOGIES KOPPA on WhatsApp"
        title="Chat on WhatsApp"
        className="fixed bottom-5 right-5 z-40 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-xl shadow-blue-950/40 ring-2 ring-white/80 hover:scale-105 hover:from-blue-500 hover:to-cyan-400 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
      >
        <MessageCircle className="h-6 w-6" />
      </a>
    </>
  );
}
