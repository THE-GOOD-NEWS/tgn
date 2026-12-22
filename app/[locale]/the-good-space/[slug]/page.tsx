"use client";

import { useEffect, useState, use, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { CldUploadWidget, CldImage } from "next-cloudinary";
import { toast } from "sonner"; // Using sonner for toasts as found in package.json
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ChevronLeft, ChevronRight, X, Maximize2, Copy, Check, CreditCard, Landmark, AlertCircle } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";

interface Session {
  _id?: string;
  title: string;
  sessionStartDate: string;
  startTime?: string;
  duration?: number;
  includes?: string[];
  description?: string;
}

interface Workshop {
  _id: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  startDate: string;
  endDate: string;
  images: string[];
  slots: number;
  attendance: any[];
  pendingRequests?: number;
  availableSessions?: Session[];
  location?: {
    altText: string;
    link: string;
    moreDescription?: string;
  };
  visits: number;
  instructors?: string[];
  status?: string;
}

export default function WorkshopDetailsPage({
  params,
}: {
  params: Promise<{ locale?: string; slug: string }>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale = "en", slug } = use(params);
  const [workshop, setWorkshop] = useState<Workshop | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"kashier" | "instapay">("kashier");
  const paymentError = searchParams.get("payment") === "failed" ? searchParams.get("reason") || "Payment was not completed." : null;
  const iban = "EG420010013400000100070320082";
  const isComingSoon = workshop?.status === "coming soon";
  const isAvailable = workshop ? (workshop.slots > (workshop.attendance?.length || 0) + (workshop.pendingRequests || 0)) && !isComingSoon : true;
  const isFree = workshop?.price === 0;

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    const parts = [];
    if (hours > 0) parts.push(`${hours} hour${hours > 1 ? 's' : ''}`);
    if (remainingMinutes > 0) parts.push(`${remainingMinutes} minute${remainingMinutes > 1 ? 's' : ''}`);

    return parts.join(" ");
  };

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    age: "",
    areaOfResidence: "Nasr City",
    howDidYouKnow: "TGN",
    instapayImage: "",
    notes: "",
  });

  const visitedRef = useRef(false);

  useEffect(() => {
    if (visitedRef.current) return;
    visitedRef.current = true;

    async function recordVisit() {
      try {
        await fetch(`/api/workshops/${slug}`, { method: "PATCH" });
      } catch (err) {
        console.error("Error recording visit:", err);
      }
    }
    recordVisit();
  }, [slug]);

  const handleCopyIBAN = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText("100070320082");
      setCopied(true);
      toast.success("Account Number copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const nextImage = () => {
    if (workshop && workshop.images) {
      setSelectedImageIndex((prev) =>
        prev === workshop.images.length - 1 ? 0 : (prev || 0) + 1
      );
    }
  };

  const prevImage = () => {
    if (workshop && workshop.images) {
      setSelectedImageIndex((prev) =>
        prev === 0 ? workshop.images.length - 1 : (prev || 0) - 1
      );
    }
  };

  useEffect(() => {
    async function fetchWorkshop() {
      try {
        const res = await fetch(`/api/workshops/${slug}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setWorkshop(data.data);
          } else {
            router.push("/en/the-good-space");
          }
        } else {
          router.push("/en/the-good-space");
        }
      } catch (err) {
        console.error("Error fetching workshop:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchWorkshop();
  }, [slug, router]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isOnlinePayment = !isFree && isAvailable && !isComingSoon && paymentMethod === "kashier";
    const needsInstapay = !isFree && isAvailable && !isComingSoon && paymentMethod === "instapay";

    if (
      !formData.name ||
      !formData.email ||
      !formData.phone ||
      !formData.age ||
      !formData.areaOfResidence ||
      !formData.notes ||
      (needsInstapay && !formData.instapayImage)
    ) {
      toast.error(
        needsInstapay
          ? "Please fill all fields and upload the instapay receipt."
          : "Please fill all required fields."
      );
      return;
    }

    setSubmitting(true);
    try {
      if (isOnlinePayment) {
        const res = await fetch("/api/payments/kashier/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug,
            name: formData.name,
            email: formData.email,
            phone: formData.phone,
            age: formData.age,
            areaOfResidence: formData.areaOfResidence,
            howDidYouKnow: formData.howDidYouKnow,
            notes: formData.notes,
            locale,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success && data.sessionUrl) {
          toast.success("Redirecting to secure Kashier checkout...");
          window.location.href = data.sessionUrl;
          return;
        } else {
          toast.error(data.message || "Failed to start online payment.");
          setSubmitting(false);
          return;
        }
      }

      const res = await fetch(`/api/workshops/${slug}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          type: isAvailable && !isComingSoon ? "available" : "waitlist",
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const successMessage = isComingSoon
          ? "Your request has been submitted and we will notify you when it's available"
          : isAvailable
            ? isFree
              ? "Registration submitted successfully! It is pending admin review."
              : "Booking request submitted successfully! We will review it shortly."
            : "Waiting list request submitted successfully! We will notify you if a slot becomes available.";
        toast.success(successMessage);
        router.push(`/${locale}/the-good-space/success?type=${isComingSoon ? "coming soon" : !isAvailable ? "waitlist" : isFree ? "free" : "booking"}`);
      } else {
        toast.error(data.message || "Failed to submit request. Please try again.");
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred during submission.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!workshop) return null;

  return (
    <div className="theme-good-space px-6 md:px-10 bg-background lg:px-16 pt-28 md:pt-40 pb-20 font-english min-h-screen text-foreground">
      <div className="max-w-6xl mx-auto grid grid-cols-1 min-h-screen lg:grid-cols-2 gap-12">
        {/* Workshop Details Section */}
        <div>
          <h1 className="text-4xl md:text-5xl font-bold font-english-heading text-primary mb-2">
            {workshop.title}
          </h1>
          {workshop.instructors && workshop.instructors.length > 0 && (
            <p className="text-gray-500 font-bold flex items-center gap-2 mb-2">
              <span className="text-sm uppercase tracking-widest opacity-60">With</span>
              <span className="text-lg">{workshop.instructors.join(" & ")}</span>
            </p>
          )}
          {workshop.images && workshop.images.length > 0 && (
            <div className="grid grid-cols-2 gap-4">
              {workshop.images.map((img, idx) => (
                <motion.div
                  key={idx}
                  layoutId={`image-${idx}`}
                  onClick={() => setSelectedImageIndex(idx)}
                  className="relative aspect-square rounded-2xl overflow-hidden cursor-zoom-in group shadow-md hover:shadow-xl transition-all duration-300"
                >
                  <CldImage
                    src={img}
                    alt={`Workshop preview ${idx + 1}`}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                    crop="fill"
                  />
                  <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Maximize2 className="text-white w-8 h-8" />
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {/* Lightbox Modal */}
          <AnimatePresence>
            {selectedImageIndex !== null && workshop && workshop.images && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-xl flex items-center justify-center p-4 md:p-10"
                onClick={() => setSelectedImageIndex(null)}
              >
                <button
                  className="absolute top-6 right-6 z-[110] bg-white/10 hover:bg-white/20 p-3 rounded-full text-white transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedImageIndex(null);
                  }}
                >
                  <X className="w-6 h-6" />
                </button>

                <div className="relative w-full h-full max-w-5xl max-h-[80vh] flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={selectedImageIndex}
                      initial={{ opacity: 0, x: 20, scale: 0.95 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -20, scale: 0.95 }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                      className="relative w-full h-full"
                    >
                      <CldImage
                        src={workshop.images[selectedImageIndex]}
                        alt="Viewing workshop image"
                        fill
                        className="object-contain"
                        priority
                      />
                    </motion.div>
                  </AnimatePresence>

                  {/* Navigation Controls */}
                  {workshop.images.length > 1 && (
                    <>
                      <button
                        className="absolute left-4 md:-left-16 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/20 p-4 rounded-full text-white transition-all hover:scale-110 z-[110]"
                        onClick={(e) => {
                          e.stopPropagation();
                          prevImage();
                        }}
                      >
                        <ChevronLeft className="w-8 h-8" />
                      </button>
                      <button
                        className="absolute right-4 md:-right-16 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/20 p-4 rounded-full text-white transition-all hover:scale-110 z-[110]"
                        onClick={(e) => {
                          e.stopPropagation();
                          nextImage();
                        }}
                      >
                        <ChevronRight className="w-8 h-8" />
                      </button>

                      {/* Mobile Navigation */}
                      <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-6 md:hidden">
                        <button onClick={(e) => { e.stopPropagation(); prevImage(); }} className="p-2 text-white">
                          <ChevronLeft className="w-8 h-8" />
                        </button>
                        <span className="text-white font-bold tracking-widest text-sm">
                          {selectedImageIndex + 1} / {workshop.images.length}
                        </span>
                        <button onClick={(e) => { e.stopPropagation(); nextImage(); }} className="p-2 text-white">
                          <ChevronRight className="w-8 h-8" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {isAvailable && (
            <div className=" mt-2 md:mt-4  shadow-sm border-b border-gray-800 pb-2">
              {/* <p className="text-gray-600  whitespace-pre-wrap">{new Date(workshop.startDate).toLocaleDateString("en-US", {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })} - {new Date(workshop.endDate).toLocaleDateString("en-US", {
                                weekday: "short",
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}</p> */}
              <Link className="text-gray-600" href={workshop.location?.link || "#"} target="_blank" rel="noopener noreferrer"><p> {"At" + " " + workshop.location?.altText}</p></Link>
              <p className="text-gray-400">{workshop.location?.moreDescription}</p>
              {isFree ? (
                <div className="flex items-center gap-2 mt-2 mb-2">
                  <span className="text-xl font-semibold">Price:</span>
                  <span className="bg-muted text-white text-sm font-extrabold px-3 py-1 rounded-full uppercase tracking-wider ">
                    Free
                  </span>
                </div>
              ) : (
                <p className="text-xl font-semibold mt-2 mb-2">Price: {workshop.price} EGP</p>
              )}
              {workshop.availableSessions && workshop.availableSessions.length > 0 && (
                <div className="mt-3 space-y-1">
                  <p className="text-sm font-semibold text-foreground">Sessions Date:</p>
                  <ul className="list-disc list-inside space-y-1 pl-1">
                    {workshop.availableSessions.map((session, idx) => (
                      <li key={session._id || idx} className="text-sm text-gray-600">
                        <span className="font-medium text-foreground">{session.title}:</span>{" "}
                        {new Date(session.sessionStartDate).toLocaleDateString("en-US", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                        {session.startTime && ` at ${session.startTime}`}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          <Accordion type="single" collapsible className="w-full space-y-1 md:space-y-2 ">
            {/* 1. Description */}
            <AccordionItem value="description" className=" shadow-sm border-b border-black overflow-hidden ">
              <AccordionTrigger className="text-xl font-bold font-english-heading hover:no-underline hover:text-primary transition-colors">
                Description
              </AccordionTrigger>
              <AccordionContent className="pb-1 md:pb-2">
                <p className="text-gray-600 whitespace-pre-wrap mt-2">{workshop.description}</p>
              </AccordionContent>
            </AccordionItem>
            {/* 4. How to Join */}
            <AccordionItem value="how-to-join" className="  shadow-sm  border-primary border-b overflow-hidden ">
              <AccordionTrigger className="text-xl font-bold font-english-heading hover:no-underline hover:text-primary transition-colors">
                How to Join
              </AccordionTrigger>
              <AccordionContent className="pb-4 text-gray-600 mt-2">
                {isAvailable ? (
                  isFree ? (
                    <ol className="list-decimal list-inside space-y-3">
                      <li>Fill the registration form with your information and responses.</li>
                      <li>Submit your request to join the workshop (100% Free).</li>
                      <li>Your registration will be reviewed by our team, and you will receive a confirmation once approved!</li>
                    </ol>
                  ) : (
                    <ol className="list-decimal list-inside space-y-4">
                      <li>Fill the request to join form with your information.</li>
                      <li>
                        Open Instapay, choose "Send Money", then "Bank Account" and use the Account Number below:
                        <div className="mt-2 p-4 bg-background rounded-2xl border border-gray-200 flex flex-col gap-2">
                          <span className="text-[10px] uppercase font-black text-gray-400 tracking-widest">Account Number</span>
                          <div className="flex items-center justify-between gap-4">
                            <code className="text-sm font-mono text-foreground font-bold break-all select-all">{100070320082}</code>
                            <button
                              onClick={handleCopyIBAN}
                              className="flex-shrink-0 p-2.5 bg-white hover:bg-gray-50 rounded-xl transition-all shadow-sm border border-gray-100 active:scale-95"
                              title="Copy Account Number"
                            >
                              {copied ? (
                                <Check className="w-4 h-4 text-green-500" />
                              ) : (
                                <Copy className="w-4 h-4 text-primary" />
                              )}
                            </button>
                          </div>
                          <span className="text-[10px] uppercase font-black text-gray-400 tracking-widest">Select CIB and Write GOOD MEDIA GROUP in receiver</span>
                        </div>
                      </li>
                      <li>Attach the screenshot of your transaction along with your filled data.</li>
                      <li>Submit to finalize your checkout request!</li>
                    </ol>
                  )
                ) : (
                  <ol className="list-decimal list-inside space-y-4">
                    <li>Fill the form with your details to join the waitlist.</li>
                    <li>We will notify you via email if a slot becomes available or when the next cohort opens!</li>
                  </ol>
                )}
              </AccordionContent>
            </AccordionItem>
            {/* 2. Sessions */}
            {workshop.availableSessions && workshop.availableSessions.length > 0 && (
              <AccordionItem value="sessions" className="  shadow-sm border-b border-black overflow-hidden ">
                <AccordionTrigger className="text-xl font-bold font-english-heading hover:no-underline hover:text-primary transition-colors">
                  Sessions
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <Accordion type="single" collapsible className="w-full space-y-4 mt-2">
                    {workshop.availableSessions.map((session, idx) => (
                      <AccordionItem
                        key={session._id || idx.toString()}
                        value={session._id || idx.toString()}
                        className=" shadow-sm   overflow-hidden "
                      >
                        <AccordionTrigger className="text-lg font-semibold py-4 hover:no-underline hover:text-primary transition-colors">
                          {session.title}
                        </AccordionTrigger>
                        <AccordionContent className="pb-4 text-sm text-gray-600 space-y-1">
                          <p>
                            <span className="font-semibold text-foreground">Date:</span>{" "}
                            {new Date(session.sessionStartDate).toLocaleDateString("en-US", {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                            {session.startTime && ` at ${session.startTime}`}
                          </p>
                          {session.duration && session.duration > 0 && (
                            <p>
                              <span className="font-semibold text-foreground">Duration:</span> {formatDuration(session.duration)}
                            </p>
                          )}
                          {session.includes && session.includes.length > 0 && (
                            <div className="mt-2">
                              <span className="font-semibold text-foreground">Includes:</span>
                              <ul className="list-disc list-inside ml-2 mt-1 space-y-1">
                                {session.includes.map((item, i) => (
                                  <li key={i}>{item}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {session.description && (
                            <p className="mt-3 text-gray-700">{session.description}</p>
                          )}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </AccordionContent>
              </AccordionItem>
            )}

            {/* 3. Refund Policy */}
            <AccordionItem value="refund-policy" className=" shadow-sm border-b border-black overflow-hidden ">
              <AccordionTrigger className="text-xl font-bold font-english-heading hover:no-underline hover:text-primary transition-colors">
                Refund Policy
              </AccordionTrigger>
              <AccordionContent className="pb-4 text-gray-600 mt-2 space-y-2">
                <p>
                  We understand that plans can change. If you need to cancel, you are eligible for a full (100%) refund up to 5 days before your workshop start date — or you can transfer your seat to any upcoming Good Space session instead. Within the 5-day window prior to the workshop, cash refunds are no longer available and only the seat transfer option remains available.
                </p>
                <p className="text-xs text-gray-500">
                  Approved refunds are returned to your original payment method (card/wallet via Kashier or Instapay) within 7–14 business days.{" "}
                  <Link href={`/${locale}/refund-policy`} className="text-primary font-semibold underline underline-offset-2">
                    Read full Refund Policy
                  </Link>
                  .
                </p>
              </AccordionContent>
            </AccordionItem>


          </Accordion>


        </div>

        {/* Checkout Form Section */}
        <div className="lg:h-full">
          <div className="bg-secondary/10 p-8 rounded-xl shadow-lg border border-secondary h-fit sticky top-28 mt-4 lg:mt-0">
            <h2 className="text-2xl font-bold font-english-heading text-primary mb-2">
              {isComingSoon ? "Coming Soon" : !isAvailable ? "Join the Waitlist" : isFree ? "Register for Free" : "Request to Join"}
              {(isComingSoon || !isAvailable || isFree) && (
                <span className="text-sm text-gray-500 ml-2">
                  {isFree && isAvailable ? "(Free - Admin Review)" : "(No payment is needed)"}
                </span>
              )}
            </h2>
            {!isAvailable && !isComingSoon && (
              <p className="text-sm text-gray-500 mb-4">
                Joining the waitlist is free and very important for us to know how many people are interested in the workshop so we can prepare for the next cohort.            </p>
            )}
            {isComingSoon && (
              <p className="text-sm text-gray-500 mb-4">
                Complete the form and we will notify you when the workshop is available.            </p>
            )}
            {isAvailable && isFree && (
              <p className="text-sm text-gray-500 mb-4">
                Complete the form to register for free. All requests are reviewed by our team before confirmation.            </p>
            )}
            {paymentError && (
              <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
                <div>
                  <p className="font-semibold">Online payment was not completed</p>
                  <p className="text-xs text-red-600 mt-0.5">
                    {decodeURIComponent(paymentError)} — You can try again or switch to Instapay.
                  </p>
                </div>
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1">Full Name</label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full p-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Email</label>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full p-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                  placeholder="john@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Phone Number</label>
                <input
                  type="text"
                  name="phone"
                  required
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-full p-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                  placeholder="+20 123 456 7890"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Age</label>
                <input
                  type="number"
                  name="age"
                  required
                  min={1}
                  max={120}
                  value={formData.age}
                  onChange={handleInputChange}
                  className="w-full p-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                  placeholder="e.g. 25"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">Area of residence</label>
                <select
                  name="areaOfResidence"
                  required
                  value={formData.areaOfResidence}
                  onChange={handleInputChange}
                  className="w-full p-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                >
                  <option value="Nasr City">Nasr City</option>
                  <option value="Heliopolis">Heliopolis</option>
                  <option value="New Cairo">New Cairo</option>
                  <option value="Madinaty">Madinaty</option>
                  <option value="El-Shorouk">El-Shorouk</option>
                  <option value="Maadi">Maadi</option>
                  <option value="Giza (ElMohandiseen, Agouza, Zamalek..etc)">Giza (ElMohandiseen, Agouza, Zamalek..etc)</option>
                  <option value="6th of October">6th of October</option>
                  <option value="Other City">Other City</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1">How did you know about the workshop?</label>
                <select
                  name="howDidYouKnow"
                  value={formData.howDidYouKnow}
                  onChange={handleInputChange}
                  className="w-full p-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary bg-background"
                >
                  <option value="TGN">TGN</option>
                  <option value="Instructor page">Instructor page</option>
                  <option value="Ads">Ads</option>
                  <option value="Friends and Family">Friends and Family</option>
                </select>
              </div>

              {isAvailable && !isFree && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2">Payment Method</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("kashier")}
                        className={`flex items-center gap-3 p-3.5 rounded-xl border-2 text-left transition-all ${paymentMethod === "kashier"
                            ? "border-primary bg-primary/10 shadow-sm"
                            : "border-gray-200 hover:border-gray-300 bg-background"
                          }`}
                      >
                        <div className={`p-2 rounded-lg ${paymentMethod === "kashier" ? "bg-primary text-primary-foreground" : "bg-gray-100 text-gray-600"}`}>
                          <CreditCard className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-foreground leading-tight">Pay Online</p>
                          <p className="text-[11px] text-gray-500 mt-0.5">Card / Wallet · Instant</p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod("instapay")}
                        className={`flex items-center gap-3 p-3.5 rounded-xl border-2 text-left transition-all ${paymentMethod === "instapay"
                            ? "border-primary bg-primary/10 shadow-sm"
                            : "border-gray-200 hover:border-gray-300 bg-background"
                          }`}
                      >
                        <div className={`p-2 rounded-lg ${paymentMethod === "instapay" ? "bg-primary text-primary-foreground" : "bg-gray-100 text-gray-600"}`}>
                          <Landmark className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-foreground leading-tight">Instapay</p>
                          <p className="text-[11px] text-gray-500 mt-0.5">Upload receipt · Review</p>
                        </div>
                      </button>
                    </div>
                  </div>

                  {paymentMethod === "kashier" ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900 space-y-1">
                      <p className="font-bold text-sm text-emerald-800">Secure Online Payment via Kashier</p>
                      <p>
                        You will be redirected to Kashier to pay <strong>{workshop.price} EGP</strong> securely using your card, mobile wallet, or Apple Pay. Your seat is confirmed automatically once payment succeeds.
                      </p>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-sm font-semibold mb-2">Instapay Transaction Status / Image</label>
                      <li>
                        Open Instapay, choose "Send Money", then "Bank Account" and use the Account Number below:
                        <div className="mt-2 p-4 bg-background rounded-2xl border border-gray-200 flex flex-col gap-2">
                          <span className="text-[10px] uppercase font-black text-gray-400 tracking-widest">Account Number</span>
                          <div className="flex items-center justify-between gap-4">
                            <code className="text-sm font-mono text-foreground font-bold break-all select-all">{100070320082}</code>
                            <button
                              type="button"
                              onClick={handleCopyIBAN}
                              className="flex-shrink-0 p-2.5 bg-white hover:bg-gray-50 rounded-xl transition-all shadow-sm border border-gray-100 active:scale-95"
                              title="Copy Account Number"
                            >
                              {copied ? (
                                <Check className="w-4 h-4 text-green-500" />
                              ) : (
                                <Copy className="w-4 h-4 text-primary" />
                              )}
                            </button>
                          </div>
                          <span className="text-[10px] uppercase font-black text-gray-400 tracking-widest">Select CIB and Write GOOD MEDIA GROUP in receiver</span>
                        </div>
                      </li>
                      {formData.instapayImage ? (
                        <div className="relative w-full aspect-video border rounded-md overflow-hidden bg-background mt-2">
                          <Image src={formData.instapayImage} alt="Instapay receipt" fill className="object-contain" />
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, instapayImage: "" })}
                            className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-md text-sm"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <CldUploadWidget
                          uploadPreset="workshops"
                          onClose={() => {
                            document.body.style.overflow = "auto";
                          }}
                          options={{
                            maxFiles: 1,
                            clientAllowedFormats: ["image", "png", "jpeg"],
                            sources: ["local", "url", "camera"],
                          }}
                          onSuccess={(result) => {
                            document.body.style.overflow = "auto";
                            const info = result?.info as any;
                            if (info && info.secure_url) {
                              setFormData((prev) => ({
                                ...prev,
                                instapayImage: info.secure_url,
                              }));
                            }
                          }}
                          onError={(error) => {
                            document.body.style.overflow = "auto";
                            toast.error("Error uploading image");
                          }}
                        >
                          {({ open }) => (
                            <button
                              type="button"
                              onClick={() => open()}
                              className="w-full py-4 mt-2 border-2 border-dashed border-primary/80 rounded-md text-gray-500 hover:border-primary hover:text-primary transition-colors focus:outline-none"
                            >
                              Click to upload Instapay receipt
                            </button>
                          )}
                        </CldUploadWidget>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-4">
                <label className="block text-sm font-semibold mb-1">What do you expect to learn from this workshop? (Mandatory)</label>
                <textarea
                  name="notes"
                  required
                  value={formData.notes}
                  onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                  className="w-full p-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary min-h-[100px] bg-background"
                  placeholder=""
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-primary text-primary-foreground font-bold text-lg py-3 rounded-md hover:bg-opacity-90 disabled:opacity-50 transition"
              >
                {submitting
                  ? paymentMethod === "kashier" && isAvailable && !isFree && !isComingSoon
                    ? "Redirecting to Kashier..."
                    : "Submitting..."
                  : isComingSoon
                    ? "Notify Me"
                    : !isAvailable
                      ? "Join Waitlist"
                      : isFree
                        ? "Submit Registration"
                        : paymentMethod === "kashier"
                          ? `Pay ${workshop.price} EGP Online`
                          : "Submit"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
