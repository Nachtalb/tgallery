import { Link, useLocation } from 'react-router-dom';
import './Navigation.css';

const Navigation = () => {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="navigation">
      <Link
        to="/gallery"
        className={`nav-item ${isActive('/gallery') ? 'active' : ''}`}
      >
        📷 Gallery
      </Link>
      <Link
        to="/bulk"
        className={`nav-item ${isActive('/bulk') ? 'active' : ''}`}
      >
        ✅ Bulk Edit
      </Link>
      <Link
        to="/tinder"
        className={`nav-item ${isActive('/tinder') ? 'active' : ''}`}
      >
        👆 Tinder
      </Link>
      <Link
        to="/categories"
        className={`nav-item ${isActive('/categories') ? 'active' : ''}`}
      >
        🏷️ Categories
      </Link>
    </nav>
  );
};

export default Navigation;
