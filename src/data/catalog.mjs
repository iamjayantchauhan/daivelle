/**
 * DAIVELLE: site configuration & catalogue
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
 *   arrival  → optional { portrait, detail, note }. Shows the piece in the New
 *              Arrivals section at the top of the home page (two newest by
 *              `added`). portrait = text-free 3:4 photo, detail = square
 *              fabric close-up, note = short line under the name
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
  announcement: 'Discover Your Everyday Style · Enquire on WhatsApp +91 78744 64819',
  description:
    'Daivelle, The Everyday Edit. Thoughtfully curated Indian ethnic wear for women: kurta sets, suits with dupatta, anarkalis and lehengas. Enquire on WhatsApp.'
};

export const CATEGORIES = {
  'kurta-sets': { title: 'Kurta Sets', plural: 'Kurta Sets' },
  kurtis: { title: 'Short Kurtis', plural: 'Short Kurtis' },
  suits: { title: 'Suits', plural: 'Suits' },
  anarkalis: { title: 'Anarkalis', plural: 'Anarkalis' },
  lehengas: { title: 'Lehengas', plural: 'Lehengas' }
};

export const PRODUCTS = [
  {
    id: 'olive-embroidered-palazzo-set-dupatta',
    name: 'Olive Embroidered Palazzo Set with Dupatta',
    category: 'kurta-sets',
    collections: ['festive-lite', 'three-piece'],
    price: null,
    colors: [{ name: 'Olive Green', hex: '#7C7A16' }],
    sizes: ['Ask us for sizes'],
    stock: 'in',
    badge: 'New Arrival',
    images: ['olive-embroidered-palazzo-set-dupatta', 'olive-embroidered-palazzo-set-dupatta-portrait'],
    arrival: {
      portrait: 'olive-embroidered-palazzo-set-dupatta-portrait',
      detail: 'olive-embroidered-palazzo-set-dupatta-detail',
      note: 'Scalloped dupatta, colourful threadwork'
    },
    description:
      'An olive green kurta with colourful embroidery at the neckline, sleeves and hem, paired with flowing palazzo pants and a scalloped, embroidered dupatta. Lightweight, graceful and easy to wear.',
    details: ['Three-piece set: kurta, palazzo and dupatta', 'Embroidered neckline, sleeves and hem', 'Scalloped dupatta with embroidered border', 'Lightweight, for everyday elegance'],
    popularity: 102,
    added: '2026-12-19'
  },
  {
    id: 'emerald-bandhani-kurta-set-dupatta',
    name: 'Emerald Bandhani Kurta Set with Dupatta',
    category: 'kurta-sets',
    collections: ['everyday', 'printed', 'three-piece'],
    price: null,
    colors: [{ name: 'Emerald Green', hex: '#0F3D30' }],
    sizes: ['Ask us for sizes'],
    stock: 'in',
    badge: 'New Arrival',
    images: ['emerald-bandhani-kurta-set-dupatta', 'emerald-bandhani-kurta-set-dupatta-portrait'],
    arrival: {
      portrait: 'emerald-bandhani-kurta-set-dupatta-portrait',
      detail: 'emerald-bandhani-kurta-set-dupatta-detail',
      note: 'Floral bandhani, sheer striped dupatta'
    },
    description:
      'A deep emerald kurta with an ivory bandhani print in floral medallions, paired with matching straight pants and a sheer striped dupatta with a tasselled edge. Lightweight and made for every day.',
    details: ['Three-piece set: kurta, pants and dupatta', 'Bandhani print with floral medallions', 'Sheer striped dupatta with tassels', 'Lightweight, for everyday elegance'],
    popularity: 101,
    added: '2026-12-19'
  },
  {
    id: 'olive-embroidered-short-kurta-set',
    name: 'Olive Embroidered Short Kurta Set',
    category: 'kurta-sets',
    collections: ['everyday', 'two-piece', 'short'],
    price: null,
    colors: [{ name: 'Olive Green', hex: '#4F5D2A' }],
    sizes: ['Ask us for sizes'],
    stock: 'in',
    badge: 'New Arrival',
    images: ['olive-embroidered-short-kurta-set'],
    description:
      'An olive green short kurta with a colourful embroidered yoke and embroidered sleeve borders, paired with matching pants. Effortless elegance in two pieces.',
    details: ['Two-piece set: short kurta and pants', 'Embroidered yoke', 'Embroidered sleeve borders', 'Matching pants'],
    popularity: 100,
    added: '2026-12-13'
  },
  {
    id: 'plum-short-kurta-printed-pants-set',
    name: 'Plum Short Kurta with Printed Pants',
    category: 'kurta-sets',
    collections: ['everyday', 'two-piece', 'short'],
    price: null,
    colors: [{ name: 'Plum with Pink', hex: '#5E1F3D' }],
    sizes: ['Ask us for sizes'],
    stock: 'in',
    badge: 'New Arrival',
    images: ['plum-short-kurta-printed-pants-set'],
    description:
      'A flared plum short kurta with a stylish front detail and embroidered sleeves, paired with pink printed pants. Comfortable, classy and made for every day.',
    details: ['Two-piece set: short kurta and pants', 'Stylish front detail', 'Elegant embroidered sleeves', 'Pink printed pants with embroidered hem'],
    popularity: 99.5,
    added: '2026-12-13'
  },
  {
    id: 'red-embroidered-short-kurti',
    name: 'Red Embroidered Short Kurti',
    category: 'kurtis',
    collections: ['everyday', 'short'],
    price: null,
    colors: [{ name: 'Red', hex: '#9E1B32' }],
    sizes: ['Ask us for sizes'],
    stock: 'in',
    badge: 'New Arrival',
    images: ['red-embroidered-short-kurti'],
    description:
      'A red short kurti with an embroidered deer motif panel at the yoke. Lightweight and comfortable, perfect for casual and everyday wear with jeans or leggings.',
    details: ['Short kurti', 'Embroidered deer motif yoke', 'Three-quarter sleeves', 'Perfect for casual and everyday wear'],
    popularity: 98.5,
    added: '2026-12-13'
  },
  {
    id: 'purple-embroidered-short-kurti',
    name: 'Purple Embroidered Short Kurti',
    category: 'kurtis',
    collections: ['everyday', 'short'],
    price: null,
    colors: [{ name: 'Purple', hex: '#5B2C83' }],
    sizes: ['Ask us for sizes'],
    stock: 'in',
    badge: 'New Arrival',
    images: ['purple-embroidered-short-kurti'],
    description:
      'An elegant purple short kurti with white thread embroidery around the placket and scattered motifs. Lightweight and easy to pair with jeans for every day.',
    details: ['Short kurti', 'White thread embroidery', 'Embroidered placket neckline', 'Three-quarter sleeves'],
    popularity: 98,
    added: '2026-12-13'
  },
  {
    id: 'navy-printed-kurta-set-mustard-dupatta',
    name: 'Navy Printed Kurta Set with Mustard Dupatta',
    category: 'kurta-sets',
    collections: ['everyday', 'printed', 'three-piece'],
    price: null,
    colors: [{ name: 'Navy with Mustard', hex: '#1F2A44' }],
    sizes: ['M', 'L', 'XL', 'XXL'],
    stock: 'in',
    badge: 'New Arrival',
    images: ['navy-printed-kurta-set-mustard-dupatta', 'navy-printed-kurta-set-mustard-dupatta-photo'],
    description:
      'A navy kurta with a fine all-over print and an ivory lace V-yoke, paired with matching printed pants and a bright mustard printed dupatta. Easy, polished and made for every day.',
    details: ['Three-piece set: kurta, pants and dupatta', 'Ivory lace V-yoke at the neckline', 'All-over printed kurta and pants', 'Contrast mustard printed dupatta'],
    popularity: 99,
    added: '2026-12-13'
  },
  {
    id: 'green-bandhani-kurta-set',
    name: 'Green Bandhani Kurta Set',
    category: 'kurta-sets',
    collections: ['everyday', 'two-piece'],
    price: null,
    colors: [{ name: 'Bottle Green', hex: '#1E6B47' }],
    sizes: ['M', 'L', 'XL', 'XXL'],
    stock: 'in',
    badge: 'New Arrival',
    images: ['green-bandhani-kurta-set'],
    description:
      'A sleeveless bottle green kurta in an elegant bandhani print, paired with matching straight pants. Lightweight and comfortable for all-day wear. Also available in other shades.',
    details: ['Two-piece set: kurta and pants', 'Elegant bandhani print', 'Sleeveless, straight fit', 'Matching straight pants'],
    popularity: 97,
    added: '2026-12-13'
  },
  {
    id: 'teal-mandala-print-kurta-set',
    name: 'Teal Mandala Print Kurta Set with Dupatta',
    category: 'kurta-sets',
    collections: ['everyday', 'printed', 'three-piece'],
    price: null,
    colors: [{ name: 'Teal Green', hex: '#0F4C4A' }, { name: 'Maroon', hex: '#7A1F2B' }],
    sizes: ['M', 'L', 'XL', 'XXL', '3XL', '4XL'],
    stock: 'in',
    badge: 'New Arrival',
    images: ['teal-mandala-print-kurta-set'],
    description:
      'A deep teal kurta with an ivory mandala motif and printed borders, worn with matching pants and a mandala print dupatta. Available in two colours, in sizes up to 4XL.',
    details: ['Three-piece set: kurta, pants and dupatta', 'Mandala motif on the yoke', 'Printed dupatta with border', 'Also available in maroon'],
    popularity: 96,
    added: '2026-12-13'
  },
  {
    id: 'berry-thread-work-kurta-set',
    name: 'Berry Thread-Work Kurta Set with Dupatta',
    category: 'kurta-sets',
    collections: ['festive-lite', 'three-piece'],
    price: null,
    colors: [{ name: 'Berry Wine', hex: '#7B2350' }, { name: 'Bottle Green', hex: '#1E4B3A' }],
    sizes: ['M', 'L', 'XL', 'XXL'],
    stock: 'in',
    images: ['berry-thread-work-kurta-set'],
    description:
      'A rich berry kurta with flowing thread-work lines and an elegant neck design, paired with matching pants and a graceful striped dupatta. Available in two colours.',
    details: ['Three-piece set: kurta, pants and dupatta', 'Flowing thread-work design', 'Elegant neck design', 'Striped dupatta'],
    popularity: 95,
    added: '2026-12-13'
  },
  {
    id: 'mehendi-green-printed-kurta-set',
    name: 'Mehendi Green Printed Kurta Set with Dupatta',
    category: 'kurta-sets',
    collections: ['everyday', 'printed', 'three-piece'],
    price: null,
    colors: [{ name: 'Mehendi Green', hex: '#7A7A1E' }, { name: 'Mauve', hex: '#A97A90' }],
    sizes: ['M', 'L', 'XL', 'XXL'],
    stock: 'in',
    images: ['mehendi-green-printed-kurta-set'],
    description:
      'A mehendi green kurta with an intricate floral print and an elegant neckline, paired with matching pants and a graceful dupatta. Available in two colours.',
    details: ['Three-piece set: kurta, pants and dupatta', 'Intricate floral print', 'Elegant neckline', 'Also available in mauve'],
    popularity: 94,
    added: '2026-12-13'
  },
  {
    id: 'maroon-printed-kurta-set-mustard-dupatta',
    name: 'Maroon Printed Kurta Set with Mustard Dupatta',
    category: 'kurta-sets',
    collections: ['festive-lite', 'printed', 'three-piece'],
    price: null,
    colors: [{ name: 'Maroon with Mustard', hex: '#5E1A2B' }, { name: 'Navy', hex: '#1F2A44' }],
    sizes: ['M', 'L', 'XL', 'XXL'],
    stock: 'in',
    images: ['maroon-printed-kurta-set-mustard-dupatta'],
    description:
      'A maroon kurta with a geometric print and an elegant neck design, paired with matching pants and a mustard printed dupatta. Available in two colours.',
    details: ['Three-piece set: kurta, pants and dupatta', 'Geometric print', 'Elegant neck design', 'Mustard printed dupatta'],
    popularity: 93,
    added: '2026-12-13'
  },
  {
    id: 'purple-printed-kurta-set-tie-dye-dupatta',
    name: 'Purple Printed Kurta Set with Tie-Dye Dupatta',
    category: 'kurta-sets',
    collections: ['everyday', 'printed', 'three-piece'],
    price: null,
    colors: [{ name: 'Purple', hex: '#4B1D4F' }],
    sizes: ['M', 'L', 'XL', 'XXL'],
    stock: 'in',
    images: ['purple-printed-kurta-set-tie-dye-dupatta'],
    description:
      'A deep purple kurta with an ivory motif print, matching pants and a soft purple and white tie-dye dupatta. A perfect blend of style and comfort.',
    details: ['Three-piece set: kurta, pants and dupatta', 'Ivory motif print', 'Elegant neck design', 'Tie-dye dupatta'],
    popularity: 92,
    added: '2026-12-13'
  },
  {
    id: 'olive-floral-butta-kurta-set',
    name: 'Olive Floral Butta Kurta Set with Dupatta',
    category: 'kurta-sets',
    collections: ['everyday', 'printed', 'three-piece'],
    price: null,
    colors: [{ name: 'Olive Green', hex: '#4E5B2A' }],
    sizes: ['M', 'L', 'XL', 'XXL'],
    stock: 'in',
    images: ['olive-floral-butta-kurta-set'],
    description:
      'An olive green kurta with a gold floral butta print, paired with striped pants and a matching striped dupatta. Soft, breathable and easy to style.',
    details: ['Three-piece set: kurta, pants and dupatta', 'Floral butta print', 'Elegant neck design', 'Striped pants and dupatta'],
    popularity: 91,
    added: '2026-12-13'
  },
  {
    id: 'lime-embroidered-yoke-kurta-set',
    name: 'Lime Embroidered Yoke Kurta Set',
    category: 'kurta-sets',
    collections: ['everyday', 'two-piece'],
    price: null,
    colors: [{ name: 'Lime Yellow', hex: '#C9C22B' }],
    sizes: ['M', 'L', 'XL', 'XXL'],
    stock: 'in',
    images: ['lime-embroidered-yoke-kurta-set'],
    description:
      'A bright lime kurta with a colourful embroidered yoke and embroidered sleeve hems, paired with matching pants. A cheerful set for everyday wear.',
    details: ['Two-piece set: kurta and pants', 'Embroidered yoke', 'Embroidered sleeve hems', 'Matching straight pants'],
    popularity: 90,
    added: '2026-12-13'
  },
  {
    id: 'embroidered-kurta-palazzo-coord-set',
    name: 'Embroidered Kurta and Palazzo Co-ord Set',
    category: 'kurta-sets',
    collections: ['everyday', 'two-piece'],
    price: null,
    colors: [{ name: 'Fuchsia Pink', hex: '#C2185B' }, { name: 'Lime Green', hex: '#A4A833' }],
    sizes: ['M', 'L', 'XL', 'XXL'],
    stock: 'in',
    images: ['embroidered-kurta-palazzo-coord-set'],
    description:
      'A short kurta and palazzo co-ord with elegant embroidery and stylish sleeves. Effortless elegance, available in fuchsia pink and lime green.',
    details: ['Two-piece set: short kurta and palazzo', 'Elegant embroidery', 'Stylish sleeves', 'Available in two colours'],
    popularity: 89,
    added: '2026-12-13'
  },
  {
    id: 'black-elephant-print-kurta-palazzo-set',
    name: 'Black Elephant Print Kurta and Palazzo Set',
    category: 'kurta-sets',
    collections: ['everyday', 'printed', 'two-piece'],
    price: null,
    colors: [{ name: 'Black & Beige', hex: '#1C1A17' }],
    sizes: ['Ask us for sizes'],
    stock: 'in',
    images: ['black-elephant-print-kurta-palazzo-set'],
    description:
      'A sleeveless black kurta with a bold elephant and peacock print panel, paired with matching printed palazzo pants. Stylish and elegant in two pieces.',
    details: ['Two-piece set: kurta and palazzo', 'Elephant and peacock print panel', 'Sleeveless, straight fit', 'Matching printed palazzo'],
    popularity: 88,
    added: '2026-12-13'
  },
  {
    id: 'olive-embroidered-kurta-palazzo-set',
    name: 'Olive Embroidered Kurta and Palazzo Set',
    category: 'kurta-sets',
    collections: ['everyday', 'two-piece'],
    price: null,
    colors: [{ name: 'Olive Green', hex: '#7D7A2C' }],
    sizes: ['L', 'XL', 'XXL'],
    stock: 'in',
    images: ['olive-embroidered-kurta-palazzo-set'],
    description:
      'A sleeveless olive green kurta with embroidered panels and a stylish neck design, paired with matching printed palazzo pants. Grace in every detail.',
    details: ['Two-piece set: kurta and palazzo', 'Embroidered panels', 'Stylish neck design', 'Matching palazzo pants'],
    popularity: 87,
    added: '2026-12-13'
  }
];

export const FAQS = [
  ['How do I order from Daivelle?', 'Simply message us on WhatsApp at +91 78744 64819 or on Instagram with the piece you love. We confirm availability, sizing, price and delivery details with you personally before you pay.'],
  ['What sizes are available?', 'Sizes vary by piece and are listed on every product page. Not sure of your size? Message us and we’ll help you choose.'],
  ['How does delivery work?', 'Share your pin code when you enquire and we’ll confirm delivery options, charges and timelines for your location before you place your order.'],
  ['What kind of clothing does Daivelle offer?', 'Daivelle curates Indian ethnic wear for women: kurta sets, suits with dupattas, anarkalis and lehengas, chosen for comfort, quality fabric and timeless style.'],
  ['Where can I see the latest arrivals?', 'Browse our Collection page and follow @daivelle_the_everyday_edit on Instagram, where every new piece appears first.']
];
