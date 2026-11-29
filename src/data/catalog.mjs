/**
 * DAIVELLE — site configuration & catalogue
 * ------------------------------------------
 * Single source of truth for every page. Edit here, then run `npm run build`.
 * Daivelle shows Indian ethnic wear only: kurta sets, suits, anarkalis, lehengas.
 *
 * Adding a product: copy an entry in PRODUCTS and change the fields.
 *   images   → names from src/assets/img/manifest.json (add new photos to
 *              scripts/optimize-images.mjs and run `npm run images`)
 *   price    → optional number (INR). Shown on the site and in Google results
 *              when set; leave `null` to show no price.
 *   collections → internal tags, only used to pick "You may also love" pieces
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
  announcement: 'Discover Your Everyday Style — Enquire on WhatsApp +91 78744 64819',
  description:
    'Daivelle — The Everyday Edit. Thoughtfully curated Indian ethnic wear for women: kurta sets, suits with dupatta, anarkalis and lehengas. Enquire on WhatsApp.'
};

export const CATEGORIES = {
  'kurta-sets': { title: 'Kurta Sets', plural: 'Kurta Sets' },
  suits: { title: 'Suits', plural: 'Suits' },
  anarkalis: { title: 'Anarkalis', plural: 'Anarkalis' },
  lehengas: { title: 'Lehengas', plural: 'Lehengas' }
};

export const PRODUCTS = [
  {
    id: 'sage-floral-anarkali-kurta-set',
    name: 'Sage Floral Anarkali Kurta Set',
    representative: true,
    category: 'anarkalis',
    collections: ['everyday', 'festive-lite'],
    price: null,
    colors: [{ name: 'Sage Green with Coral Florals', hex: '#6F8A7A' }],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: 'in',
    badge: 'New Arrival',
    images: ['sage-floral-anarkali-kurta-set', 'sage-floral-anarkali-kurta-set-garden'],
    description:
      'A flared anarkali kurta in soft sage, scattered with coral block-print florals and finished with an ivory lace V-neckline. Paired with crisp white pants for an easy, graceful everyday look.',
    details: ['Flared anarkali silhouette', 'Ivory lace-trimmed V-neckline', 'Three-quarter sleeves', 'Paired with straight white pants'],
    fabric: 'Printed cotton',
    care: 'Gentle hand wash in cold water. Dry in shade. Warm iron on reverse.',
    popularity: 97,
    added: '2026-11-28'
  },
  {
    id: 'lilac-floral-kurta-set',
    name: 'Lilac Floral Kurta Set with Dupatta',
    representative: true,
    category: 'kurta-sets',
    collections: ['everyday'],
    price: null,
    colors: [{ name: 'Lilac & Ivory', hex: '#C9B6D9' }],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: 'in',
    badge: 'New Arrival',
    images: ['lilac-floral-kurta-set'],
    description:
      'A straight kurta in a delicate lilac floral print with embroidered placket detailing, matching pants and a soft printed dupatta — fresh, light and made for long days.',
    details: ['Three-piece set: kurta, pants and dupatta', 'Embroidered placket and neckline', 'Straight fit, calf length', 'Printed dupatta with tassel edges'],
    fabric: 'Cotton blend',
    care: 'Gentle hand wash in cold water. Dry in shade.',
    popularity: 93,
    added: '2026-11-26'
  },
  {
    id: 'ivory-chikankari-anarkali-set',
    name: 'Ivory Chikankari Anarkali Set',
    representative: true,
    category: 'anarkalis',
    collections: ['festive-lite', 'festive'],
    price: null,
    colors: [{ name: 'Ivory Mint', hex: '#DCE3D8' }],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    stock: 'in',
    badge: 'Bestseller',
    images: ['ivory-chikankari-anarkali-set', 'daivelle-hero-ivory-anarkali'],
    description:
      'A flowing tiered anarkali with delicate chikankari-inspired embroidery, finished with a sheer sequinned dupatta edged in soft gold. Made for celebrations that call for quiet elegance.',
    details: ['Anarkali with inner and dupatta', 'Chikankari-inspired embroidery', 'Tiered, flared hem', 'Sequinned sheer dupatta with gold border'],
    fabric: 'Georgette with lining',
    care: 'Dry clean recommended.',
    popularity: 95,
    added: '2026-11-20'
  },
  {
    id: 'blush-pink-embroidered-suit',
    name: 'Blush Pink Embroidered Suit',
    representative: true,
    category: 'suits',
    collections: ['festive-lite', 'festive'],
    price: null,
    colors: [{ name: 'Blush Pink', hex: '#EBC4BC' }],
    sizes: ['S', 'M', 'L', 'XL'],
    stock: 'in',
    images: ['blush-pink-embroidered-suit'],
    description:
      'A tonal blush suit with shimmering embroidered stripes, straight pants and a soft matching dupatta — understated, luminous and perfect for day functions.',
    details: ['Three-piece set: kurta, pants and dupatta', 'Tonal embroidered stripes', 'Straight-cut kurta', 'Matching sheer dupatta'],
    fabric: 'Chanderi blend',
    care: 'Dry clean recommended.',
    popularity: 90,
    added: '2026-11-18'
  },
  {
    id: 'rose-pink-brocade-suit',
    name: 'Rose Pink Brocade Suit with Dupatta',
    representative: true,
    category: 'suits',
    collections: ['festive'],
    price: null,
    colors: [{ name: 'Rose Pink & Gold', hex: '#B8456E' }],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    stock: 'in',
    badge: 'Bestseller',
    images: ['rose-pink-brocade-suit'],
    description:
      'Rich rose pink woven with gold brocade motifs, paired with matching pants and a gold-bordered dupatta. A festive classic that feels effortless to wear.',
    details: ['Three-piece set: kurta, pants and dupatta', 'Woven gold brocade motifs', 'Gold-bordered dupatta', 'Straight fit'],
    fabric: 'Silk blend brocade',
    care: 'Dry clean only.',
    popularity: 92,
    added: '2026-11-12'
  },
  {
    id: 'wine-brocade-kurta-set',
    name: 'Wine Brocade Kurta Set',
    representative: true,
    category: 'kurta-sets',
    collections: ['festive'],
    price: null,
    colors: [{ name: 'Wine & Gold', hex: '#6E2440' }],
    sizes: ['S', 'M', 'L', 'XL'],
    stock: 'low',
    images: ['wine-brocade-kurta-set'],
    description:
      'A deep wine kurta woven with gold brocade, worn with contrast magenta pants and a matching dupatta. Jewel tones for evenings and celebrations.',
    details: ['Three-piece set: kurta, pants and dupatta', 'All-over gold brocade weave', 'Contrast magenta pants', 'Gold-edged dupatta'],
    fabric: 'Silk blend brocade',
    care: 'Dry clean only.',
    popularity: 85,
    added: '2026-11-05'
  },
  {
    id: 'printed-cotton-kurta-dupatta',
    name: 'Printed Cotton Kurta with Dupatta',
    representative: true,
    category: 'kurta-sets',
    collections: ['everyday'],
    price: null,
    colors: [{ name: 'Coral Multi with Emerald', hex: '#D9664F' }],
    sizes: ['S', 'M', 'L', 'XL'],
    stock: 'in',
    images: ['printed-cotton-kurta-dupatta'],
    description:
      'A joyful printed cotton kurta with a contrasting emerald dupatta — easy enough for a weekday, bright enough for a weekend lunch.',
    details: ['Straight fit, calf length', 'Contrast emerald dupatta', 'Three-quarter sleeves'],
    fabric: 'Cotton',
    care: 'Machine wash cold, gentle cycle. Wash dark colours separately.',
    popularity: 88,
    added: '2026-10-12'
  },
  {
    id: 'marigold-lehenga-dupatta',
    name: 'Marigold Lehenga with Dupatta',
    representative: true,
    category: 'lehengas',
    collections: ['festive'],
    price: null,
    colors: [{ name: 'Marigold & Peach', hex: '#E9A93B' }],
    sizes: ['S', 'M', 'L', 'XL'],
    stock: 'in',
    images: ['marigold-lehenga-dupatta'],
    description:
      'A sunny marigold lehenga with a peach dupatta and delicate embellishment — made for haldi mornings, mehendi afternoons and festive gatherings.',
    details: ['Flared lehenga skirt', 'Embellished blouse', 'Ombré peach dupatta'],
    fabric: 'Georgette',
    care: 'Dry clean only.',
    popularity: 83,
    added: '2026-10-28'
  },
  {
    id: 'red-gold-bridal-lehenga',
    name: 'Red & Gold Bridal Lehenga',
    representative: true,
    category: 'lehengas',
    collections: ['festive'],
    price: null,
    colors: [{ name: 'Red & Gold', hex: '#B3122E' }],
    sizes: ['Made to measure'],
    stock: 'in',
    badge: 'Occasion',
    images: ['red-gold-bridal-lehenga'],
    description:
      'A classic red and gold lehenga with rich zari embroidery, an embellished blouse and a sheer gold-edged dupatta. Timeless bridal and celebration wear.',
    details: ['Lehenga, blouse and dupatta', 'Heavy zari and sequin embroidery', 'Sheer dupatta with embroidered border', 'Made to measure on request'],
    fabric: 'Silk with net dupatta',
    care: 'Dry clean only.',
    popularity: 80,
    added: '2026-10-20'
  }
];

export const FAQS = [
  ['How do I order from Daivelle?', 'Simply message us on WhatsApp at +91 78744 64819 or on Instagram with the piece you love. We confirm availability, sizing, price and delivery details with you personally before you pay.'],
  ['What sizes are available?', 'Sizes vary by piece and are listed on every product page. Not sure of your size? Message us and we’ll help you choose.'],
  ['How does delivery work?', 'Share your pin code when you enquire and we’ll confirm delivery options, charges and timelines for your location before you place your order.'],
  ['What kind of clothing does Daivelle offer?', 'Daivelle curates Indian ethnic wear for women: kurta sets, suits with dupattas, anarkalis and lehengas — chosen for comfort, quality fabric and timeless style.'],
  ['Where can I see the latest arrivals?', 'Browse our Collection page and follow @daivelle_the_everyday_edit on Instagram, where every new piece appears first.']
];
