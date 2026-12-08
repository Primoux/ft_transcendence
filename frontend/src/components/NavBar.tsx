import { Link, useLocation } from 'react-router';
import type { KeyboardEvent } from 'react';
import { ChevronDown, Menu, Trophy } from 'lucide-react';
import { useAuth } from '../useAuth';
import { getGameMode } from '../gameModes';
import { Avatar } from './Avatar';

// the dropdown is CSS-only and stays open as long as focus is inside it,
// so every item has to drop the focus on its way out
function closeMenu() {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

// Escape doesn't close a focus-based dropdown on its own
function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeMenu();
  }
}

// Same order as the home page. Built from the home page's mode data, so titles and links
// live in one place; a mode without a link isn't released yet.
const navModes = ['commander', 'classic', 'hardcore'].map(getGameMode);

// Unreleased modes: greyed-out text that still reacts (grey background on hover and
// press, not-allowed cursor) so it's clearly there but not available yet. The active:
// classes replace daisyUI's dark "pressed" menu colour with the same light grey.
const unreleasedClass =
  'cursor-not-allowed font-matrix text-base text-base-content/20 active:bg-base-content/10 active:text-base-content/20';

function NavBar() {
  const auth = useAuth();
  const location = useLocation();
  const user = auth.authState.user;
  const logout = auth.logout;

  const authButtonClass = 'btn btn-primary min-w-28';

  let accountElement;
  if (user) {
    const canSeeAdmin = user.role === 'MODERATOR' || user.role === 'ADMIN' || user.role === 'OWNER';
    accountElement = (
      <div className="dropdown dropdown-end" onKeyDown={closeOnEscape}>
        {/* below sm only the avatar shows, so the label gives the button its name */}
        <div
          tabIndex={0}
          role="button"
          aria-label={`Account menu for ${user.username}`}
          className="btn btn-ghost gap-2"
        >
          <Avatar user={user} className="h-8 w-8" />
          <span className="hidden max-w-32 truncate sm:inline-block">{user.username}</span>
          <ChevronDown className="size-3 opacity-60" />
        </div>
        <ul
          tabIndex={0}
          className="menu dropdown-content bg-base-100 border border-base-300 rounded-box mt-2 w-44 p-2 shadow-xl"
        >
          <li>
            <Link to={`/users/${user.username}`} onClick={closeMenu}>
              Profile
            </Link>
          </li>
          {canSeeAdmin && (
            <li>
              <Link to="/admin" onClick={closeMenu}>
                Admin
              </Link>
            </li>
          )}
          <li>
            <button
              onClick={() => {
                closeMenu();
                logout();
              }}
              className="text-error"
            >
              Log out
            </button>
          </li>
        </ul>
      </div>
    );
  } else if (location.pathname === '/login') {
    accountElement = (
      <Link to="/register" className={authButtonClass}>
        Register
      </Link>
    );
  } else {
    accountElement = (
      <Link to="/login" className={authButtonClass}>
        Log in
      </Link>
    );
  }

  // rendered in both the desktop bar and the mobile dropdown
  const modeItems = navModes.map((mode) => (
    <li key={mode.id}>
      {mode.link ? (
        <Link
          to={mode.link}
          onClick={closeMenu}
          className={`font-matrix text-base ${location.pathname === mode.link ? 'menu-active' : ''}`}
        >
          {mode.title}
        </Link>
      ) : (
        <span aria-disabled="true" className={unreleasedClass}>
          {mode.title}
        </span>
      )}
    </li>
  ));
  // not a game mode: a plain link beside the account menu, accent colour when active
  const isLeaderboard = location.pathname === '/leaderboard';
  const leaderboardLink = (
    <Link
      to="/leaderboard"
      aria-label="Leaderboard"
      className={`flex items-center gap-1.5 px-2 text-base hover:underline ${isLeaderboard ? 'text-accent' : ''}`}
    >
      <Trophy className="size-5" aria-hidden="true" />
      <span className="hidden lg:inline">Leaderboard</span>
    </Link>
  );

  return (
    // sticky: stays at the top while scrolling; select-none: double-clicking the bar
    // doesn't highlight its text
    <div className="navbar sticky top-0 z-40 bg-base-100 shadow-lg rounded-sm px-4 select-none font-matrix">
      {/* min-w-0: lets the side sections shrink below their content width */}
      <div className="navbar-start min-w-0 gap-1">
        {/* hamburger, only below md where the centre menu is hidden */}
        <div className="dropdown md:hidden" onKeyDown={closeOnEscape}>
          <div
            tabIndex={0}
            role="button"
            aria-label="Open navigation"
            className="btn btn-ghost btn-square"
          >
            <Menu className="size-5" />
          </div>
          <ul
            tabIndex={0}
            className="menu menu-sm dropdown-content bg-base-100 border border-base-300 rounded-box mt-2 w-44 p-2 shadow-xl"
          >
            {modeItems}
          </ul>
        </div>
        <Link to="/" className="font-beleren-sc text-2xl whitespace-nowrap sm:text-3xl">
          MagicDle
        </Link>
      </div>
      <div className="navbar-center hidden md:flex">
        <ul className="menu menu-horizontal gap-1">{modeItems}</ul>
      </div>
      <div className="navbar-end min-w-0 gap-1">
        {user && leaderboardLink}
        {accountElement}
      </div>
    </div>
  );
}

export default NavBar;
