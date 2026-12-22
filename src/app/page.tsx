import { Images, Languages, ShieldCheck, Tag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import HeroStageLoader from "@/components/HeroStageLoader";
import Logo from "@/components/Logo";
import { brand } from "@/config/brand";
import { SHOP_TYPES, samplePhotoSrc, type ShopType } from "@/lib/ad";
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
  { title: "homeStep1", text: "homeStep1Text" },
  { title: "homeStep2", text: "homeStep2Text" },
  { title: "homeStep3", text: "homeStep3Text" },
] as const satisfies readonly { title: TextKey; text: TextKey }[];

const POINTS = [
  { icon: Languages, title: "homePoint1", text: "homePoint1Text" },
  { icon: Tag, title: "homePoint2", text: "homePoint2Text" },
  { icon: ShieldCheck, title: "homePoint3", text: "homePoint3Text" },
  { icon: Images, title: "homePoint4", text: "homePoint4Text" },
] as const satisfies readonly { icon: unknown; title: TextKey; text: TextKey }[];

/** Step numbers in the reader's own digits: ១ ២ ៣ in Khmer. */
const stepNumber = (n: number, lang: Lang) => (lang === "km" ? String.fromCharCode(0x17e0 + n) : String(n));

export default async function Home({ searchParams }: Props) {
  const lang = langFrom((await searchParams).lang);
  const say = (key: TextKey) => t(key, lang);
  const start = (
    <Link href={createLink(lang)} data-testid="home-start"
      className="press inline-flex min-h-13 items-center justify-center gap-2.5 rounded-lg bg-ink px-7 text-lg font-bold text-white hover:bg-black">
      {say("homeStart")}
    </Link>
  );

  return (
    <div lang={lang} className="min-h-dvh bg-white">
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-white/90 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3 px-4 py-2 max-[319px]:gap-1 max-[319px]:px-2 lg:px-10">
          <Logo className="text-lg max-[319px]:text-sm" />
          <Link href={lang === "km" ? "/?lang=en" : "/"} hrefLang={lang === "km" ? "en" : "km"} data-testid="home-lang"
            className="press flex min-h-11 items-center rounded-lg px-3 font-bold hover:bg-ink/5">
            {lang === "km" ? "English" : "ខ្មែរ"}
          </Link>
        </div>
      </header>

      <main>
        <section className="grid lg:min-h-[calc(100dvh-61px)] lg:grid-cols-[46%_54%]">
          <div className="flex flex-col justify-center px-4 py-12 lg:py-16 lg:pr-28 lg:pl-10 xl:pl-[max(2.5rem,calc((100vw-80rem)/2))]">
            <h1 className="max-w-[34rem] text-[2rem] font-bold leading-[1.5] sm:text-5xl sm:leading-[1.45]">{brand.tagline[lang]}</h1>
            <p className="mt-5 max-w-[32rem] text-lg text-ink/65 sm:text-xl">{say("homeIntro")}</p>
            <div className="mt-8">{start}</div>
            <p className="mt-3 text-sm text-ink/55">{say("homeNoSignup")}</p>
          </div>
          <figure className="relative min-w-0" data-testid="home-examples">
            <div className="aspect-[4/5] sm:aspect-[4/3] lg:aspect-auto lg:h-full">
              <HeroStageLoader lang={lang} />
            </div>
            <figcaption className="px-4 pt-2 text-xs text-ink/55 lg:absolute lg:top-3 lg:right-4 lg:rounded lg:bg-black/45 lg:px-2 lg:py-0.5 lg:text-white">
              {say("homeExamples")}
            </figcaption>
          </figure>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-20 lg:px-10" aria-labelledby="choose-shop">
          <h2 id="choose-shop" className="text-3xl font-bold leading-[1.5]">{say("homeChooseShop")}</h2>
          <ul className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-3">
            {SHOP_TYPES.map((shop) => (
              <li key={shop}>
                <Link href={createLink(lang, shop)} data-testid={`home-shop-${shop}`} className="group block">
                  <span className="block overflow-hidden bg-ink/5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={samplePhotoSrc(shop)} alt="" loading="lazy" width={1024} height={1280}
                      className="aspect-[4/5] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]" />
                  </span>
                  <span className="mt-3 flex items-baseline justify-between gap-3">
                    <span className="text-xl font-bold">{say(shop)}</span>
                    <span className="font-bold text-brand underline-offset-4 group-hover:underline">{say("homeShopCta")}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-ink/55">{say("homeShopPhotoNote")}</p>
        </section>

        <section className="border-t border-ink/10" aria-labelledby="how">
          <div className="mx-auto max-w-7xl px-4 py-20 lg:px-10">
            <h2 id="how" className="text-3xl font-bold leading-[1.5]">{say("homeHow")}</h2>
            <ol className="mt-10 grid gap-10 sm:grid-cols-3 sm:gap-8">
              {STEPS.map(({ title, text }, i) => (
                <li key={title} className="border-t-2 border-ink pt-5">
                  <span className="block text-5xl font-bold leading-none">{stepNumber(i + 1, lang)}</span>
                  <h3 className="mt-5 text-xl font-bold">{say(title)}</h3>
                  <p className="mt-2 max-w-[22rem] text-ink/65">{say(text)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-paper" aria-labelledby="why">
          <div className="mx-auto max-w-7xl px-4 py-20 lg:px-10">
            <h2 id="why" className="text-3xl font-bold leading-[1.5]">{say("homeWhy")}</h2>
            <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {POINTS.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <Icon aria-hidden size={24} strokeWidth={1.75} />
                  <h3 className="mt-4 text-lg font-bold">{say(title)}</h3>
                  <p className="mt-1 text-ink/65">{say(text)}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="grid sm:h-[32rem] sm:grid-cols-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={samplePhotoSrc("cosmetics")} alt="" loading="lazy" width={1024} height={1280} className="aspect-[4/3] w-full object-cover sm:aspect-auto sm:h-full" />
          <div className="flex flex-col items-start justify-center gap-6 px-4 py-16 sm:px-12">
            <p className="max-w-[26rem] text-3xl font-bold leading-[1.5]">{brand.tagline[lang]}</p>
            {start}
          </div>
        </section>
      </main>

      <footer className="flex justify-center border-t border-ink/10 py-6 text-sm">
        <Logo size={24} />
      </footer>
    </div>
  );
}
