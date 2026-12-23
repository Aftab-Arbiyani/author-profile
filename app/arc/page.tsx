import Link from "next/link";
import type { Metadata } from "next";
import { ArcApplyForm } from "@/components/ArcApplyForm";
import { SiteFooter } from "@/components/SiteFooter";
import { BrandMark } from "@/components/BrandMark";
import { jsonLdScript } from "@/lib/jsonld";

const ARC_URL = "https://www.aftabarbiyani.com/arc";

export const metadata: Metadata = {
  title: "A Christmas Reading Gift", description:
    "Read The Probationers, a murder mystery by Aftab Arbiyani, free in your browser this Christmas. Ask for your copy. A review is welcome but never required.",
  alternates: {
    canonical: "/arc",
  },
  openGraph: {
    siteName: "Aftab Arbiyani",
    locale: "en_US",
    title: "A Christmas Reading Gift: The Probationers, Free to Read",
    description:
      "A snowed-in abbey, a death in the night. Ask for your free online copy of The Probationers this Christmas.",
    url: "/arc",
    type: "website",
    images: [
      {
        url: "/og-default.jpg",
        width: 1200,
        height: 630,
        alt: "Aftab Arbiyani Christmas reading gift",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "A Christmas Reading Gift: The Probationers, Free to Read",
    description:
      "A snowed-in abbey, a death in the night. Ask for your free online copy of The Probationers this Christmas.",
    images: ["/og-default.jpg"],
  },
};

// The gift landing page is the only crawlable surface of the reader program — the
// library and reader routes are noindex + robots-disallowed, and unreleased
// book titles are deliberately never listed here.
const webPageJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${ARC_URL}#webpage`,
  url: ARC_URL,
  name: "A Christmas Reading Gift", description:
    "Read The Probationers free in your browser this Christmas. Ask for your copy; a review is welcome but never required.",
  isPartOf: { "@id": "https://www.aftabarbiyani.com/#website" },
  about: { "@id": "https://www.aftabarbiyani.com/#book-the-probationers" },
  author: { "@id": "https://www.aftabarbiyani.com/#person" },
  inLanguage: "en",
};

const breadcrumbJsonLd = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: "https://www.aftabarbiyani.com",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Christmas Reading Gift", item: ARC_URL,
    },
  ],
};

const steps = [
  {
    title: "Ask for your copy",
    body: "Fill in the short form below. Tell me your name, your email and what you like to read. I look at every request myself.",
  },
  {
    title: "Get approved",
    body: "You'll get an email with a sign-in link for your private reading library. I approve requests by hand, so please allow a little time over the holidays.",
  },
  {
    title: "Read",
    body: "The Probationers opens in your browser, chapter by chapter, with your place saved as you go. Nothing to download, nothing to install.",
  },
  {
    title: "Review it, if you like",
    body: "When you finish, you can write a review from your library. You're welcome to post it on Amazon and Goodreads too. Please mention that you received a free copy.",
  },
];

const questions = [
  {
    question: "What is the Christmas reading gift?",
    answer:
      "A free online copy of The Probationers, my murder mystery set in a snowed-in Italian abbey. Ask for it here and, once approved, read it in your browser.",
  },
  {
    question: "Does it cost anything?",
    answer: "No. The copy is free, and there is no obligation to do anything in return.",
  },
  {
    question: "How do I read the book once I'm approved?",
    answer:
      "Sign in with a one-time email link. The book appears in your private library, and you can read it chapter by chapter on a phone, tablet or computer. There is no file to download.",
  },
  {
    question: "Do I have to leave a review?",
    answer:
      "No. A review is never a condition of getting the book. If you do write one, make it honest, whether or not you loved the book.",
  },
  {
    question: "How long do I have to read it?",
    answer: "30 days from the day you're approved.",
  },
  {
    question: "Can I share my copy?",
    answer:
      "Your sign-in link and copy are just for you. If a friend would like to read it, send them this page so they can ask for their own.",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: questions.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  })),
};

export default function ArcPage() {
  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(webPageJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(faqJsonLd) }}
      />

      <section className="simpleHero">
        <nav className="nav" aria-label="Primary">
          <Link className="brand" href="/">
            <BrandMark size={26} className="brandMark" />
            Aftab Arbiyani
          </Link>
          <div className="navLinks">
            <Link href="/about">About</Link>
            <Link href="/#books">Books</Link>
            <Link href="/blog">Blog</Link>
          </div>
        </nav>
        <div className="simpleHeroCopy">
          <p className="eyebrow">Christmas reading gift</p>
          <h1>A mystery for the holidays, from me to you.</h1>
          <p className="lede">
            This Christmas you can read The Probationers free in your browser.
            Ask for your copy below.
          </p>
          <div className="actions">
            <a className="button primary" href="#apply">
              Get your free copy
            </a>
            <Link className="button secondary" href="/arc/signin">
              Already approved? Sign in
            </Link>
          </div>
        </div>
      </section>

      <section className="section split">
        <div>
          <p className="eyebrow">The book</p>
          <h2>A snowed-in abbey. A death in the night.</h2>
        </div>
        <div className="prose">
          <p>
            On the morning of the mid-winter feast, the Novice Master of an
            Umbrian abbey is found at the foot of the bell tower. It looks like a
            fall. The snow has closed the roads, and everyone who could explain it
            is still inside.
          </p>
          <p>
            <Link className="textLink" href="/books/the-probationers">
              More about The Probationers
            </Link>
          </p>
        </div>
      </section>

      <section className="section split">
        <div>
          <p className="eyebrow">How it works</p>
          <h2>Four steps to your copy.</h2>
        </div>
        <div className="prose">
          <ol className="arcSteps">
            {steps.map((step, index) => (
              <li className="arcStep" key={step.title}>
                <span className="arcStepNumber" aria-hidden="true">
                  {index + 1}
                </span>
                <div>
                  <p className="arcStepTitle">{step.title}</p>
                  <p>{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section split">
        <div>
          <p className="eyebrow">No strings</p>
          <h2>It&apos;s a gift.</h2>
        </div>
        <div className="prose">
          <p>
            You don&apos;t owe me anything for it. If you finish the book and want
            to say what you thought, an honest review helps other readers decide,
            and I&apos;d be grateful. A review is never a condition of getting the
            book.
          </p>
          <p>
            One request: please keep your copy to yourself. Don&apos;t share your
            sign-in link or post the text anywhere.
          </p>
        </div>
      </section>

      <section className="subscribeSection" id="apply">
        <div>
          <p className="eyebrow">Apply</p>
          <h2>Ask for your copy.</h2>
          <p className="arcApplyNote">
            Already approved?{" "}
            <Link className="textLink" href="/arc/signin">
              Sign in to your library →
            </Link>
          </p>
        </div>
        <ArcApplyForm />
      </section>

      <section className="section questions" id="questions">
        <div className="sectionHeader">
          <p className="eyebrow">Q&amp;A</p>
          <h2>Questions about the gift</h2>
        </div>
        <div className="questionList">
          {questions.map((item) => (
            <details className="questionItem" key={item.question}>
              <summary>
                <span className="questionText">{item.question}</span>
                <span className="questionIcon" aria-hidden="true" />
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
