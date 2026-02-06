export default function Dashboard({ user }) {
  const stats = [
    { label: 'Available Books', value: '2,450', icon: 'book' },
    { label: 'Your Borrowed', value: '3', icon: 'borrowed' },
    { label: 'Upcoming Due', value: '1', icon: 'due' },
    { label: 'Recommendations', value: '12', icon: 'star' }
  ]

  return (
    <div className="dashboard">
      <div className="hero">
        <h1>Welcome to Librobot</h1>
        <p>Your smart library assistant powered by AI</p>
        <div className="hero-buttons">
          <button className="btn-primary">Browse Catalog</button>
          <button className="btn-secondary">Ask AI Assistant</button>
        </div>
      </div>

      <div className="stats-grid">
        {stats.map((stat, i) => (
          <div key={i} className="stat-card">
            <span className="stat-icon">{stat.icon}</span>
            <div className="stat-content">
              <p className="stat-label">{stat.label}</p>
              <p className="stat-value">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <section className="featured-section">
        <h2>Featured & Recent</h2>
        <div className="featured-grid">
          <div className="featured-card">
            <div className="book-cover" style={{ background: 'linear-gradient(135deg, #2ecc71, #27ae60)' }}>AI</div>
            <h3>Introduction to AI</h3>
            <p>9/10 • 2,340 borrows</p>
          </div>
          <div className="featured-card">
            <div className="book-cover" style={{ background: 'linear-gradient(135deg, #3498db, #2980b9)' }}>ML</div>
            <h3>Machine Learning Basics</h3>
            <p>8.5/10 • 1,850 borrows</p>
          </div>
          <div className="featured-card">
            <div className="book-cover" style={{ background: 'linear-gradient(135deg, #e74c3c, #c0392b)' }}>DS</div>
            <h3>Data Science Handbook</h3>
            <p>9.2/10 • 3,120 borrows</p>
          </div>
        </div>
      </section>
    </div>
  )
}
