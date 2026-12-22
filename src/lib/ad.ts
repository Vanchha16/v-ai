import type { Currency } from "./price";

export const SHOP_TYPES = ["food", "clothing", "cosmetics"] as const;
export type ShopType = (typeof SHOP_TYPES)[number];

export const SIZES = {
  portrait: { w: 1080, h: 1350 },
  story: { w: 1080, h: 1920 },
} as const;
export type SizeId = keyof typeof SIZES;

/** Everything on the poster comes from here. Nothing is invented by the app. */
export interface AdData {
  shopType: ShopType;
  businessName: string;
  headline: string;
  productName: string;
  description: string;
  details: string;
  price: string;
  originalPrice: string;
  currency: Currency;
  promotion: string;
  phone: string;
  telegram: string;
  location: string;
}

/** Longest text allowed in each form field. The server checks the same limits. */
export const FIELD_MAX = {
  businessName: 80,
  headline: 120,
  productName: 80,
  description: 200,
  details: 120,
  price: 20,
  originalPrice: 20,
  promotion: 120,
  phone: 40,
  telegram: 60,
  location: 120,
} as const satisfies Record<Exclude<keyof AdData, "shopType" | "currency">, number>;

export interface PhotoView {
  src: string;
  isSample: boolean;
  zoom: number;
  /** 0 = left or top, 1 = right or bottom. */
  x: number;
  y: number;
}

/** Realistic sample photos, made with an AI image tool. Only for examples; a poster cannot be downloaded with one. */
export const samplePhotoSrc = (shop: ShopType) => `/samples/${shop}.jpg`;

/** Sample shops are made up. They only show what a finished poster looks like. */
export const SAMPLES: Record<ShopType, AdData> = {
  food: {
    shopType: "food",
    businessName: "ហាងកាហ្វេ ផ្កាឈូក",
    headline: "ត្រជាក់ចិត្ត ពេលរសៀល",
    productName: "កាហ្វេទឹកដោះគោទឹកកក",
    description: "កាហ្វេក្រអូប ផ្អែមល្មម ធ្វើថ្មីរាល់កែវ",
    details: "បើកម៉ោង 6 ព្រឹក ដល់ 8 យប់",
    price: "1.50",
    originalPrice: "2.00",
    currency: "USD",
    promotion: "ទិញ 2 កែវ ថែម 1 កែវ",
    phone: "012 345 678",
    telegram: "@phkachhouk",
    location: "ទួលគោក ភ្នំពេញ",
  },
  clothing: {
    shopType: "clothing",
    businessName: "សុភា ហ្វេសិន",
    headline: "ស្លៀកស្រួល មើលទៅស្អាត",
    productName: "អាវយឺតកប្បាស",
    description: "សាច់ក្រណាត់ទន់ ពាក់បានរាល់ថ្ងៃ",
    details: "S  M  L  XL",
    price: "8",
    originalPrice: "12",
    currency: "USD",
    promotion: "ដឹកជញ្ជូនឥតគិតថ្លៃក្នុងភ្នំពេញ",
    phone: "098 765 432",
    telegram: "@sopheafashion",
    location: "ផ្សារទួលទំពូង ភ្នំពេញ",
  },
  cosmetics: {
    shopType: "cosmetics",
    businessName: "មាលា ប៊ូធី",
    headline: "ថែរក្សាស្បែក ជារៀងរាល់ថ្ងៃ",
    productName: "សេរ៉ូមផ្តល់សំណើម",
    description: "សាច់ស្រាល មិនស្អិត ងាយជ្រាប",
    details: "ចំណុះ 30 ml",
    price: "38000",
    originalPrice: "48000",
    currency: "KHR",
    promotion: "ថែមម៉ាស 1 សន្លឹក",
    phone: "077 112 233",
    telegram: "@mealeabeauty",
    location: "បឹងកេងកង ភ្នំពេញ",
  },
};
