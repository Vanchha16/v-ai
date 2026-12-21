import { ArrowRight, Camera, Download, Images, Languages, PenLine, ShieldCheck, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import ExamplePostersLoader from "@/components/ExamplePostersLoader";
import { brand } from "@/config/brand";
import { SHOP_TYPES, type ShopType } from "@/lib/ad";
import { langFrom, t, type Lang, type TextKey } from "@/lib/i18n";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const lang = langFrom((await searchParams).lang);
  return { title: `${brand.name} | ${brand.tagline[lang]}`, description: t("homeIntro", lang) };
}

const createLink = (lang: Lang, shop?: ShopType) => {
  const query = new URLSearchParams();
  if (shop) query.set("shop", shop);
  if (lang === "en") query.set("lang", "en");
  const text = query.toString();
  return text ? `/create?${text}` : "/create";
};

const STEPS = [
  { icon: Camera, title: "homeStep1", text: "homeStep1Text" },
  { icon: PenLine, title: "homeStep2", text: "homeStep2Text" },
  { icon: Download, title: "homeStep3", text: "homeStep3Text" },
] as const satisfies readonly { icon: unknown; title: TextKey; text: TextKey }[];

const POINTS = [
  { icon: Languages, title: "homePoint1", text: "homePoint1Text" },
  { icon: Tag, title: "homePoint2", text: "homePoint2Text" },
  { icon: ShieldCheck, title: "homePoint3", text: "homePoint3Text" },
  { icon: Images, title: "homePoint4", text: "homePoint4Text" },
] as const satisfies readonly { icon: unknown; title: TextKey; text: TextKey }[];

export default async function Home({ searchParams }: Props) {
  const lang = langFrom((await searchParams).lang);
  const say = (key: TextKey) => t(key, lang);
  const start = (
    <Link href={createLink(lang)} data-testid="home-start"
      className="inline-flex min-h-13 items-center justify-center gap-2 rounded-lg bg-brand px-6 text-lg font-bold text-white shadow-md hover:brightness-110">
      {say("homeStart")} <ArrowRight aria-hidden size={22} />
    </Link>
  );

  return (
    <div lang={lang} className="min-h-dvh">
      <header className="border-b border-ink/15 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2">
          <p className="text-lg font-bold text-brand">{brand.name}</p>
          <Link href={lang === "km" ? "/?lang=en" : "/"} hrefLang={lang === "km" ? "en" : "km"} data-testid="home-lang"
            className="flex min-h-11 items-center rounded-lg px-3 font-bold hover:bg-paper">
            {lang === "km" ? "English" : "ខ្មែរ"}
          </Link>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 lg:grid-cols-[1fr_auto] lg:py-16">
          <div className="max-w-xl">
            <h1 className="text-3xl font-bold leading-snug text-ink sm:text-4xl">{brand.tagline[lang]}</h1>
            <p className="mt-4 text-lg text-ink/80">{say("homeIntro")}</p>
            <div className="mt-6 flex flex-col items-start gap-2">
              {start}
              <p className="text-sm text-ink/70">{say("homeNoSignup")}</p>
            </div>
          </div>
          <figure className="min-w-0">
            <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-3 lg:mx-0 lg:px-0" data-testid="home-examples">
              <ExamplePostersLoader />
            </div>
            <figcaption className="text-sm text-ink/70">{say("homeExamples")}</figcaption>
          </figure>
        </section>

        <section className="bg-white py-10" aria-labelledby="choose-shop">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="choose-shop" className="text-2xl font-bold">{say("homeChooseShop")}</h2>
            <ul className="mt-5 grid gap-4 sm:grid-cols-3">
              {SHOP_TYPES.map((shop) => (
                <li key={shop}>
                  <Link href={createLink(lang, shop)} data-testid={`home-shop-${shop}`}
                    className="group flex h-full flex-col overflow-hidden rounded-xl border border-ink/15 bg-paper hover:border-brand">
                    {/* Sample pictures are SVG drawings, so a plain img is enough. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/samples/${shop}.svg`} alt="" className="aspect-[4/3] w-full object-cover" />
                    <span className="flex flex-1 items-center justify-between gap-2 p-4">
                      <span className="text-lg font-bold">{say(shop)}</span>
                      <span className="flex items-center gap-1 font-bold text-brand">
                        {say("homeShopCta")} <ArrowRight aria-hidden size={18} className="transition-transform group-hover:translate-x-1" />
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-10" aria-labelledby="how">
          <h2 id="how" className="text-2xl font-bold">{say("homeHow")}</h2>
          <ol className="mt-5 grid gap-4 sm:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="rounded-xl bg-white p-5 shadow-sm">
                <span className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand font-bold text-white">{i + 1}</span>
                  <Icon aria-hidden size={24} className="text-brand" />
                </span>
                <h3 className="mt-3 text-lg font-bold">{say(title)}</h3>
                <p className="mt-1 text-ink/80">{say(text)}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-brand py-10 text-white" aria-labelledby="why">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="why" className="text-2xl font-bold">{say("homeWhy")}</h2>
            <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {POINTS.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <Icon aria-hidden size={28} className="text-gold" />
                  <h3 className="mt-2 text-lg font-bold">{say(title)}</h3>
                  <p className="mt-1 text-white/85">{say(text)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-12 text-center">
          <p className="text-xl font-bold">{brand.tagline[lang]}</p>
          {start}
        </section>
      </main>

      <footer className="border-t border-ink/15 py-6 text-center text-sm text-ink/70">{brand.name}</footer>
    </div>
  );
}
