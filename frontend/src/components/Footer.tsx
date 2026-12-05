import { Link } from 'react-router';

// <Link>, not <a href>: an <a> would reload the whole app (auth back to "loading", socket reconnect).
function Footer() {
  return (
    <footer className="footer footer-center bg-base-100 font-matrix p-2 text-sm text-base-content/70">
      <nav className="flex gap-4">
        <Link to="/privacy" className="link link-hover">
          Privacy Policy
        </Link>
        <Link to="/terms" className="link link-hover">
          Terms of Service
        </Link>
      </nav>
    </footer>
  );
}

export default Footer;
