/**
 * DAIVELLE — site configuration & catalogue
 * ------------------------------------------
 * Single source of truth for every page. Edit here, then run `npm run build`.
 *
 * Adding a product: copy an entry in PRODUCTS and change the fields.
 *   images   → names from src/assets/img/manifest.json (add new photos to
 *              scripts/optimize-images.mjs and run `npm run images`)
 *   price    → set a number (INR) to show it on the site and in Google
 *              results. Leave `null` to show "Price on request".
 *   stock    → "in" | "low" | "out"
 *   representative: true → photo is a styling reference, not Daivelle's own
 *              shoot. Replace with your own photography when available.
 */

export const SITE = {
  name: 'Daivelle',
  tagline: 'The Everyday Edit',
  url: 'https://daivelle.com',
  locale: 'en_IN',
  phone: '+91 78744 64819',
  phoneHref: '+917874464819',
  whatsapp: '917874464819',
  email: 'nidhijayantchauhan@gmail.com',
  instagram: 'https://www.instagram.com/daivelle_the_everyday_edit',
  instagramHandle: '@daivelle_the_everyday_edit',
  announcement: 'Discover Your Everyday Style — Explore the Collection',
  description:
    'Daivelle — The Everyday Edit. Thoughtfully curated women’s fashion in India: embroidered kurta sets, sarees, dresses and everyday essentials. Enquire and order on WhatsApp.'
};

export const CATEGORIES = {
  'kurta-sets': { title: 'Kurta Sets', plural: 'Kurta Sets', blurb: 'Coordinated kurta sets with palazzos, pants and dupattas — effortless ethnic wear for every day and every occasion.' },
  kurtas: { title: 'Kurtas', plural: 'Kurtas', blurb: 'Easy printed and embroidered kurtas for women, made for long days and easy styling.' },
  sarees: { title: 'Sarees', plural: 'Sarees', blurb: 'Silk and handloom-inspired sarees — modern heirlooms with woven borders and graceful drape.' },
  dresses: { title: 'Dresses', plural: 'Dresses', blurb: 'Wrap dresses, midis, maxis and shift dresses for women — from weekday ease to evening elegance.' },
  tops: { title: 'Tops & Blouses', plural: 'Tops & Blouses', blurb: 'Romantic blouses and everyday tops that pair with everything.' },
  bottoms: { title: 'Trousers', plural: 'Trousers', blurb: 'Relaxed, tailored trousers and joggers for women.' },
  layers: { title: 'Layers', plural: 'Layers', blurb: 'Light layers, cover-ups and crochet pieces to finish any look.' }
};

export const COLLECTIONS = {
  'new-arrivals': {
    title: 'New Arrivals',
    blurb: 'Fresh pieces, just landed — the newest additions to your everyday edit.',
    intro: 'The newest kurta sets, dresses and essentials at Daivelle. Each piece is chosen for comfort, quality fabric and the kind of detail that makes an ordinary day feel special.',
    image: 'olive-embroidered-kurta-set-full-length'
  },
  'everyday-essentials': {
    title: 'Everyday Essentials',
    blurb: 'Soft, breathable staples you will reach for again and again.',
    intro: 'Lightweight kurtas, easy dresses, relaxed trousers and soft layers — the comfortable women’s wardrobe essentials you will wear on repeat.',
    image: 'daivelle-everyday-knits'
  },
  'contemporary-classics': {
    title: 'Contemporary Classics',
    blurb: 'Timeless silhouettes, quietly reimagined for the modern woman.',
    intro: 'Silk sarees, anarkali sets and clean-lined dresses: timeless silhouettes reimagined for the modern Indian woman.',
    image: 'magenta-gold-silk-saree'
  },
  trending: {
    title: 'Trending Styles',
    blurb: 'The pieces everyone is talking about this season.',
    intro: 'The most-loved Daivelle styles of the season — the pieces our community keeps asking about.',
    image: 'printed-cotton-kurta-dupatta'
  }
};

