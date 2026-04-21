import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Navigate, 
  useParams,
  useNavigate,
  Link
} from 'react-router-dom';
import { 
  Search, 
  ShoppingBag, 
  Heart, 
  User, 
  ChevronRight, 
  Star, 
  X, 
  Menu,
  ArrowLeft,
  CheckCircle,
  Bell,
  Trash2,
  Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db, googleProvider } from './lib/firebase';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  signOut, 
  User as FirebaseUser 
} from 'firebase/auth';
import { 
  collection, 
  getDocs, 
  addDoc, 
  query, 
  where, 
  doc, 
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  orderBy
} from 'firebase/firestore';
import { MOCK_PRODUCTS } from './data';
import { Product, CartItem, Order, Review } from './types';

// --- Contexts ---

const CartContext = createContext<{
  cart: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  total: number;
}>({ cart: [], addToCart: () => {}, removeFromCart: () => {}, updateQuantity: () => {}, clearCart: () => {}, total: 0 });

const WishlistContext = createContext<{
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
}>({ wishlist: [], toggleWishlist: () => {}, isInWishlist: () => false });

const AuthContext = createContext<{
  user: FirebaseUser | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}>({ user: null, loading: true, login: async () => {}, logout: async () => {} });

// --- Providers ---

const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
  }, []);

  const login = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error(err);
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('cart');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) return removeFromCart(productId);
    setCart(prev => prev.map(item => item.id === productId ? { ...item, quantity } : item));
  };

  const clearCart = () => setCart([]);

  const total = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, addToCart, removeFromCart, updateQuantity, clearCart, total }}>
      {children}
    </CartContext.Provider>
  );
};

const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [wishlist, setWishlist] = useState<string[]>([]);

  useEffect(() => {
    if (!user) {
      setWishlist([]);
      return;
    }
    const q = collection(db, 'users', user.uid, 'wishlist');
    return onSnapshot(q, (snapshot) => {
      setWishlist(snapshot.docs.map(doc => doc.data().productId));
    });
  }, [user]);

  const toggleWishlist = async (productId: string) => {
    if (!user) return alert('Silakan login terlebih dahulu');
    const docRef = doc(db, 'users', user.uid, 'wishlist', productId);
    const existing = wishlist.includes(productId);
    
    if (existing) {
      await deleteDoc(docRef);
    } else {
      await setDoc(docRef, { productId });
    }
  };

  const isInWishlist = (productId: string) => wishlist.includes(productId);

  return (
    <WishlistContext.Provider value={{ wishlist, toggleWishlist, isInWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
};

// --- Components ---

const Splash: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  useEffect(() => {
    const timer = setTimeout(onComplete, 3000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 bg-soft-rose z-[9999] flex flex-col items-center justify-center text-primary">
      <motion.div 
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.1 }}
        className="text-center"
      >
        <h1 className="text-7xl font-sans font-extrabold mb-2 tracking-tighter">bycha</h1>
        <p className="text-sm tracking-[0.4em] font-medium uppercase opacity-80">Exquisite Hijab</p>
      </motion.div>
      <div className="absolute bottom-12 w-32 h-[1px] bg-primary/20">
        <motion.div 
          className="h-full bg-primary" 
          initial={{ width: 0 }} 
          animate={{ width: "100%" }} 
          transition={{ duration: 2.5 }}
        />
      </div>
    </div>
  );
};

const Navbar = () => {
  const { cart } = useContext(CartContext);
  const { wishlist } = useContext(WishlistContext);
  const { user, login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${isScrolled ? 'py-4' : 'py-6'}`}>
      <div className={`max-w-7xl mx-auto px-6 flex items-center justify-between mx-4 transition-all duration-500 ${isScrolled ? 'glass py-3 px-8 shadow-lg' : ''}`}>
        <div className="flex items-center gap-8">
          <Link to="/" className="text-3xl font-sans font-extrabold tracking-tighter text-primary hover:opacity-70 transition-opacity">bycha</Link>
          <div className="hidden md:flex items-center gap-6 text-xs font-bold tracking-widest">
            <Link to="/" className="hover:text-primary transition-colors">SHOP</Link>
            <Link to="/orders" className="hover:text-primary transition-colors">ORDERS</Link>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="hidden sm:flex items-center bg-white/40 backdrop-blur rounded-full px-4 py-1.5 border border-white/60 transition-colors">
            <Search className="w-4 h-4 text-primary opacity-50" />
            <input 
              type="text" 
              placeholder="Cari hijab impianmu..." 
              className="bg-transparent border-none focus:ring-0 text-xs w-24 md:w-40 ml-2 placeholder:text-primary/40"
              onClick={() => navigate('/')}
            />
          </div>
          
          <Link to="/wishlist" className="relative group">
            <Heart className={`w-6 h-6 ${wishlist.length > 0 ? 'fill-primary stroke-primary' : 'opacity-70 group-hover:opacity-100 text-primary'}`} />
            {wishlist.length > 0 && <span className="absolute -top-1 -right-1 bg-primary text-secondary text-[8px] w-3 h-3 flex items-center justify-center rounded-full font-bold">{wishlist.length}</span>}
          </Link>

          <Link to="/cart" className="relative group p-2 bg-primary text-white rounded-full">
            <ShoppingBag className="w-4 h-4" />
            {cart.length > 0 && <span className="absolute -top-1 -right-1 bg-white text-primary text-[10px] w-4 h-4 flex items-center justify-center rounded-full font-bold shadow-sm">{cart.reduce((a,b) => a+b.quantity,0)}</span>}
          </Link>

          {user ? (
            <Link to="/profile" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full border-2 border-primary/20 bg-white overflow-hidden">
                <img src={user.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${user.displayName}`} alt="User" referrerPolicy="no-referrer" />
              </div>
            </Link>
          ) : (
            <button onClick={login} className="text-xs font-bold tracking-widest hover:text-primary transition-colors underline underline-offset-4 decoration-primary/30">LOGIN</button>
          )}
        </div>
      </div>
    </nav>
  );
};

