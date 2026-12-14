export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  dimensions: string;
  image: string;
};

export const categories = [
  "Plate and Cup Sets",
  "Ceramic Mugs",
  "Ceramic Bowls Sets",
  "Salt n Pepper",
] as const;

// Initial items inserted by the one-click seed button on /admin.
// The database generates each row's id on insert.
export const sampleProducts: Omit<Product, "id">[] = [
  // Plate and Cup Sets
  {
    name: "Blush Morning Set",
    category: "Plate and Cup Sets",
    price: 1899,
    stock: 8,
    dimensions: "Plate: 20cm dia, Cup: 250ml",
    image:
      "https://images.unsplash.com/photo-1566547332254-4d45f6c7c0b3?w=600&h=600&fit=crop&auto=format&q=80",
  },
  {
    name: "Mint Tea Duo",
    category: "Plate and Cup Sets",
    price: 1699,
    stock: 5,
    dimensions: "Plate: 18cm dia, Cup: 200ml",
    image:
      "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&h=600&fit=crop&auto=format&q=80",
  },
  {
    name: "Lavender Dream Set",
    category: "Plate and Cup Sets",
    price: 2199,
    stock: 3,
    dimensions: "Plate: 22cm dia, Cup: 300ml",
    image:
      "https://images.unsplash.com/photo-1514988190-1c1835d1b5f0?w=600&h=600&fit=crop&auto=format&q=80",
  },

  // Ceramic Mugs
  {
    name: "Peach Pebble Mug",
    category: "Ceramic Mugs",
    price: 599,
    stock: 12,
    dimensions: "8.5cm × 10cm, 300ml",
    image:
      "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600&h=600&fit=crop&auto=format&q=80",
  },
  {
    name: "Cloud Cream Mug",
    category: "Ceramic Mugs",
    price: 549,
    stock: 4,
    dimensions: "8cm × 9.5cm, 280ml",
    image:
      "https://images.unsplash.com/photo-1517317593771-4065e3308c46?w=600&h=600&fit=crop&auto=format&q=80",
  },
  {
    name: "Baby Blue Hug Mug",
    category: "Ceramic Mugs",
    price: 649,
    stock: 6,
    dimensions: "9cm × 11cm, 350ml",
    image:
      "https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=600&h=600&fit=crop&auto=format&q=80",
  },

  // Ceramic Bowls Sets
  {
    name: "Pastel Trio Bowls",
    category: "Ceramic Bowls Sets",
    price: 1299,
    stock: 7,
    dimensions: "3 bowls: 12cm, 14cm, 16cm dia",
    image:
      "https://images.unsplash.com/photo-1598148889342-313d6a2ff285?w=600&h=600&fit=crop&auto=format&q=80",
  },
  {
    name: "Rice & Shine Bowls",
    category: "Ceramic Bowls Sets",
    price: 1099,
    stock: 2,
    dimensions: "2 bowls: 13cm dia × 6cm h",
    image:
      "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=600&h=600&fit=crop&auto=format&q=80",
  },
  {
    name: "Berry Mix Bowls",
    category: "Ceramic Bowls Sets",
    price: 1499,
    stock: 5,
    dimensions: "4 bowls: 10cm, 12cm, 14cm, 16cm dia",
    image:
      "https://images.unsplash.com/photo-1584990347727-873208d1e1d9?w=600&h=600&fit=crop&auto=format&q=80",
  },

  // Salt n Pepper
  {
    name: "Twin Cloud Shakers",
    category: "Salt n Pepper",
    price: 499,
    stock: 10,
    dimensions: "Each: 4.5cm × 7cm",
    image:
      "https://images.unsplash.com/photo-1594736797933-d0401ba2fe65?w=600&h=600&fit=crop&auto=format&q=80",
  },
  {
    name: "Blush & Mint Duo",
    category: "Salt n Pepper",
    price: 549,
    stock: 3,
    dimensions: "Each: 4cm × 6.5cm",
    image:
      "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&h=600&fit=crop&auto=format&q=80",
  },
  {
    name: "Pebble Pair Shakers",
    category: "Salt n Pepper",
    price: 599,
    stock: 4,
    dimensions: "Each: 5cm × 5cm × 7cm",
    image:
      "https://images.unsplash.com/photo-1600585154526-990dced4df0d?w=600&h=600&fit=crop&auto=format&q=80",
  },
];

export function getProductsByCategory(
  list: Product[],
  category: string,
): Product[] {
  return list.filter((product) => product.category === category);
}
