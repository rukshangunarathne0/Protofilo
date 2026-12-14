import * as React from "react";
import "./mywater-concept.css";

const image = (path) => `https://mywater.lk/image/cache/catalog/${path}`;
const products = [
  { id: "296", name: "RO Hot, Cool & Normal Water Filter", category: "RO systems", price: 62500, image: image("novo-600x600.jpg"), badge: "Bestseller", desc: "Pure water, at just the temperature you need." },
  { id: "274", name: "55W Philips UV Water Filter", category: "UV systems", price: 52500, image: image("products/new/my-water-uv-filter-600x600.jpg"), badge: "Popular choice", desc: "A powerful extra layer of water protection." },
  { id: "292", name: 'SW-20" Clear Water Filter', category: "Water filters", price: 7500, image: image("20-clear-600x600.jpg"), badge: "Everyday essential", desc: "A simple, dependable start to cleaner water." },
  { id: "243", name: "NOVO Water Purifier", category: "RO systems", price: 49000, image: image("novo-600x600.jpg"), badge: "For your home", desc: "Thoughtful filtration for the whole family." },
  { id: "259", name: "Electric Tap Water Heater", category: "Accessories", price: 5500, image: image("tap-600x600.jpeg"), badge: "Smart upgrade", desc: "Instant hot water, right from your tap." },
  { id: "252", name: "Sand Filter System", category: "Water filters", price: 58500, image: image("products/new/my-water-carbon-600x600.jpg"), badge: "High capacity", desc: "Reliable water treatment for bigger needs." },
  { id: "271", name: "6W Philips UV Lamp", category: "Replacement parts", price: 9500, image: image("products/new/my-water-uv-filter-600x600.jpg"), badge: "Replacement part", desc: "Keep your UV filtration performing at its best." },
  { id: "245", name: "SW-10000 LPD RO Plant", category: "Commercial", price: 650000, image: image("products/new/my-water-sw-10000-lpd-600x600.jpg"), badge: "Business solution", desc: "High-output purification for commercial use." },
];
const categories = ["All products", "RO systems", "UV systems", "Water filters", "Accessories", "Replacement parts", "Commercial"];
const lkr = (value) => `රු ${Number(value).toLocaleString("en-LK")}`;

function Arrow({ diagonal = false }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={diagonal ? "M7 17 17 7M8 7h9v9" : "M4 12h15m-6-6 6 6-6 6"} /></svg>;
}
function WaterMark() {
  return <svg viewBox="0 0 40 40" aria-hidden="true" fill="none"><path d="M20 3.5C16.2 10 8 18.3 8 25.1a12 12 0 0 0 24 0C32 18.3 23.8 10 20 3.5Z" fill="currentColor"/><path d="M14 26c.5 3.2 2.7 5 5.5 5.7" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" opacity=".8"/></svg>;
}
function BagIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>;
}