const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { addToCart } = useContext(CartContext);
  const { toggleWishlist, isInWishlist } = useContext(WishlistContext);
  const isWished = isInWishlist(product.id);

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="group relative glass p-3"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-rose-200 rounded-xl">
        <Link to={`/product/${product.id}`}>
          <img 
            src={product.images[0]} 
            alt={product.name} 
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
            referrerPolicy="no-referrer"
          />
        </Link>
        {product.tags?.includes('premium') && (
           <span className="absolute top-3 left-3 bg-primary text-white text-[9px] font-bold px-2 py-1 rounded-full uppercase tracking-widest z-10">HOT</span>
        )}
        <button 
          onClick={() => toggleWishlist(product.id)}
          className="absolute top-3 right-3 p-2 bg-white/60 backdrop-blur-md shadow-sm rounded-full hover:bg-white transition-colors z-10"
        >
          <Heart className={`w-4 h-4 ${isWished ? 'fill-primary stroke-primary' : 'opacity-60 text-primary'}`} />
        </button>
        <div className="absolute inset-x-0 bottom-0 p-3 translate-y-full group-hover:translate-y-0 transition-all duration-300">
          <button 
            onClick={() => addToCart(product)}
            className="w-full bg-primary text-secondary py-3 text-[10px] font-bold tracking-[0.2em] uppercase hover:bg-opacity-90 transition-all shadow-xl rounded-lg"
          >
            Add to Bag
          </button>
        </div>
      </div>
      <div className="mt-4 px-1 pb-1">
        <div className="flex justify-between items-start mb-1">
          <h3 className="text-[12px] font-bold text-slate-700 uppercase tracking-tight truncate flex-1 mr-2">{product.name}</h3>
          <p className="text-sm font-bold text-primary shrink-0">Rp {product.price.toLocaleString()}</p>
        </div>
        <div className="flex items-center justify-between">
           <div className="flex items-center gap-1">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span className="text-[10px] text-gray-400 font-bold">({product.numReviews})</span>
           </div>
           <p className="text-[10px] text-primary/60 font-bold uppercase tracking-widest">{product.category}</p>
        </div>
      </div>
    </motion.div>
  );
};

// --- Pages ---

