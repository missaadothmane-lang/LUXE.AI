import Link from "next/link";
import CuratedSpaces from "./components/CuratedSpaces";
import AiRecommendations from "./components/AiRecommendations";
import TrendingNow from "./components/TrendingNow";
import Footer from "./components/Footer";
import FadeImage from "./components/FadeImage";
import ClothingGallery from "./components/ClothingGallery";

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative flex h-[580px] items-center overflow-hidden bg-slate-900">
        <FadeImage
          src="/images/hero-suit.jpg"
          alt=""
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-black/50" />
        <div className="relative mx-auto w-full max-w-6xl px-6">
          <span className="mb-5 inline-block rounded-full border border-white/30 px-3 py-1 text-[10px] font-medium uppercase tracking-widest text-white/70">
            AI-Curated Collection
          </span>
          <h1 className="mb-4 max-w-lg text-[40px] font-medium leading-[1.15] text-white">
            Intelligent Luxury,{" "}
            <br />
            Tailored for You.
          </h1>
          <p className="mb-8 max-w-sm text-[13px] leading-relaxed text-white/60">
            Our neural engine analyzes your style preferences to curate a
            gallery of essentials that define your personal aesthetic.
          </p>
          <div className="flex gap-3">
  <Link
    href="/style-quiz"
    style={{ textDecoration: "none" }}
    className="rounded-lg border border-white/50 px-5 py-2.5 text-[13px] font-medium text-white backdrop-blur-sm transition hover:bg-white hover:!text-black"
  >
    Style Quiz
  </Link>
  <Link
    href="/products"
    style={{ textDecoration: "none" }}
    className="rounded-lg border border-white/50 px-5 py-2.5 text-[13px] font-medium text-white backdrop-blur-sm transition hover:bg-white hover:!text-black"
  >
    All Products
  </Link>
</div>
        </div>
      </section>

      <ClothingGallery />

      <CuratedSpaces />
      <AiRecommendations />

      <TrendingNow />

      <Footer />
    </>
  );
}
