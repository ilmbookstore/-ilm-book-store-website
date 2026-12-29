export interface DefaultHeroBookVolume {
  position: 1 | 2 | 3 | 4;
  title: string;
  author: string;
  coverSrc: string;
  coverAlt: string;
  theme: 'emerald' | 'cream' | 'navy' | 'beige';
  titleZoneClass: string;
  titleColorClass: string;
}

export const DEFAULT_HERO_TRENDING_BOOKS: DefaultHeroBookVolume[] = [
  {
    position: 1,
    title: 'Tafsir Ibn Kathir',
    author: 'Imam Ibn Kathir',
    coverSrc: '/images/hero/tafsir-cover.jpg',
    coverAlt: 'Tafsir Ibn Kathir deep green embossed leather Islamic hardcover book',
    theme: 'emerald',
    titleZoneClass: 'bottom-[15%] inset-x-[21%] h-[16%] flex items-center justify-center',
    titleColorClass: 'text-[#F7E7B8]',
  },
  {
    position: 2,
    title: 'Sahih al-Bukhari',
    author: 'Imam Muhammad al-Bukhari',
    coverSrc: '/images/hero/bukhari-cover.jpg',
    coverAlt: 'Sahih al-Bukhari cream linen and gold Islamic hardcover book',
    theme: 'cream',
    titleZoneClass: 'bottom-[16%] inset-x-[17%] h-[22%] flex items-center justify-center',
    titleColorClass: 'text-[#123A2C]',
  },
  {
    position: 3,
    title: 'Seerah of the Prophet ﷺ',
    author: 'Classical Prophetic Biography',
    coverSrc: '/images/hero/seerah-cover.jpg',
    coverAlt: 'Seerah of the Prophet navy blue hardcover book with gold mosque dome',
    theme: 'navy',
    titleZoneClass: 'bottom-[14%] inset-x-[16%] h-[24%] flex items-center justify-center',
    titleColorClass: 'text-[#F6E4AC]',
  },
  {
    position: 4,
    title: 'The History of Islam',
    author: 'Islamic Historical Collection',
    coverSrc: '/images/hero/history-cover.jpg',
    coverAlt: 'The History of Islam warm beige Islamic architectural hardcover book',
    theme: 'beige',
    titleZoneClass: 'bottom-[14%] inset-x-[18%] h-[22%] flex items-center justify-center',
    titleColorClass: 'text-[#143729]',
  },
];