const HomePage = () => {
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [priceRange, setPriceRange] = useState(200000);
  
  const categories = ['All', 'Pashmina', 'Segi Empat', 'Instant'];

  const filteredProducts = MOCK_PRODUCTS.filter(p => {
    const matchesCategory = filter === 'All' || p.category === filter;
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchesPrice = p.price <= priceRange;
    return matchesCategory && matchesSearch && matchesPrice;
  });

  return (
    <div className="pt-24 min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[70vh] flex items-center justify-center overflow-hidden mb-20 bg-primary">
        <motion.div 
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 0.4, scale: 1 }}
          transition={{ duration: 1.5 }}
          className="absolute inset-0"
        >
          <img src="https://img.lazcdn.com/g/p/7c61bf7b8bf3c311a926c8d4268c1e5a.jpg_720x720q80.jpg" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        </motion.div>
        <div className="relative z-10 text-center text-white px-6">
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-xs tracking-[0.5em] mb-4 uppercase opacity-80"
          >
            Spring / Summer 2026
          </motion.p>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-6xl md:text-8xl font-serif mb-8 tracking-tighter"
          >
            The New Collection
          </motion.h1>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <button className="px-10 py-4 border border-white/40 hover:bg-white hover:text-primary transition-all duration-500 text-sm tracking-widest font-medium uppercase backdrop-blur-sm">
              Discover Now
            </button>
          </motion.div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6">
        {/* Filters & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-12 gap-6 glass p-6 shadow-xl shadow-rose-200/20">
          <div className="flex flex-col gap-4">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-accent">Kategori</span>
            <div className="flex items-center gap-3 overflow-x-auto pb-2 md:pb-0 scrollbar-hide">
              {categories.map(c => (
                <button 
                  key={c}
                  onClick={() => setFilter(c)}
                  className={`text-[10px] font-bold tracking-widest uppercase px-5 py-2 rounded-full border transition-all duration-300 ${filter === c ? 'bg-primary text-white border-primary shadow-lg shadow-rose-500/30' : 'bg-white/40 text-primary/60 border-white/60 hover:bg-white/60'}`}
                >
                  {c === 'All' ? '✅ Semua' : c}
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-8">
            <div className="w-full sm:w-48">
              <label className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-accent mb-2 block">Harga: Rp {priceRange.toLocaleString()}</label>
              <input 
                type="range" 
                min="20000" 
                max="200000" 
                step="5000"
                value={priceRange} 
                onChange={(e) => setPriceRange(Number(e.target.value))}
                className="w-full h-1 bg-white/60 rounded-lg appearance-none cursor-pointer accent-primary"
              />
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-primary opacity-40" />
              <input 
                type="text" 
                placeholder="Cari hijab..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-white/40 border border-white/60 rounded-2xl text-xs font-bold text-primary focus:ring-1 focus:ring-primary focus:outline-none placeholder:text-primary/30 transition-all"
              />
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-12 pb-24">
          <AnimatePresence mode="popLayout">
            {filteredProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </AnimatePresence>
          {filteredProducts.length === 0 && (
            <div className="col-span-full py-20 text-center">
              <p className="text-gray-400 font-serif italic text-xl">No products matched your criteria.</p>
            </div>
          )}
        </div>
        
        {/* Recommendations */}
        <section className="border-t border-white/40 pt-20 pb-20">
          <h2 className="text-4xl font-serif mb-12 text-center text-primary italic">Handpicked For You</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
             {MOCK_PRODUCTS.slice(0, 4).map(p => (
               <Link key={p.id} to={`/product/${p.id}`} className="group glass p-4 hover:shadow-2xl transition-all">
                  <div className="aspect-square bg-rose-100 rounded-xl overflow-hidden mb-4 shadow-sm">
                    <img src={p.images[0]} referrerPolicy="no-referrer" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                  </div>
                  <h4 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-700 mb-1">{p.name}</h4>
                  <p className="text-sm font-bold text-primary">Rp {p.price.toLocaleString()}</p>
               </Link>
             ))}
          </div>
        </section>
      </div>
    </div>
  );
};