export const PRODUCTS = [
  {
    id: 'olive-embroidered-kurta-set',
    name: 'Olive Embroidered Kurta Set',
    category: 'kurta-sets',
    collections: ['new-arrivals', 'trending', 'everyday-essentials'],
    price: null,
    colors: [{ name: 'Olive Green', hex: '#7A7A1F' }],
    sizes: ['L', 'XL', 'XXL'],
    stock: 'in',
    badge: 'New Arrival',
    images: [
      'olive-embroidered-kurta-set',
      'olive-embroidered-kurta-set-full-length',
      'olive-kurta-floral-embroidery-detail',
      'olive-kurta-square-neckline-detail',
      'olive-printed-palazzo-detail'
    ],
    description:
      'Grace in every detail. A sleeveless straight kurta in warm olive green, framed by a stylish square neckline with a printed border and a column of floral embroidery in rust and ivory. Paired with matching printed palazzo pants for an effortless, all-day ethnic set.',
    details: [
      'Two-piece set: kurta with matching palazzo pants',
      'Stylish square neckline with printed border',
      'Beautiful floral thread embroidery down the front panel',
      'Matching printed palazzo pants',
      'Lightweight fabric for all-day comfort',
      'Sizes available: L, XL, XXL'
    ],
    fabric: 'Lightweight, breathable fabric',
    care: 'Gentle hand wash in cold water. Dry in shade. Warm iron on reverse.',
    popularity: 98,
    added: '2026-11-28'
  },
  {
    id: 'ivory-chikankari-anarkali-set',
    name: 'Ivory Chikankari Anarkali Set',
    representative: true,
    category: 'kurta-sets',
    collections: ['new-arrivals', 'contemporary-classics'],
    price: null,
    colors: [{ name: 'Ivory Mint', hex: '#DCE3D8' }, { name: 'Ivory', hex: '#F1EADD' }],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    stock: 'in',
    badge: 'New Arrival',
    images: ['ivory-chikankari-anarkali-set', 'daivelle-hero-ivory-anarkali'],
    description:
      'A flowing tiered anarkali with delicate chikankari-inspired embroidery, finished with a sheer sequinned dupatta edged in soft gold. Made for celebrations that call for quiet elegance.',
    details: ['Anarkali with inner and dupatta', 'Tiered, flared hem', 'Sequinned sheer dupatta with gold border'],
    fabric: 'Georgette with lining',
    care: 'Dry clean recommended.',
    popularity: 84,
    added: '2026-11-20'
  },
  {
    id: 'printed-cotton-kurta-dupatta',
    name: 'Printed Cotton Kurta with Dupatta',
    representative: true,
    category: 'kurtas',
    collections: ['trending', 'everyday-essentials'],
    price: null,
    colors: [{ name: 'Coral Multi', hex: '#D9664F' }, { name: 'Emerald', hex: '#1F8A5B' }],
    sizes: ['S', 'M', 'L', 'XL'],
    stock: 'in',
    badge: 'Bestseller',
    images: ['printed-cotton-kurta-dupatta'],
    description:
      'A joyful printed cotton kurta with a contrasting emerald dupatta — easy enough for a weekday, bright enough for a weekend lunch.',
    details: ['Straight fit, calf length', 'Contrast dupatta', 'Three-quarter sleeves'],
    fabric: 'Cotton',
    care: 'Machine wash cold, gentle cycle. Wash dark colours separately.',
    popularity: 95,
    added: '2026-10-12'
  },
  {
    id: 'magenta-gold-silk-saree',
    name: 'Magenta & Gold Silk Saree',
    representative: true,
    category: 'sarees',
    collections: ['contemporary-classics', 'trending'],
    price: null,
    colors: [{ name: 'Magenta Gold', hex: '#B5245C' }],
    sizes: ['Free Size'],
    stock: 'low',
    badge: 'Limited',
    images: ['magenta-gold-silk-saree'],
    description: 'A rich magenta silk saree woven with a gold zari border and pallu, with a blouse piece.',
    details: ['Saree with blouse piece', 'Woven zari border and pallu'],
    fabric: 'Silk blend',
    care: 'Dry clean only.',
    popularity: 88,
    added: '2026-09-02'
  },
  {
    id: 'aubergine-handloom-border-saree',
    name: 'Aubergine Handloom Border Saree',
    representative: true,
    category: 'sarees',
    collections: ['contemporary-classics'],
    price: null,
    colors: [{ name: 'Aubergine', hex: '#4B2F5C' }],
    sizes: ['Free Size'],
    stock: 'in',
    images: ['aubergine-handloom-border-saree'],
    description: 'Deep aubergine with a contrasting woven border — a modern heirloom that moves from office to evening.',
    details: ['Saree with blouse piece', 'Contrast woven border'],
    fabric: 'Cotton silk blend',
    care: 'Dry clean recommended.',
    popularity: 71,
    added: '2026-08-15'
  },
  {
    id: 'floral-wrap-midi-dress',
    name: 'Floral Wrap Midi Dress',
    representative: true,
    category: 'dresses',
    collections: ['trending', 'everyday-essentials'],
    price: null,
    colors: [{ name: 'Ivory Floral', hex: '#F2ECE4' }],
    sizes: ['XS', 'S', 'M', 'L'],
    stock: 'in',
    badge: 'Bestseller',
    images: ['floral-wrap-midi-dress'],
    description: 'Ivory florals on a fluid wrap silhouette, with flutter sleeves and a tie waist that flatters every frame.',
    details: ['Wrap front with tie', 'Flutter sleeves', 'Midi length'],
    fabric: 'Viscose georgette',
    care: 'Hand wash cold.',
    popularity: 91,
    added: '2026-09-20'
  },
  {
    id: 'scarlet-belted-midi-dress',
    name: 'Scarlet Belted Midi Dress',
    representative: true,
    category: 'dresses',
    collections: ['new-arrivals', 'trending'],
    price: null,
    colors: [{ name: 'Scarlet Print', hex: '#C8222C' }],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    stock: 'in',
    badge: 'New Arrival',
    images: ['scarlet-belted-midi-dress'],
    description: 'A twirl-ready printed midi in vivid scarlet, with a wrap neckline, flutter sleeves and a statement belt to define the waist.',
    details: ['Wrap V-neckline', 'Flutter sleeves', 'Full skirt, midi length', 'Statement belt'],
    fabric: 'Printed crepe',
    care: 'Hand wash cold. Dry in shade.',
    popularity: 87,
    added: '2026-11-24'
  },
  {
    id: 'ruby-flared-maxi-dress',
    name: 'Ruby Flared Maxi Dress',
    representative: true,
    category: 'dresses',
    collections: ['trending', 'contemporary-classics'],
    price: null,
    colors: [{ name: 'Ruby', hex: '#B3122E' }],
    sizes: ['XS', 'S', 'M', 'L'],
    stock: 'low',
    images: ['ruby-flared-maxi-dress'],
    description: 'A full-skirted maxi in luminous ruby — made to twirl at every celebration.',
    details: ['Sleeveless', 'Full circle skirt', 'Floor length'],
    fabric: 'Crepe',
    care: 'Dry clean recommended.',
    popularity: 79,
    added: '2026-10-25'
  },
  {
    id: 'stone-grey-shift-dress',
    name: 'Stone Grey Shift Dress',
    representative: true,
    category: 'dresses',
    collections: ['contemporary-classics', 'everyday-essentials'],
    price: null,
    colors: [{ name: 'Stone Grey', hex: '#BDB8B1' }],
    sizes: ['S', 'M', 'L', 'XL'],
    stock: 'in',
    images: ['stone-grey-shift-dress'],
    description: 'A clean-lined shift in textured stone grey. Polished for meetings, relaxed for brunch.',
    details: ['Round neck, cap sleeves', 'Knee length'],
    fabric: 'Textured cotton blend',
    care: 'Machine wash cold.',
    popularity: 58,
    added: '2026-07-18'
  },
  {
    id: 'plum-off-shoulder-dress',
    name: 'Plum Off-Shoulder Dress',
    representative: true,
    category: 'dresses',
    collections: ['contemporary-classics'],
    price: null,
    colors: [{ name: 'Plum', hex: '#5A1E46' }],
    sizes: ['S', 'M', 'L'],
    stock: 'out',
    images: ['plum-off-shoulder-dress'],
    description: 'A sculpted off-shoulder neckline in deep plum. An evening classic.',
    details: ['Off-shoulder neckline', 'Fitted bodice'],
    fabric: 'Stretch crepe',
    care: 'Dry clean only.',
    popularity: 62,
    added: '2026-06-11'
  },
  {
    id: 'blush-ruffle-sleeve-blouse',
    name: 'Blush Ruffle-Sleeve Blouse',
    representative: true,
    category: 'tops',
    collections: ['new-arrivals', 'trending'],
    price: null,
    colors: [{ name: 'Blush Dot', hex: '#E9C9CF' }],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    stock: 'in',
    images: ['blush-ruffle-sleeve-blouse'],
    description: 'Romantic volume in a soft polka-dot print, with dramatic ruffled sleeves.',
    details: ['Off-shoulder ruffle sleeves', 'Relaxed fit'],
    fabric: 'Cotton voile',
    care: 'Hand wash cold.',
    popularity: 74,
    added: '2026-11-15'
  },
  {
    id: 'crochet-fringe-cover-up',
    name: 'Crochet Fringe Cover-Up',
    representative: true,
    category: 'layers',
    collections: ['everyday-essentials'],
    price: null,
    colors: [{ name: 'Cream', hex: '#EFE6D6' }],
    sizes: ['Free Size'],
    stock: 'in',
    images: ['crochet-fringe-cover-up'],
    description: 'An airy crochet poncho with a soft fringe hem — throw it over a tee, a slip dress, or a kurta.',
    details: ['Open-knit crochet', 'V-neck', 'Fringe hem'],
    fabric: 'Cotton yarn',
    care: 'Hand wash cold, dry flat.',
    popularity: 64,
    added: '2026-11-10'
  },
  {
    id: 'blush-tailored-joggers',
    name: 'Blush Tailored Joggers',
    representative: true,
    category: 'bottoms',
    collections: ['everyday-essentials'],
    price: null,
    colors: [{ name: 'Blush', hex: '#D6B4A3' }],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    stock: 'in',
    images: ['blush-tailored-joggers'],
    description: 'Relaxed through the leg with a polished patch-pocket finish — the comfort of joggers, the ease of tailoring.',
    details: ['High-rise waist', 'Elasticated cuffs', 'Patch pockets'],
    fabric: 'Viscose crepe',
    care: 'Machine wash cold, gentle cycle.',
    popularity: 69,
    added: '2026-10-01'
  }
];

export const FAQS = [
  ['How do I order from Daivelle?', 'Simply message us on WhatsApp at +91 78744 64819 or on Instagram with the piece and size you love. We confirm availability, price and delivery details with you personally before you pay.'],
  ['What sizes are available?', 'Sizes vary by piece and are listed on every product page. Our Olive Embroidered Kurta Set, for example, is available in L, XL and XXL. Not sure of your size? Message us and we’ll help you choose.'],
  ['How does delivery work?', 'Share your pin code when you enquire and we’ll confirm delivery options, charges and timelines for your location before you place your order.'],
  ['What kind of clothing does Daivelle offer?', 'Daivelle curates everyday and occasion fashion for women: embroidered kurta sets with palazzos, kurtas, sarees, dresses, tops and easy layers — all chosen for comfort, quality and timeless style.'],
  ['Where can I see the latest arrivals?', 'Browse our New Arrivals page and follow @daivelle_the_everyday_edit on Instagram, where every new drop appears first.']
];
