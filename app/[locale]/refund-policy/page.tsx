import Link from "next/link";
import { useLocale } from "next-intl";
import { Metadata } from "next";
import { RotateCcw, ArrowRightLeft, Mail, ShieldCheck, ArrowLeft, Clock } from "lucide-react";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy | THE GOOD NEWS",
  description:
    "Refund, cancellation, and seat transfer policy for The Good Space workshops paid via Kashier or Instapay.",
};

export default function RefundPolicyPage() {
  const locale = useLocale();
  const isAr = locale === "ar";
  const prefix = `/${locale}`;

  const lastUpdated = isAr
    ? "آخر تحديث: ديسمبر 2026"
    : "Last updated: December 2026";

  const rules = isAr
    ? [
        "يتم تأكيد الحجز فور إتمام الدفع الإلكتروني بنجاح عبر بوابة كاشير (بطاقة بنكية، محفظة إلكترونية، أو Apple Pay)، أو بعد مراجعة واعتماد فريقنا لإيصال التحويل البنكي عبر إنستاباي.",
        "لتقديم طلب إلغاء أو استرداد أو نقل مقعد، يُرجى مراسلتنا عبر البريد الإلكتروني info@thegoodnews-me.com مع ذكر الاسم الكامل وعنوان الورشة والرقم المرجعي للحجز.",
        "في حال الإلغاء قبل موعد بدء الورشة بـ 5 أيام كاملة أو أكثر، يحق للمشترك الحصول على استرداد كامل (100%) للمبلغ المدفوع، أو نقل مقعده مجاناً إلى أي جلسة قادمة من جلسات Good Space (حسب توافر الأماكن).",
        "بعد دخول مهلة الـ 5 أيام الأخيرة قبل بدء الورشة، لا يُتاح الاسترداد النقدي، ويظل خيار نقل المقعد إلى جلسة قادمة في Good Space متاحاً فقط (بالتنسيق المسبق مع فريقنا وحسب توافر الأماكن).",
        "لا يُستحق أي استرداد أو نقل في حال عدم الحضور (No-Show) دون إخطار مسبق قبل بدء الورشة.",
        "في حال إلغاء الورشة أو تأجيلها من قِبل The Good News لأي سبب، يحق للمشترك اختيار الاسترداد الكامل (100%) أو النقل المجاني إلى موعد بديل أو ورشة أخرى متاحة.",
        "تُرد المبالغ المستحقة عبر نفس وسيلة الدفع الأصلية (البطاقة البنكية أو المحفظة الإلكترونية عبر كاشير، أو الحساب البنكي/إنستاباي) خلال 7 إلى 14 يوم عمل من تاريخ الموافقة على الطلب. قد يختلف توقيت ظهور المبلغ في كشف حسابك وفقاً لسياسة البنك المُصدر.",
        "لا تُطبق أي رسوم شحن أو توصيل نظراً لأن الورش تُقدَّم حضورياً أو عبر الإنترنت، وتُرسل تذكرة الدخول الرقمية (QR Pass) عبر البريد الإلكتروني.",
      ]
    : [
        "Your booking is confirmed immediately upon successful online payment via Kashier (credit/debit card, mobile wallet, or Apple Pay), or once our team reviews and approves your Instapay transfer receipt.",
        "To request a cancellation, refund, or seat transfer, please email us at info@thegoodnews-me.com with your full name, workshop title, and booking reference number.",
        "If you cancel at least 5 full days before your workshop start date, you are eligible for a full (100%) refund or a complimentary seat transfer to any upcoming Good Space session (subject to availability).",
        "Once inside the 5-day window before the workshop, cash refunds are no longer available; only the seat transfer option to an upcoming Good Space session remains available (with advance notice and subject to availability).",
        "No refunds or transfers are issued for no-shows without prior notice before the workshop begins.",
        "If The Good News cancels or reschedules a workshop, registered attendees may choose between a full (100%) refund or a free transfer to a rescheduled date or another upcoming session.",
        "Approved refunds are processed back to the original payment method (card/wallet via Kashier, or bank/Instapay transfer) within 7 to 14 business days of approval. Actual posting times depend on your issuing bank’s policy.",
        "No physical shipping or delivery fees apply, as workshops are held in person or online and digital entry passes (QR codes) are delivered via email.",
      ];

  return (
    <main
      dir={isAr ? "rtl" : "ltr"}
      className="min-h-screen bg-background text-foreground px-4 sm:px-6 pt-28 md:pt-40 pb-16"
    >
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Header */}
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
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {isAr
                  ? "الإلغاء والاسترداد ونقل المقاعد"
                  : "Cancellations, Refunds & Seat Transfers"}
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-primary">
              {isAr ? "سياسة الإلغاء والاسترداد" : "Refund & Cancellation Policy"}
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {isAr
                ? "تنطبق هذه السياسة على جميع حجوزات ورش وجلسات The Good Space المدفوعة عبر الإنترنت (كاشير) أو عبر التحويل البنكي (إنستاباي)."
                : "This policy applies to all The Good Space workshop bookings paid online via Kashier or via Instapay bank transfer."}
            </p>
            <p className="text-xs text-muted-foreground">{lastUpdated}</p>
          </div>
        </div>

        {/* Visual Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 space-y-2">
            <div className="inline-flex items-center gap-2 text-emerald-800 font-bold text-sm">
              <Clock className="w-4 h-4" />
              <span>
                {isAr
                  ? "قبل 5 أيام فأكثر من الورشة"
                  : "5+ Days Before the Workshop"}
              </span>
            </div>
            <p className="text-2xl font-extrabold text-emerald-900">
              {isAr ? "استرداد كامل 100%" : "100% Full Refund"}
            </p>
            <p className="text-xs text-emerald-900/80 leading-relaxed">
              {isAr
                ? "يمكنك استرداد المبلغ كاملاً عبر نفس وسيلة الدفع الأصلية، أو نقل مقعدك مجاناً لأي جلسة قادمة في Good Space."
                : "Choose a full refund to your original payment method, or transfer your seat free of charge to any upcoming Good Space session."}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 space-y-2">
            <div className="inline-flex items-center gap-2 text-amber-800 font-bold text-sm">
              <ArrowRightLeft className="w-4 h-4" />
              <span>
                {isAr
                  ? "أقل من 5 أيام قبل الورشة"
                  : "Within 5 Days of the Workshop"}
              </span>
            </div>
            <p className="text-2xl font-extrabold text-amber-900">
              {isAr ? "نقل المقعد فقط" : "Seat Transfer Only"}
            </p>
            <p className="text-xs text-amber-900/80 leading-relaxed">
              {isAr
                ? "بعد دخول مهلة الـ 5 أيام، لا يُتاح الاسترداد النقدي، ويظل خيار نقل مقعدك إلى أي جلسة قادمة في Good Space متاحاً (حسب توافر الأماكن)."
                : "After the 5-day window, cash refunds are no longer available; only transferring your seat to an upcoming Good Space session is available."}
            </p>
          </div>
        </div>

        {/* Detailed Rules */}
        <div className="rounded-2xl border bg-card p-6 sm:p-8 shadow-sm space-y-4">
          <h2 className="text-xl font-bold text-foreground">
            {isAr ? "تفاصيل وشروط المعالجة" : "Policy Details & Refund Processing"}
          </h2>
          <ul className="space-y-3 text-sm text-muted-foreground leading-relaxed list-disc ps-5">
            {rules.map((rule, idx) => (
              <li key={idx}>{rule}</li>
            ))}
          </ul>
        </div>

        {/* Support & Related Links */}
        <div className="rounded-2xl border bg-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">
                {isAr
                  ? "تحتاج مساعدة في إلغاء أو نقل حجزك؟"
                  : "Need help cancelling or transferring your seat?"}
              </p>
              <p className="text-xs text-muted-foreground">
                {isAr
                  ? "تواصل معنا وسنكون سعداء بمساعدتك."
                  : "Reach out to our team with your booking reference."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`${prefix}/terms`}
              className="rounded-full border px-4 py-2 text-xs font-semibold hover:bg-muted transition"
            >
              {isAr ? "الشروط والأحكام" : "Terms & Conditions"}
            </Link>
            <Link
              href={`${prefix}/privacy`}
              className="rounded-full border px-4 py-2 text-xs font-semibold hover:bg-muted transition"
            >
              {isAr ? "سياسة الخصوصية" : "Privacy Policy"}
            </Link>
            <a
              href="mailto:info@thegoodnews-me.com"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-4 py-2 text-xs font-semibold hover:opacity-90 transition"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{isAr ? "راسلنا" : "Email Us"}</span>
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