export default function MyWaterConcept() {
  React.useEffect(() => {
    document.title = "My Water — A clearer way to choose";
    document.querySelector('meta[name="description"]')?.setAttribute("content", "Discover thoughtful water filters, RO systems and water care essentials from My Water Sri Lanka.");
    document.documentElement.style.colorScheme = "light";
    document.documentElement.style.backgroundColor = "#fff";
    document.body.style.backgroundColor = "#fff";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#ffffff");
  }, []);
  const [category, setCategory] = React.useState("All products");
  const [search, setSearch] = React.useState("");
  const [sort, setSort] = React.useState("featured");
  const [cart, setCart] = React.useState({});
  const [cartOpen, setCartOpen] = React.useState(false);
  const [notice, setNotice] = React.useState("");
  const [menuOpen, setMenuOpen] = React.useState(false);
  const productsRef = React.useRef(null);
  const cartCount = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  const cartTotal = Object.entries(cart).reduce((sum, [id, quantity]) => sum + (products.find((product) => product.id === id)?.price || 0) * quantity, 0);
  const visibleProducts = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = products.filter((product) => (category === "All products" || product.category === category) && (!q || `${product.name} ${product.category} ${product.desc}`.toLowerCase().includes(q)));
    if (sort === "price-low") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-high") list = [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [category, search, sort]);
  const addToCart = (product) => {
    setCart((current) => ({ ...current, [product.id]: (current[product.id] || 0) + 1 }));
    setNotice(`${product.name} added to your basket`);
    window.setTimeout(() => setNotice(""), 2600);
  };
  const updateQuantity = (id, delta) => setCart((current) => {
    const next = { ...current };
    const quantity = (next[id] || 0) + delta;
    if (quantity <= 0) delete next[id]; else next[id] = quantity;
    return next;
  });
  const shop = () => productsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  return <div className="mw-concept">
    <div className="mw-announcement"><span>Clean water, made simple.</span><span className="mw-announcement-right">Water care for every space <span aria-hidden="true">·</span> Sri Lanka</span></div>
    <header className="mw-header">
      <a className="mw-brand" href="#home" aria-label="My Water home"><span className="mw-brand-mark"><WaterMark /></span><span className="mw-brand-words">my<span>water</span><small>PURE WATER. BETTER LIVING.</small></span></a>
      <button className="mw-menu-toggle" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen}><span/><span/></button>
      <nav className={`mw-nav ${menuOpen ? "is-open" : ""}`} aria-label="Main navigation">
        <a href="#shop" onClick={() => setMenuOpen(false)}>Shop</a><a href="#solutions" onClick={() => setMenuOpen(false)}>Solutions</a><a href="#why-mywater" onClick={() => setMenuOpen(false)}>Why My Water</a><a href="#contact" onClick={() => setMenuOpen(false)}>Contact</a>
      </nav>
      <div className="mw-header-actions"><button className="mw-search-button" onClick={() => { shop(); document.getElementById("mw-search")?.focus({ preventScroll: true }); }} aria-label="Search products"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="10.8" cy="10.8" r="6.7"/><path d="m16 16 4.5 4.5"/></svg></button><button className="mw-cart-button" onClick={() => setCartOpen(true)} aria-label={`Open basket, ${cartCount} items`}><BagIcon/><span>Basket</span><b>{cartCount}</b></button></div>
    </header>

    <main id="home">
      <section className="mw-hero">
        <div className="mw-hero-copy"><span className="mw-eyebrow"><i/> WATER, THOUGHTFULLY FILTERED</span><h1>Better water.<br/><em>Better every day.</em></h1><p>Discover dependable water solutions for your home, your family, and the way you live.</p><div className="mw-hero-actions"><button className="mw-button mw-button-primary" onClick={shop}>Explore our range <Arrow/></button><a className="mw-text-link" href="#solutions">Find your solution <Arrow diagonal/></a></div><div className="mw-hero-proof"><span className="mw-proof-icon"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="m12 3 8 3v5.5c0 4.5-3.2 7.8-8 9.5-4.8-1.7-8-5-8-9.5V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-5"/></svg></span><span><strong>Water solutions you can feel good about</strong><small>Expertise, choice and care in one place.</small></span></div></div>
        <div className="mw-hero-art" aria-label="Featured My Water filtration system"><div className="mw-art-orbit mw-art-orbit-one"/><div className="mw-art-orbit mw-art-orbit-two"/><div className="mw-water-drop mw-drop-one"/><div className="mw-water-drop mw-drop-two"/><img src={image("products/new/my-water-uv-filter-600x600.jpg")} alt="My Water UV filtration system" fetchPriority="high"/><div className="mw-floating-note"><span className="mw-note-symbol"><WaterMark/></span><span><b>A little more peace of mind.</b><small>Find a filter for your needs</small></span><Arrow diagonal/></div><span className="mw-art-caption">A better kind of everyday</span></div>
        <div className="mw-hero-index"><span>01</span><i/><span>03</span></div>
      </section>
      <div className="mw-trust-strip"><div><span className="mw-trust-icon">01</span><span><strong>Made for your water</strong><small>Solutions for everyday needs</small></span></div><div><span className="mw-trust-icon">02</span><span><strong>Choices for every home</strong><small>From simple filters to RO</small></span></div><div><span className="mw-trust-icon">03</span><span><strong>Here when you need us</strong><small>Guidance before and after</small></span></div></div>

      <section className="mw-shop-section" id="shop" ref={productsRef}>
        <div className="mw-section-heading"><div><span className="mw-eyebrow">THE MY WATER COLLECTION</span><h2>Find your flow.</h2><p>Thoughtful products for every drop, room and routine.</p></div><a className="mw-view-all" href="#shop" onClick={() => { setCategory("All products"); setSearch(""); }}>Browse all products <Arrow/></a></div>
        <div className="mw-shop-toolbar"><div className="mw-categories" role="group" aria-label="Filter products by category">{categories.map((item) => <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)} aria-pressed={category === item}>{item}</button>)}</div><div className="mw-product-tools"><label className="mw-search-field"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="10.8" cy="10.8" r="6.7"/><path d="m16 16 4.5 4.5"/></svg><input id="mw-search" placeholder="Search products" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search products"/>{search && <button onClick={() => setSearch("")} aria-label="Clear search">×</button>}</label><label className="mw-sort-label"><span>Sort:</span><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort products"><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></label></div></div>
        <div className="mw-results-label"><span>{visibleProducts.length} curated essentials</span><span>Prices in Sri Lankan rupees</span></div>
        {visibleProducts.length ? <div className="mw-product-grid">{visibleProducts.map((product, index) => <article className="mw-product-card" key={product.id} style={{ "--card-order": index }}><button className="mw-product-image" onClick={() => addToCart(product)} aria-label={`Add ${product.name} to basket`}><span className="mw-product-badge">{product.badge}</span><img src={product.image} alt={product.name} loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = image("products/new/my-water-uv-filter-600x600.jpg"); }}/><span className="mw-quick-add">Quick add <span>+</span></span></button><div className="mw-card-content"><span className="mw-product-category">{product.category}</span><h3>{product.name}</h3><p>{product.desc}</p><div className="mw-card-bottom"><strong>{lkr(product.price)}</strong><button onClick={() => addToCart(product)} aria-label={`Add ${product.name} to basket`}><span>Add to basket</span><b>+</b></button></div></div></article>)}</div> : <div className="mw-no-results"><span className="mw-no-results-icon"><WaterMark/></span><h3>No products found</h3><p>Try a different search or browse all products.</p><button onClick={() => { setSearch(""); setCategory("All products"); }}>Reset filters</button></div>}
      </section>

      <section className="mw-solution-band" id="solutions"><div className="mw-solution-image"><img src="/mywater/water-over-hands-pexels.jpg" alt="Hands in fresh flowing water at a kitchen tap" loading="lazy"/><span className="mw-solution-label">A better everyday ritual</span><a className="mw-photo-credit" href="https://www.pexels.com/photo/hand-holding-glass-of-tap-water-12644991/" target="_blank" rel="noreferrer">Photo via Pexels</a></div><div className="mw-solution-copy"><span className="mw-eyebrow">NOT SURE WHERE TO START?</span><h2>Good water starts<br/>with the right fit.</h2><p>Every home and business is different. Explore our range or talk to our team to find the right place to begin.</p><button className="mw-button mw-button-dark" onClick={shop}>Explore water solutions <Arrow/></button><span className="mw-solution-note"><i/> Here to help you choose with confidence</span></div></section>

      <section className="mw-why" id="why-mywater"><div className="mw-why-intro"><span className="mw-eyebrow">THE MY WATER DIFFERENCE</span><h2>Good water is<br/><em>personal.</em></h2><p>From the first question to the right replacement part, make water care feel clear and considered.</p><figure className="mw-why-image"><img src="/mywater/glass-at-tap-pexels.jpg" alt="A glass being filled with fresh water at a kitchen tap" loading="lazy"/><figcaption>Small moments. Better water.<a href="https://www.pexels.com/photo/person-pouring-water-on-clear-drinking-glass-4108676/" target="_blank" rel="noreferrer">Photo via Pexels</a></figcaption></figure></div><div className="mw-why-list"><article><span>01</span><div><h3>Find what fits your life</h3><p>Browse solutions for daily drinking water, whole-home use and more.</p></div><Arrow diagonal/></article><article><span>02</span><div><h3>Clear choices, no guesswork</h3><p>Understand the range and get help narrowing down what works for you.</p></div><Arrow diagonal/></article><article><span>03</span><div><h3>Support beyond the first drop</h3><p>Discover the accessories and replacement essentials that help keep things flowing.</p></div><Arrow diagonal/></article></div></section>
      <section className="mw-contact" id="contact"><div><span className="mw-eyebrow">WE’RE HERE TO HELP</span><h2>A question about your water?</h2><p>Tell us what you’re looking for and our team can help you explore the right next step.</p></div><a className="mw-button mw-button-primary" href="https://www.mywater.lk/index.php?route=information/contact">Talk to our team <Arrow/></a><span className="mw-contact-decoration"><WaterMark/></span></section>
    </main>
    <footer className="mw-footer"><a className="mw-brand mw-footer-brand" href="#home"><span className="mw-brand-mark"><WaterMark/></span><span className="mw-brand-words">my<span>water</span><small>PURE WATER. BETTER LIVING.</small></span></a><p>Water, thoughtfully filtered.<br/>A clearer way to choose.</p><div className="mw-footer-links"><a href="#shop">Shop</a><a href="#solutions">Solutions</a><a href="https://www.mywater.lk/index.php?route=information/contact">Contact</a></div><span className="mw-copyright">© 2026 My Water · Sri Lanka</span></footer>
    {notice && <div className="mw-toast" role="status"><span>✓</span>{notice}<button onClick={() => setCartOpen(true)}>View basket</button></div>}
    {cartOpen && <div className="mw-drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false); }}><aside className="mw-cart-drawer" role="dialog" aria-modal="true" aria-label="Your basket"><div className="mw-drawer-head"><div><span className="mw-eyebrow">YOUR SELECTION</span><h2>Your basket <span>({cartCount})</span></h2></div><button className="mw-drawer-close" onClick={() => setCartOpen(false)} aria-label="Close basket">×</button></div>{cartCount ? <><div className="mw-cart-items">{Object.entries(cart).map(([id, quantity]) => { const product = products.find((item) => item.id === id); return product && <div className="mw-cart-item" key={id}><img src={product.image} alt=""/><div className="mw-cart-item-copy"><span>{product.category}</span><h3>{product.name}</h3><strong>{lkr(product.price)}</strong><div className="mw-quantity"><button onClick={() => updateQuantity(id, -1)} aria-label={`Remove one ${product.name}`}>−</button><span>{quantity}</span><button onClick={() => updateQuantity(id, 1)} aria-label={`Add one ${product.name}`}>+</button></div></div></div>; })}</div><div className="mw-cart-summary"><p><span>Subtotal</span><strong>{lkr(cartTotal)}</strong></p><small>Delivery and final order details can be confirmed with our team.</small><a className="mw-button mw-button-primary" href="https://www.mywater.lk/index.php?route=information/contact">Continue to enquiry <Arrow/></a><button className="mw-continue-shopping" onClick={() => setCartOpen(false)}>Continue browsing</button></div></> : <div className="mw-empty-cart"><span><BagIcon/></span><h3>Your basket is waiting</h3><p>Explore our water care essentials and add something you need.</p><button className="mw-button mw-button-primary" onClick={() => { setCartOpen(false); shop(); }}>Explore products <Arrow/></button></div>}</aside></div>}
  </div>;
}
