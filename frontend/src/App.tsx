import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import { Routes, Route, Navigate } from 'react-router';
import HomePage from './pages/HomePage';
import NavBar from './components/NavBar';
import ProfilePage from './pages/ProfilePage';
import DlePage from './pages/DlePage';
import LeaderboardPage from './pages/LeaderboardPage';
import EditProfilePage from './pages/EditProfilePage';
import MessagesPage from './pages/MessagesPage';
import AdminPage from './pages/AdminPage';
import { useAuth } from './useAuth';
import Spinner from './components/Spinner';
import VerifyEmailPage from './pages/VerifyEmailPage';
import TwoFactorLoginPage from './pages/TwoFactorLoginPage';
import { Toaster } from 'sonner';
import Footer from './components/Footer';
import PrivacyPage from './pages/PrivacyPage';
import TermsPage from './pages/TermsPage';

function App() {
  const auth = useAuth();

  if (auth.authState.authStatus === 'loading') {
    return <Spinner size="lg" />;
  }

  let loginElement,
    registerElement,
    profileElement,
    editProfileElement,
    messagesElement,
    dleElement,
    leaderboardElement,
    verifyEmailElement,
    verify2faElement,
    homeElement,
    adminElement;
  if (auth.authState.authStatus == 'logged-in' && auth.authState.user.emailVerifiedAt !== null) {
    loginElement = <Navigate to="/" replace />;
    registerElement = <Navigate to="/" replace />;
    profileElement = <ProfilePage />;
    homeElement = <HomePage />;
    editProfileElement = <EditProfilePage user={auth.authState.user} />;
    messagesElement = <MessagesPage />;
    dleElement = <DlePage />;
    leaderboardElement = <LeaderboardPage />;
    const role = auth.authState.user.role;
    if (role === 'MODERATOR' || role === 'ADMIN' || role === 'OWNER') {
      adminElement = <AdminPage />;
    } else {
      adminElement = <Navigate to="/" replace />;
    }
    verifyEmailElement = <Navigate to="/" replace />;
    verify2faElement = <Navigate to="/" replace />;
  } else if (auth.authState.authStatus === 'logged-in') {
    verifyEmailElement = <VerifyEmailPage />;
    loginElement = <Navigate to="/verify-email" replace />;
    registerElement = <Navigate to="/verify-email" replace />;
    profileElement = <Navigate to="/verify-email" replace />;
    editProfileElement = <Navigate to="/verify-email" replace />;
    messagesElement = <Navigate to="/verify-email" replace />;
    dleElement = <Navigate to="/verify-email" replace />;
    leaderboardElement = <Navigate to="/verify-email" replace />;
    homeElement = <Navigate to="/verify-email" replace />;
    verify2faElement = <Navigate to="/" replace />;
    adminElement = <Navigate to="/verify-email" replace />;
  } else {
    homeElement = <Navigate to="/login" replace />;
    loginElement = <LoginPage />;
    registerElement = <RegisterPage />;
    profileElement = <Navigate to="/login" replace />;
    editProfileElement = <Navigate to="/login" replace />;
    messagesElement = <Navigate to="/login" replace />;
    dleElement = <Navigate to="/login" replace />;
    leaderboardElement = <Navigate to="/login" replace />;
    adminElement = <Navigate to="/login" replace />;
    verifyEmailElement = <Navigate to="/login" replace />;
    verify2faElement = <TwoFactorLoginPage />;
  }
  return (
    <div className="App min-h-dvh w-full flex flex-col">
      <Toaster position="bottom-right" />
      <NavBar></NavBar>
      <div className="flex flex-col flex-1 justify-center items-center p-4">
        <Routes>
          <Route path="/login" element={loginElement} />
          <Route path="/register" element={registerElement} />
          <Route path="/editProfile" element={editProfileElement} />
          <Route path="/verify-email" element={verifyEmailElement} />
          <Route path="/2fa/verify" element={verify2faElement} />
          <Route path="/users/:username" element={profileElement} />
          <Route path="/messages/:username" element={messagesElement} />
          <Route path="/" element={homeElement} />
          <Route path="/dle" element={dleElement} />
          <Route path="/leaderboard" element={leaderboardElement} />
          <Route path="/admin" element={adminElement} />
          {/* Public in every auth state: readable before registering, so no per-state element. */}
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <Footer />
    </div>
  );
}

export default App;