const ProductDetail = () => {
  const { id: productId } = useParams<{ id: string }>();
  const { addToCart } = useContext(CartContext);
  const { toggleWishlist, isInWishlist } = useContext(WishlistContext);
  const { user } = useContext(AuthContext);
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });

  useEffect(() => {
    if (!productId) return;
    const p = MOCK_PRODUCTS.find(x => x.id === productId);
    setProduct(p || null);
    
    // Fetch reviews
    const q = query(collection(db, 'products', productId, 'reviews'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setReviews(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Review)));
    });
  }, [productId]);

  const handleSubmitReview = async () => {
    if (!user) return alert('Login first');
    if (!newReview.comment.trim()) return;

    await addDoc(collection(db, 'products', productId, 'reviews'), {
      userId: user.uid,
      userName: user.displayName,
      rating: newReview.rating,
      comment: newReview.comment,
      createdAt: new Date().toISOString()
    });
    setNewReview({ rating: 5, comment: '' });
  };

  if (!product) return <div className="pt-32 text-center font-serif">Loading masterpiece...</div>;

  return (
    <div className="pt-32 max-w-7xl mx-auto px-6 pb-24">
      <div className="flex flex-col lg:flex-row gap-16 glass p-8 md:p-12 shadow-2xl">
        <div className="flex-1 space-y-4">
          <div className="aspect-[3/4] bg-rose-100 rounded-2xl overflow-hidden shadow-inner">
            <img src={product.images[0]} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </div>
        </div>
        
        <div className="flex-1">
          <div className="border-b border-black/5 pb-8">
            <p className="text-xs tracking-[0.3em] font-bold uppercase text-primary/60 mb-2">{product.category}</p>
            <h1 className="text-5xl font-serif mb-4">{product.name}</h1>
            <div className="flex items-center gap-4 mb-6">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={`w-4 h-4 ${i < Math.round(product.rating) ? 'fill-primary text-primary' : 'text-gray-300'}`} />
                ))}
              </div>
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-widest">{product.numReviews} Reviews</span>
            </div>
            <p className="text-2xl font-serif font-medium">Rp {product.price.toLocaleString()}</p>
          </div>

          <div className="py-8 space-y-8">
            <p className="text-gray-600 leading-relaxed font-light">{product.description}</p>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                onClick={() => addToCart(product)}
                className="flex-1 bg-primary text-secondary py-4 uppercase font-bold tracking-widest text-xs hover:bg-opacity-90 transition-all flex items-center justify-center gap-3"
              >
                <ShoppingBag className="w-4 h-4" /> Add to Bag
              </button>
              <button 
                onClick={() => toggleWishlist(product.id)}
                className={`px-8 py-4 border ${isInWishlist(product.id) ? 'border-red-500 bg-red-50 text-red-500' : 'border-gray-200 hover:border-primary'} transition-all flex items-center justify-center`}
              >
                <Heart className={`w-5 h-5 ${isInWishlist(product.id) ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>

          <div className="border-t border-black/5 pt-12">
            <h3 className="text-xl font-serif mb-8 flex items-center gap-3">Reviews <span className="text-sm font-sans opacity-50">({reviews.length})</span></h3>
            
            {user ? (
              <div className="bg-white/40 backdrop-blur-sm p-6 rounded-2xl mb-10 border border-white/60">
                <p className="text-xs font-bold uppercase tracking-widest mb-4">Leave a Review</p>
                <div className="flex gap-2 mb-4">
                  {[1,2,3,4,5].map(r => (
                    <button key={r} onClick={() => setNewReview({...newReview, rating: r})}>
                      <Star className={`w-5 h-5 ${r <= newReview.rating ? 'fill-primary text-primary' : 'text-rose-200'}`} />
                    </button>
                  ))}
                </div>
                <textarea 
                  value={newReview.comment}
                  onChange={(e) => setNewReview({...newReview, comment: e.target.value})}
                  className="w-full p-4 border border-white/60 rounded-xl text-sm bg-white/50 focus:ring-1 focus:ring-primary focus:outline-none"
                  placeholder="Share your thoughts..."
                  rows={3}
                />
                <button 
                  onClick={handleSubmitReview}
                  className="mt-4 px-8 py-2 bg-primary text-secondary text-[10px] font-bold uppercase tracking-widest rounded-full hover:opacity-90 shadow-lg shadow-rose-500/20"
                >
                  Post Review
                </button>
              </div>
            ) : (
              <p className="text-sm italic text-gray-500 mb-8">Please login to write a review.</p>
            )}

            <div className="space-y-8">
              {reviews.map(review => (
                <div key={review.id} className="border-b border-black/5 pb-8">
                  <div className="flex justify-between items-start mb-3">
                    <span className="font-bold text-xs uppercase tracking-widest">{review.userName}</span>
                    <span className="text-[10px] uppercase text-gray-400 font-bold">{new Date(review.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex gap-0.5 mb-2">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`w-3 h-3 ${i < review.rating ? 'fill-primary text-primary' : 'text-gray-200'}`} />
                    ))}
                  </div>
                  <p className="text-sm text-gray-600 font-light italic">"{review.comment}"</p>
                </div>
              ))}
              {reviews.length === 0 && <p className="text-gray-400 font-serif italic">Be the first to review this beauty.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const CartPage = () => {
  const { cart, removeFromCart, updateQuantity, total } = useContext(CartContext);
  const navigate = useNavigate();

  if (cart.length === 0) return (
    <div className="pt-60 pb-32 text-center">
      <h2 className="text-4xl font-serif mb-6 opacity-30 italic">Your bag is empty</h2>
      <Link to="/" className="text-sm font-bold uppercase tracking-[0.3em] underline underline-offset-4 hover:text-primary">Continue Shopping</Link>
    </div>
  );

  return (
    <div className="pt-32 max-w-7xl mx-auto px-6 pb-24">
      <h1 className="text-5xl font-serif mb-12">Your Selection</h1>
      <div className="grid lg:grid-cols-3 gap-16">
        <div className="lg:col-span-2 space-y-8 glass p-8">
          {cart.map(item => (
            <div key={item.id} className="flex gap-6 border-b border-white/60 pb-8 group last:border-0 last:pb-0">
              <div className="w-32 h-40 bg-rose-100 rounded-xl overflow-hidden shrink-0">
                <img src={item.images[0]} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </div>
              <div className="flex-1 flex flex-col justify-between py-1">
                <div>
                  <div className="flex justify-between items-start">
                    <h3 className="font-serif text-xl text-slate-800">{item.name}</h3>
                    <button onClick={() => removeFromCart(item.id)} className="p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Trash2 className="w-4 h-4 text-primary" />
                    </button>
                  </div>
                  <p className="text-[10px] text-primary/40 font-extrabold mt-1 uppercase tracking-widest">{item.category}</p>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center bg-white/40 border border-white/60 rounded-full overflow-hidden">
                    <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="px-4 py-1.5 hover:bg-white/40 text-primary font-bold transition-colors">-</button>
                    <span className="px-4 text-xs font-bold text-primary">{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="px-4 py-1.5 hover:bg-white/40 text-primary font-bold transition-colors">+</button>
                  </div>
                  <p className="font-serif text-lg font-bold text-slate-800">Rp {(item.price * item.quantity).toLocaleString()}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="glass p-8 shadow-xl shadow-rose-200/20 h-fit sticky top-32">
          <h3 className="text-[10px] font-extrabold uppercase tracking-[0.3em] mb-8 text-primary/40 border-b border-white/60 pb-4">Order Summary</h3>
          <div className="space-y-4 mb-8">
            <div className="flex justify-between text-xs font-bold uppercase tracking-widest opacity-60">
              <span>Subtotal</span>
              <span>Rp {total.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-xs font-bold uppercase tracking-widest opacity-40">
              <span>Shipping</span>
              <span>Free</span>
            </div>
            <div className="flex justify-between font-bold text-xl pt-6 border-t border-white/60 text-primary">
              <span className="font-serif">Total</span>
              <span>Rp {total.toLocaleString()}</span>
            </div>
          </div>
          <button 
            onClick={() => navigate('/checkout')}
            className="w-full bg-primary text-secondary py-5 text-xs font-extrabold uppercase tracking-widest hover:bg-opacity-90 transition-all rounded-xl flex items-center justify-center gap-3 shadow-lg shadow-rose-500/20"
          >
            Checkout <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

const CheckoutPage = () => {
  const { cart, total, clearCart } = useContext(CartContext);
  const { user } = useContext(AuthContext);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handlePayment = async () => {
    if (!user) return alert('Login to complete order');
    setLoading(true);
    // Simulate payment gateway delay
    await new Promise(r => setTimeout(r, 2000));
    
    // Save order to Firebase
    try {
      await addDoc(collection(db, 'orders'), {
        userId: user.uid,
        items: cart,
        totalAmount: total,
        status: 'paid',
        createdAt: new Date().toISOString(),
        paymentDetails: { method: 'Dummy Card', last4: '4242' }
      });
      clearCart();
      setSuccess(true);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (success) return (
    <div className="pt-60 px-6 flex flex-col items-center justify-center text-center">
      <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <CheckCircle className="w-24 h-24 text-green-500 mb-8" />
      </motion.div>
      <h1 className="text-5xl font-serif mb-4">Payment Successful</h1>
      <p className="text-gray-500 mb-12 max-w-md italic">Thank you for choosing Bycha. Your elegant selection is being prepared with care and will be shipped shortly.</p>
      <button onClick={() => navigate('/orders')} className="text-sm font-bold uppercase tracking-[0.3em] underline underline-offset-4 hover:text-primary">Track Your Order</button>
    </div>
  );

  return (
    <div className="pt-32 max-w-4xl mx-auto px-6 pb-24">
      <div className="flex gap-4 items-center mb-12 text-sm text-gray-400 uppercase tracking-widest font-bold">
        <span className={step >= 1 ? 'text-primary' : ''}>Shipping</span>
        <ChevronRight className="w-4 h-4 opacity-50" />
        <span className={step >= 2 ? 'text-primary' : ''}>Payment</span>
      </div>

      <div className="glass p-8 md:p-12 shadow-2xl">
        {step === 1 ? (
          <div>
            <h2 className="text-3xl font-serif mb-8 text-primary">Shipping Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <input placeholder="Full Name" className="p-4 bg-white/40 border border-white/60 rounded-xl outline-none text-sm placeholder:text-primary/30" />
              <input placeholder="Phone Number" className="p-4 bg-white/40 border border-white/60 rounded-xl outline-none text-sm placeholder:text-primary/30" />
              <div className="md:col-span-2">
                <input placeholder="Address" className="w-full p-4 bg-white/40 border border-white/60 rounded-xl outline-none text-sm placeholder:text-primary/30" />
              </div>
            </div>
            <button 
              onClick={() => setStep(2)}
              className="mt-12 w-full bg-primary text-secondary py-5 text-xs font-bold uppercase tracking-widest hover:bg-opacity-90 transition-all rounded-xl shadow-lg shadow-rose-500/20"
            >
              Next to Payment
            </button>
          </div>
        ) : (
          <div>
             <h2 className="text-3xl font-serif mb-8 flex items-center justify-between text-primary">
              Secure Payment 
              <span className="text-[10px] font-sans font-extrabold text-green-600 bg-green-100/50 backdrop-blur px-4 py-1.5 rounded-full flex items-center gap-2 uppercase tracking-widest">
                SSL Secured
              </span>
             </h2>
             <div className="bg-white/30 backdrop-blur-sm p-6 rounded-2xl border border-dashed border-primary/20 mb-8">
               <p className="text-[10px] font-extrabold uppercase text-primary/40 mb-4 tracking-widest">Method: Credit / Debit Card</p>
               <div className="space-y-6">
                 <div className="relative">
                   <input placeholder="Card Number" className="w-full p-4 bg-white/60 border border-white/80 rounded-xl outline-none text-sm placeholder:text-primary/30" />
                   <div className="absolute right-4 top-1/2 -translate-y-1/2 flex gap-2">
                     <div className="w-8 h-5 bg-primary/10 rounded" />
                     <div className="w-8 h-5 bg-primary/10 rounded" />
                   </div>
                 </div>
                 <div className="grid grid-cols-2 gap-6">
                   <input placeholder="Expiry (MM/YY)" className="p-4 bg-white/60 border border-white/80 rounded-xl outline-none text-sm placeholder:text-primary/30" />
                   <input placeholder="CVV" className="p-4 bg-white/60 border border-white/80 rounded-xl outline-none text-sm placeholder:text-primary/30" />
                 </div>
               </div>
             </div>
             
             <button 
              disabled={loading}
              onClick={handlePayment}
              className="w-full bg-primary text-secondary py-5 text-xs font-bold uppercase tracking-widest hover:bg-opacity-90 transition-all rounded-xl disabled:opacity-50 flex items-center justify-center gap-3 shadow-lg shadow-rose-500/20"
            >
              {loading ? 'Processing...' : `Pay Rp ${total.toLocaleString()}`}
            </button>
            <button onClick={() => setStep(1)} className="w-full mt-4 text-[10px] font-bold uppercase tracking-[0.2em] opacity-40 hover:opacity-100 transition-opacity">Go back to shipping</button>
          </div>
        )}
      </div>
    </div>
  );
};

const OrderHistory = () => {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'orders'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)));
      setLoading(false);
    });
  }, [user]);

  if (!user) return <div className="pt-60 text-center font-serif">Please login to view your journey with us.</div>;

  return (
    <div className="pt-32 max-w-5xl mx-auto px-6 pb-24">
      <h1 className="text-5xl font-serif mb-16">Your Orders</h1>
      {loading ? (
        <div className="font-serif italic text-gray-400">Recalling your history...</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-gray-400 font-serif italic text-2xl mb-8">No memories of orders yet.</p>
          <Link to="/" className="text-sm font-bold uppercase tracking-[0.3em] underline underline-offset-4">Start Shoppping</Link>
        </div>
      ) : (
        <div className="space-y-12">
          {orders.map(order => (
            <div key={order.id} className="bg-white p-8 rounded-2xl border border-black/5 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-black/5 pb-6 mb-6">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-400 mb-1">Order Ref: #{order.id.slice(-8).toUpperCase()}</p>
                  <p className="text-sm font-medium">{new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString()}</p>
                </div>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-gray-400 mb-1">Total</p>
                    <p className="font-serif text-xl">Rp {order.totalAmount.toLocaleString()}</p>
                  </div>
                  <span className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${order.status === 'paid' ? 'bg-green-50 text-green-600' : 'bg-orange-50 text-orange-600'}`}>
                    {order.status}
                  </span>
                </div>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
                {order.items.map(item => (
                  <div key={item.id} className="flex-shrink-0 w-24">
                    <div className="aspect-[3/4] bg-gray-50 rounded overflow-hidden mb-2">
                       <img src={item.images[0]} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <p className="text-[9px] font-bold uppercase tracking-tighter truncate opacity-70">{item.name}</p>
                    <p className="text-[9px] text-gray-400">Qty: {item.quantity}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const WishlistPage = () => {
    const { wishlist } = useContext(WishlistContext);
    const wishlistedProducts = MOCK_PRODUCTS.filter(p => wishlist.includes(p.id));

    return (
        <div className="pt-32 max-w-7xl mx-auto px-6 pb-24">
            <h1 className="text-5xl font-serif mb-12">Wishlist</h1>
            {wishlistedProducts.length === 0 ? (
                <div className="py-40 text-center">
                    <Heart className="w-16 h-16 opacity-10 mx-auto mb-6" />
                    <p className="text-gray-400 font-serif italic text-xl mb-8">Your dream list is currently empty.</p>
                    <Link to="/" className="text-sm font-bold uppercase tracking-[0.3em] underline underline-offset-4">Explore the Collection</Link>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                    {wishlistedProducts.map(p => <ProductCard key={p.id} product={p} />)}
                </div>
            )}
        </div>
    );
};

// --- Main Layout ---

const NotificationPopup = () => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShow(true), 5000); // 5s after start
    return () => clearTimeout(timer);
  }, []);

  if (!show) return null;

  return (
    <motion.div 
      initial={{ x: 100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="fixed bottom-10 right-10 z-[100] max-w-sm w-full bg-white/90 backdrop-blur-md p-6 rounded-xl shadow-2xl border-l-[6px] border-primary"
    >
      <div className="flex gap-4">
        <div className="w-12 h-12 bg-rose-100 rounded-xl flex items-center justify-center shrink-0">
          <Bell className="w-6 h-6 text-primary" />
        </div>
        <div>
          <div className="flex justify-between items-start mb-1">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary">Promo Bycha!</p>
            <button onClick={() => setShow(false)}><X className="w-4 h-4 opacity-40 hover:opacity-100" /></button>
          </div>
          <h4 className="font-sans font-bold text-slate-800 text-sm leading-tight mb-2">Diskon 15% untuk pembelian minimal 3 kerudung voal hari ini.</h4>
          <p className="text-[10px] uppercase font-bold text-primary/40 tracking-widest">Gunakan Kode: BYCHA15</p>
        </div>
      </div>
    </motion.div>
  );
};

export default function App() {
  const [showSplash, setShowSplash] = useState(() => {
    // Show splash once per session
    const shown = sessionStorage.getItem('splash_shown');
    return !shown;
  });

  const handleSplashComplete = () => {
    setShowSplash(false);
    sessionStorage.setItem('splash_shown', 'true');
  };

  return (
    <AuthProvider>
      <CartProvider>
        <WishlistProvider>
          <Router>
            <AnimatePresence>
              {showSplash && <Splash onComplete={handleSplashComplete} />}
            </AnimatePresence>
            
            {!showSplash && (
              <div className="min-h-screen relative">
                <Navbar />
                <NotificationPopup />
                <main>
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/product/:id" element={<ProductDetail />} />
                    <Route path="/cart" element={<CartPage />} />
                    <Route path="/wishlist" element={<WishlistPage />} />
                    <Route path="/checkout" element={<CheckoutPage />} />
                    <Route path="/orders" element={<OrderHistory />} />
                    <Route path="*" element={<Navigate to="/" />} />
                  </Routes>
                </main>
                
                <footer className="bg-primary text-secondary pt-24 pb-12 mt-20">
                  <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12 border-b border-white/10 pb-20">
                    <div className="col-span-1 md:col-span-2">
                       <h2 className="text-4xl font-serif mb-6 tracking-widest">BYCHA</h2>
                       <p className="italic opacity-60 max-w-sm mb-8 leading-relaxed">Redefining elegance through simplicity and premium craftsmanship. Since 2024.</p>
                       <div className="flex gap-4">
                          <div className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center hover:bg-white hover:text-primary transition-all cursor-pointer">IG</div>
                          <div className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center hover:bg-white hover:text-primary transition-all cursor-pointer">TT</div>
                          <div className="w-10 h-10 rounded-full border border-white/20 flex items-center justify-center hover:bg-white hover:text-primary transition-all cursor-pointer">WA</div>
                       </div>
                    </div>
                    <div>
                      <h4 className="text-[10px] font-bold uppercase tracking-[0.3em] mb-6">Collections</h4>
                      <ul className="space-y-4 text-sm opacity-60 font-light">
                        <li><Link to="/" className="hover:opacity-100 transition-opacity">Pashmina Silk</Link></li>
                        <li><Link to="/" className="hover:opacity-100 transition-opacity">Instant Daily</Link></li>
                        <li><Link to="/" className="hover:opacity-100 transition-opacity">Premium Voal</Link></li>
                        <li><Link to="/" className="hover:opacity-100 transition-opacity">Bella Signature</Link></li>
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-[10px] font-bold uppercase tracking-[0.3em] mb-6">Support</h4>
                      <ul className="space-y-4 text-sm opacity-60 font-light">
                        <li><Link to="/" className="hover:opacity-100 transition-opacity">Shipping Policy</Link></li>
                        <li><Link to="/" className="hover:opacity-100 transition-opacity">Return & Exchange</Link></li>
                        <li><Link to="/" className="hover:opacity-100 transition-opacity">FAQ</Link></li>
                        <li><Link to="/" className="hover:opacity-100 transition-opacity">Contact Us</Link></li>
                      </ul>
                    </div>
                  </div>
                  <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row justify-between items-center text-[10px] uppercase font-bold tracking-widest opacity-40">
                    <p>© 2026 BYCHA BY KEISYA. ALL RIGHTS RESERVED.</p>
                    <div className="flex gap-8 mt-4 md:mt-0">
                      <span>Privacy Policy</span>
                      <span>Terms of Service</span>
                    </div>
                  </div>
                </footer>
              </div>
            )}
          </Router>
        </WishlistProvider>
      </CartProvider>
    </AuthProvider>
  );
}
