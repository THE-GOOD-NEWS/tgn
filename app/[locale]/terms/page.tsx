import Link from "next/link";
import { useLocale } from "next-intl";
import { Metadata } from "next";
import { FileText, ArrowLeft, Mail } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms and Conditions | THE GOOD NEWS",
  description:
    "Terms and Conditions governing The Good News website and The Good Space workshop bookings and payments.",
};

export default function TermsPage() {
  const locale = useLocale();
  const isAr = locale === "ar";
  const prefix = `/${locale}`;

  const sections = isAr
    ? [
        {
          title: "1. القبول واستخدام المنصة",
          body: "باستخدامك لموقع The Good News أو حجز أي ورشة أو جلسة في The Good Space، فإنك توافق على الالتزام بهذه الشروط والأحكام وسياسة الخصوصية وسياسة الإلغاء والاسترداد المعمول بها.",
        },
        {
          title: "2. الحجوزات وتأكيد المقاعد",
          body: "تخضع جميع حجوزات الورش لتوافر المقاعد. في حال الدفع الإلكتروني عبر كاشير، يتم تأكيد مقعدك تلقائياً فور نجاح العملية وإرسال تذكرة الدخول (QR Pass) إلى بريدك الإلكتروني. أما في حال الدفع عبر إنستاباي أو الورش المجانية، فيظل الطلب قيد المراجعة حتى يوافق عليه فريقنا.",
        },
        {
          title: "3. الدفع الإلكتروني والأسعار",
          body: "تُعرض جميع الأسعار بالجنيه المصري (EGP) وتُعد نهائية وقت الحجز. تتم المدفوعات الإلكترونية بشكل آمن عبر بوابة كاشير (Kashier) المعتمدة باستخدام البطاقات البنكية، المحافظ الإلكترونية، أو Apple Pay. لا تقوم منصتنا بتخزين أو الاطلاع على بيانات بطاقتك البنكية بأي شكل.",
        },
        {
          title: "4. الإلغاء والاسترداد ونقل المقاعد",
          body: "يمكنك إلغاء حجزك والحصول على استرداد كامل (100%) حتى 5 أيام قبل موعد بدء الورشة، أو نقل مقعدك مجاناً لأي جلسة قادمة في Good Space. بعد دخول مهلة الـ 5 أيام الأخيرة، يتوفر خيار نقل المقعد فقط. تُرد المبالغ المعتمدة عبر نفس وسيلة الدفع الأصلية خلال 7 إلى 14 يوم عمل. يرجى الاطلاع على صفحة سياسة الإلغاء والاسترداد للتفاصيل الكاملة.",
        },
        {
          title: "5. الحضور وقواعد السلوك",
          body: "يُرجى الحضور في الموعد المحدد وإبراز تذكرة الدخول الرقمية (QR Pass) عند الوصول. نلتزم بتوفير بيئة إيجابية وآمنة ومحترمة لجميع المشاركين والمدربين، ونحتفظ بالحق في رفض دخول أو إنهاء مشاركة أي شخص يخالف معايير الاحترام دون أحقية في الاسترداد.",
        },
        {
          title: "6. تعديلات أو إلغاء الورش من قِبلنا",
          body: "في حال اضطرار The Good News إلى إلغاء ورشة أو تعديل موعدها أو مكانها، سنقوم بإخطارك عبر البريد الإلكتروني أو الهاتف، ويحق لك اختيار استرداد كامل المبلغ أو النقل المجاني إلى موعد بديل أو ورشة قادمة.",
        },
        {
          title: "7. الملكية الفكرية",
          body: "جميع المواد التعليمية والمحتوى الرقمي والتصاميم والعلامات التجارية المنشورة على الموقع أو المقدَّمة خلال الورش هي ملك لـ The Good News أو المدربين الشركاء، ولا يجوز إعادة نشرها أو استخدامها تجارياً دون إذن كتابي مسبق.",
        },
        {
          title: "8. القانون المعمول به والتواصل",
          body: "تخضع هذه الشروط وتُفسَّر وفقاً لقوانين جمهورية مصر العربية. لأي استفسار بخصوص هذه الشروط أو حجوزاتك، يُرجى التواصل معنا عبر info@thegoodnews-me.com.",
        },
      ]
    : [
        {
          title: "1. Acceptance of Terms",
          body: "By accessing The Good News website or booking any workshop or session at The Good Space, you agree to be bound by these Terms & Conditions, our Privacy Policy, and our Refund & Cancellation Policy.",
        },
        {
          title: "2. Workshop Bookings & Seat Confirmation",
          body: "All workshop bookings are subject to seat availability. When paying online via Kashier, your seat is confirmed automatically upon successful payment and your digital QR entry pass is sent to your email. For Instapay transfers and free workshops, bookings remain pending until reviewed and approved by our team.",
        },
        {
          title: "3. Pricing & Online Payments",
          body: "All prices are listed in Egyptian Pounds (EGP) and are confirmed at the time of booking. Online payments are securely processed through Kashier (supporting debit/credit cards, mobile wallets, and Apple Pay). The Good News does not store, process, or have access to your payment card details.",
        },
        {
          title: "4. Cancellations, Refunds & Seat Transfers",
          body: "You may cancel for a full (100%) refund up to 5 full days before your workshop start date, or transfer your seat to any upcoming Good Space session. Within the 5-day window prior to the workshop, cash refunds are no longer available and only seat transfers remain available. Approved refunds are returned to the original payment method within 7 to 14 business days. Please review our full Refund & Cancellation Policy for complete details.",
        },
        {
          title: "5. Attendance & Code of Conduct",
          body: "Please arrive on time and present your digital entry pass (QR code) upon arrival. We are committed to maintaining a safe, respectful, and welcoming community space; we reserve the right to decline entry or remove any participant who violates these standards without a refund.",
        },
        {
          title: "6. Workshop Changes or Cancellations by Us",
          body: "If The Good News needs to cancel, reschedule, or relocate a workshop, we will notify registered attendees promptly via email or phone. Affected attendees may choose between a full (100%) refund or a complimentary transfer to a rescheduled date or another upcoming session.",
        },
        {
          title: "7. Intellectual Property",
          body: "All content, branding, designs, and workshop materials provided on this website or during sessions are the property of The Good News or its partner facilitators and may not be reproduced or used commercially without prior written permission.",
        },
        {
          title: "8. Governing Law & Contact",
          body: "These Terms & Conditions are governed by the laws of the Arab Republic of Egypt. For any questions regarding these terms or your booking, please contact us at info@thegoodnews-me.com.",
        },
      ];

  return (
    <main
      dir={isAr ? "rtl" : "ltr"}
      className="min-h-screen bg-background text-foreground px-4 sm:px-6 pt-28 md:pt-40 pb-16"
    >
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="space-y-4">
          <Link
            href={prefix}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft className={`w-4 h-4 ${isAr ? "rotate-180" : ""}`} />
            <span>{isAr ? "العودة للرئيسية" : "Back to Home"}</span>
          </Link>

          <div className="rounded-2xl border bg-card p-6 sm:p-8 shadow-sm space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <FileText className="w-3.5 h-3.5" />
              <span>{isAr ? "الشروط القانونية" : "Legal Terms"}</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-primary">
              {isAr ? "الشروط والأحكام" : "Terms & Conditions"}
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {isAr
                ? "مرحبًا بكم في The Good News. تُنظم هذه الشروط استخدام موقعنا وحجوزات ودفعات ورش The Good Space."
                : "Welcome to The Good News. These terms govern your use of our website and all workshop bookings and payments at The Good Space."}
            </p>
            <p className="text-xs text-muted-foreground">
              {isAr
                ? "آخر تحديث: ديسمبر 2026"
                : "Last updated: December 2026"}
            </p>
          </div>
        </div>

        <div className="space-y-6 rounded-2xl border bg-card p-6 sm:p-8 shadow-sm">
          {sections.map((section) => (
            <section key={section.title} className="space-y-2">
              <h2 className="text-lg sm:text-xl font-bold text-foreground">
                {section.title}
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <div className="rounded-2xl border bg-card p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`${prefix}/refund-policy`}
              className="rounded-full border px-4 py-2 text-xs font-semibold hover:bg-muted transition"
            >
              {isAr ? "سياسة الإلغاء والاسترداد" : "Refund Policy"}
            </Link>
            <Link
              href={`${prefix}/privacy`}
              className="rounded-full border px-4 py-2 text-xs font-semibold hover:bg-muted transition"
            >
              {isAr ? "سياسة الخصوصية" : "Privacy Policy"}
            </Link>
          </div>
          <a
            href="mailto:info@thegoodnews-me.com"
            className="inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold hover:opacity-90 transition"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{isAr ? "تواصل معنا" : "Contact Us"}</span>
          </a>
        </div>
      </div>
    </main>
  );
}
