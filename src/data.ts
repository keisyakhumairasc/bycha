import { Product } from './types';

export const MOCK_PRODUCTS: Product[] = [
  {
    id: '1',
    name: 'Pashmina Silk Premium',
    description: 'Bahan silk premium yang lembut dan berkilau, cocok untuk acara formal maupun daily.',
    price: 85000,
    category: 'Pashmina',
    images: ['https://id-live-01.slatic.net/p/0a3cfb18d06c7f31b1f7daca5a0850dd.jpg'],
    rating: 4.8,
    numReviews: 124,
    stock: 50,
    tags: ['silk', 'elegant']
  },
  {
    id: '2',
    name: 'Bella Square Daily',
    description: 'Hijab segi empat sejuta umat. Bahan pollycotton yang tegak di dahi dan mudah dibentuk.',
    price: 25000,
    category: 'Segi Empat',
    images: ['https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT-ONOgCa8d2mMaveDqztLCEFVhUr1WQpjX5Q&s'],
    rating: 4.5,
    numReviews: 450,
    stock: 200,
    tags: ['cotton', 'daily']
  },
  {
    id: '3',
    name: 'Instant Jersey Flowy',
    description: 'Praktis tanpa jarum pentul. Bahan jersey yang adem dan jatuh saat dipakai.',
    price: 45000,
    category: 'Instant',
    images: ['https://dynamic.zacdn.com/CWymoAcLyIKtBd-AhN_K0avm54o=/filters:quality(70):format(webp)/https://static-id.zacdn.com/p/rabbani-6498-7894144-2.jpg'],
    rating: 4.9,
    numReviews: 89,
    stock: 75,
    tags: ['jersey', 'instant']
  },
  {
    id: '4',
    name: 'Voal Ultrafine Signature',
    description: 'Voal kualitas terbaik, sangat lembut dan tidak gampang kusut.',
    price: 110000,
    category: 'Segi Empat',
    images: ['https://i.pinimg.com/736x/25/d8/50/25d850533120b81a86a966ae025e9656.jpg'],
    rating: 4.7,
    numReviews: 56,
    stock: 30,
    tags: ['premium', 'voal']
  },
  {
    id: '5',
    name: 'Pashmina Inner 2in1',
    description: 'Sudah termasuk inner (ciput) yang dijahit menyatu. Anti ribet!',
    price: 65000,
    category: 'Pashmina',
    images: ['https://down-id.img.susercontent.com/file/5da899ad94792f335c72e00f5fb532fd'],
    rating: 4.6,
    numReviews: 112,
    stock: 120,
    tags: ['inner', '2in1']
  },
  {
    id: '6',
    name: 'Ceruty Baby Doll Armany',
    description: 'Tekstur berpasir namun lembut. Pashmina ceruty premium.',
    price: 55000,
    category: 'Pashmina',
    images: ['https://laz-img-sg.alicdn.com/p/d7387cd9ecbd17452a0c065cc5e63bf4.jpg'],
    rating: 4.4,
    numReviews: 230,
    stock: 150,
    tags: ['ceruty']
  }
];
