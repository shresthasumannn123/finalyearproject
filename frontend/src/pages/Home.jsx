import { Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { getStorageUrl } from '../config/api';
import '../styles/Home.css';

const API = 'http://localhost:8000/api'

function getToken() {
  return localStorage.getItem('token')
}

export default function Home() {
  const navigate = useNavigate()
  const [trainers, setTrainers] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [gymPhotos, setGymPhotos] = useState([])
  const [trainerSearch, setTrainerSearch] = useState('')
  const [showAllTrainers, setShowAllTrainers] = useState(false)
  const [quantities, setQuantities] = useState({})
  const [orderLoadingId, setOrderLoadingId] = useState(null)

  const placeholderTrainerImage = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="100%" height="100%" fill="%23181818"/><text x="50%" y="52%" fill="%23c8ff00" font-size="16" text-anchor="middle" font-family="Arial">Trainer</text></svg>'
  const placeholderProductImage = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="100%" height="100%" fill="%23181818"/><text x="50%" y="52%" fill="%23c8ff00" font-size="16" text-anchor="middle" font-family="Arial">Product</text></svg>'

  useEffect(() => {
    Promise.all([
      fetch(`${API}/trainers`).then(res => res.json()),
      fetch(`${API}/products`).then(res => res.json())
    ])
      .then(([trainerData, productsData]) => {
        const trainerList = Array.isArray(trainerData) ? trainerData : (trainerData.data || trainerData.trainers || [])
        const productList = Array.isArray(productsData) ? productsData : (productsData.data || productsData.products || [])
        setTrainers(trainerList)
        setProducts(productList)
        setLoading(false)
      })
      .catch(() => {
        setError(true)
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    // Fetch gym settings from backend
    fetch(`${API}/gym-settings`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.settings) {
          // Handle both single photo and photo array
          const photos = []
          if (data.settings.gym_photo) {
            photos.push(data.settings.gym_photo)
          }
          if (data.settings.gym_photos && Array.isArray(data.settings.gym_photos)) {
            photos.push(...data.settings.gym_photos)
          }
          // Remove duplicates
          const uniquePhotos = [...new Set(photos)]
          if (uniquePhotos.length > 0) {
            setGymPhotos(uniquePhotos.map(getStorageUrl))
          }
        }
      })
      .catch(err => {
        console.log('Could not fetch gym settings:', err)
      })
  }, [])

  const filteredTrainers = trainers.filter((trainer) => {
    const fullName = `${trainer.first_name || ''} ${trainer.last_name || ''}`.toLowerCase()
    const specialization = `${trainer.specialization || ''}`.toLowerCase()
    const query = trainerSearch.toLowerCase().trim()
    if (!query) return true
    return fullName.includes(query) || specialization.includes(query)
  })

  const visibleTrainers = showAllTrainers ? filteredTrainers : filteredTrainers.slice(0, 4)

  const handleBuyProduct = async (product) => {
    const token = getToken()
    if (!token) {
      alert('Please login first to buy products.')
      navigate('/login')
      return
    }

    const quantity = Number(quantities[product.id] || 1)
    if (!quantity || quantity < 1) {
      alert('Please choose a valid quantity')
      return
    }

    setOrderLoadingId(product.id)
    try {
      const res = await fetch(`${API}/products/${product.id}/buy`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ quantity }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.message || 'Failed to place order')
      }

      alert(`Order placed: ${product.name} x ${quantity}`)
      setQuantities((prev) => ({ ...prev, [product.id]: 1 }))
    } catch (e) {
      alert(e.message || 'Unable to place order')
    } finally {
      setOrderLoadingId(null)
    }
  }

  return (
    <div className="home-container">
      {/* Navigation */}
      <nav className="navbar">
        <div className="nav-content">
          <h1 className="logo">ZYM<span>FITNESS</span></h1>
          <div className="nav-links">
            <a href="#about" className="nav-link">About</a>
            <a href="#products" className="nav-link">Products</a>
            <Link to="/login" className="nav-link">Login</Link>
            <Link to="/register" className="nav-link btn-nav">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-overlay"></div>
        <div className="hero-inner">
          <p className="hero-tag">THE FUTURE OF FITNESS MANAGEMENT</p>
          <h2 className="hero-title">ELEVATE YOUR<br />FITNESS JOURNEY</h2>
          <p className="hero-subtitle">
            Complete gym management, membership tracking, attendance monitoring,
            and seamless Khalti payments — all in one powerful platform.
          </p>
          <div className="hero-buttons">
            <Link to="/register" className="btn-accent">START NOW</Link>
            <a href="#about" className="btn-outline">LEARN MORE</a>
          </div>
        </div>
        <div className="scroll-indicator">
          <span>SCROLL DOWN</span>
          <div className="scroll-line"></div>
        </div>
      </section>

      {/* Zym Hall Photo Section */}
      <section className="zymhall-section">
        <div className="section-inner" style={{ padding: '40px 0' }}>
          <h3 className="section-title center">Welcome to Zym Hall</h3>
          <p className="section-desc center" style={{ maxWidth: 700, margin: '0 auto 24px' }}>
            Experience our state-of-the-art gym floor, modern equipment, and vibrant training space.
            This is where members transform goals into results.
          </p>
          {gymPhotos.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginTop: '20px' }}>
              {gymPhotos.map((photo, idx) => (
                <img
                  key={idx}
                  src={photo}
                  alt={`Zym Hall ${idx + 1}`}
                  style={{ width: '100%', height: '300px', objectFit: 'cover', borderRadius: 16, boxShadow: '0 18px 40px rgba(0,0,0,0.18)' }}
                  onError={(e) => { e.target.src = "https://images.unsplash.com/photo-1554284126-521a92b2f545?auto=format&fit=crop&w=1200&q=80" }}
                />
              ))}
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <img
                src="https://images.unsplash.com/photo-1554284126-521a92b2f545?auto=format&fit=crop&w=1200&q=80"
                alt="Zym Hall"
                style={{ maxWidth: '100%', borderRadius: 16, boxShadow: '0 18px 40px rgba(0,0,0,0.18)' }}
              />
            </div>
          )}
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="about-section">
        <div className="section-inner">
          <div className="about-grid">
            <div className="about-text">
              <p className="section-tag">ABOUT ZYM FITNESS</p>
              <h3 className="section-title">A HIGHER LEVEL<br />OF PERFORMANCE</h3>
              <p className="section-desc">
                Zym Fitness delivers a comprehensive gym management experience.
                From seamless member registration to real-time attendance tracking,
                our platform empowers gym owners and members alike with cutting-edge tools
                designed for the modern fitness industry.
              </p>
              <p className="section-desc">
                We combine intuitive design with powerful technology to deliver
                operational efficiency, member engagement, and financial clarity —
                setting a new standard for fitness management.
              </p>
              {/* Loading/Error State */}
              {loading && <div style={{color:'var(--accent)',padding:'20px'}}>Loading...</div>}
              {error && <div style={{color:'var(--danger)',padding:'20px'}}>Error loading data. Please check your backend/API.</div>}
              {/* Trainer Profile */}
              {!loading && !error && trainers.length > 0 && (
                <div className="trainer-grid">
                  <h4>Meet Our Trainers</h4>
                  <div className="trainer-tools">
                    <input
                      type="text"
                      placeholder="Search trainer by name or specialization"
                      value={trainerSearch}
                      onChange={(e) => setTrainerSearch(e.target.value)}
                      className="trainer-search"
                    />
                    <button className="btn-outline trainer-toggle" onClick={() => setShowAllTrainers((prev) => !prev)}>
                      {showAllTrainers ? 'Show Less' : 'Show All'}
                    </button>
                  </div>
                  <div className="trainer-cards">
                    {visibleTrainers.map(trainer => (
                      <div key={trainer.id} className="trainer-card">
                        <img
                          src={trainer.profile_photo_url ? getStorageUrl(trainer.profile_photo_url) : placeholderTrainerImage}
                          alt={`${trainer.first_name} ${trainer.last_name}`}
                          className="trainer-img"
                          onError={(e) => { e.currentTarget.src = placeholderTrainerImage }}
                        />
                        <div className="trainer-info">
                          <div className="trainer-name">{trainer.first_name} {trainer.last_name}</div>
                          <div className="trainer-specialization">{trainer.specialization || 'Fitness'}</div>
                          <div className="trainer-email">{trainer.email}</div>
                        </div>
                      </div>
                    ))}
                    {visibleTrainers.length === 0 && (
                      <p className="empty-note">No trainers found for this search.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="about-visual">
              <div className="visual-box">
                <span className="visual-number">70+</span>
                <span className="visual-label">Active Locations</span>
              </div>
              <div className="visual-box">
                <span className="visual-number">5K+</span>
                <span className="visual-label">Members Managed</span>
              </div>
              <div className="visual-box accent">
                <span className="visual-number">99%</span>
                <span className="visual-label">Uptime Guaranteed</span>
              </div>
              <div className="visual-box">
                <span className="visual-number">24/7</span>
                <span className="visual-label">Support Available</span>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* Products Section */}
      <section id="products" className="products-section">
        <div className="section-inner">
          <p className="section-tag center">PRODUCTS AVAILABLE</p>
          <h3 className="section-title center">GYM PRODUCTS & SUPPLEMENTS</h3>
          <div className="products-grid">
            {loading && <p style={{ color: 'var(--accent)', textAlign: 'center', padding: '20px' }}>Loading products...</p>}
            {error && <p style={{ color: 'var(--danger)', textAlign: 'center', padding: '20px' }}>Error loading products.</p>}
            {!loading && !error && products.length === 0 && (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>No products available.</p>
            )}
            {!loading && !error && products.length > 0 && (
              products.map(product => (
                <div className="product-card" key={product.id}>
                  <img src={product.image_url ? '/storage/' + product.image_url : placeholderProductImage} alt={product.name} className="product-img" />
                  <div className="product-info">
                    <h4>{product.name}</h4>
                    <p>{product.description}</p>
                    <div className="product-price">Rs. {product.price}</div>
                    <div className="product-actions">
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={quantities[product.id] || 1}
                        onChange={(e) => setQuantities((prev) => ({ ...prev, [product.id]: e.target.value }))}
                        className="qty-input"
                      />
                      <button
                        className="btn-accent buy-btn"
                        onClick={() => handleBuyProduct(product)}
                        disabled={orderLoadingId === product.id}
                      >
                        {orderLoadingId === product.id ? 'Buying...' : 'Buy Now'}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="section-inner">
          <h3 className="cta-title">READY TO TRANSFORM<br />YOUR GYM?</h3>
          <p className="cta-desc">
            Join thousands of gyms that trust Zym Fitness for their management needs.
          </p>
          <div className="cta-buttons">
            <Link to="/register" className="btn-accent large">GET STARTED FREE</Link>
            <Link to="/login" className="btn-outline large">SIGN IN</Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-grid">
            <div className="footer-col">
              <h4 className="footer-logo">ZYM<span>FITNESS</span></h4>
              <p className="footer-desc">The future of fitness management — powerful, intuitive, and built for growth.</p>
            </div>
            <div className="footer-col">
              <h5>Platform</h5>
              <a href="#about">About</a>
              <a href="#products">Products</a>
            </div>
            <div className="footer-col">
              <h5>Account</h5>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </div>
            <div className="footer-col">
              <h5>Contact</h5>
              <a href="mailto:info@zymfitness.com">info@zymfitness.com</a>
              <span>Kathmandu, Nepal</span>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2026 Zym Fitness. All Rights Reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
