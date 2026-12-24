import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const categories = [{ name: 'Elektronik' }, { name: 'Aksesoris' }, { name: 'Peralatan Kantor' }];
const products = [
  { name: 'Laptop ASUS Vivobook', sku: 'DUMMY-LAPTOP-001', description: 'Laptop untuk kerja dan kuliah', price: 8500000, stock: 7, minStock: 3, category: 'Elektronik' },
  { name: 'HP Samsung Galaxy A15', sku: 'DUMMY-HP-001', description: 'Smartphone Android 128GB', price: 2499000, stock: 2, minStock: 5, category: 'Elektronik' },
  { name: 'Mouse Wireless Logitech', sku: 'DUMMY-MOUSE-001', description: 'Mouse wireless USB', price: 185000, stock: 12, minStock: 5, category: 'Aksesoris' },
  { name: 'Keyboard Mechanical', sku: 'DUMMY-KEYBOARD-001', description: 'Keyboard mechanical RGB', price: 450000, stock: 1, minStock: 3, category: 'Aksesoris' },
  { name: 'Kertas A4 80gsm', sku: 'DUMMY-KERTAS-001', description: 'Kertas printer A4', price: 55000, stock: 25, minStock: 10, category: 'Peralatan Kantor' },
];
try {
  const categoryMap = new Map();
  for (const category of categories) {
    const saved = await prisma.category.upsert({ where: { name: category.name }, update: {}, create: category });
    categoryMap.set(saved.name, saved.id);
  }
  for (const product of products) {
    const { category, ...data } = product;
    await prisma.product.upsert({ where: { sku: data.sku }, update: { ...data, categoryId: categoryMap.get(category) }, create: { ...data, categoryId: categoryMap.get(category) } });
  }
  const [categoryCount, productCount] = await Promise.all([prisma.category.count(), prisma.product.count()]);
  console.log(JSON.stringify({ seeded: products.length, categories: categoryCount, products: productCount }));
} finally { await prisma.$disconnect(); }
