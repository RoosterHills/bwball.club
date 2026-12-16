import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import SiteLayout from '@/components/site/SiteLayout';
import Home from '@/pages/Home';
import TeamHub from '@/pages/TeamHub';
import SportHome from '@/pages/SportHome';
import Dashboard from '@/pages/Dashboard';
import Schedule from '@/pages/Schedule';
import Join from '@/pages/Join';
import InviteWorkspace from '@/pages/InviteWorkspace';
import RegistrationCenter from '@/pages/RegistrationCenter';
import GameChangerHub from '@/pages/GameChangerHub';
import VolunteerCenter from '@/pages/VolunteerCenter';
import ParentResources from '@/pages/ParentResources';
import SponsorCenter from '@/pages/SponsorCenter';
import News from '@/pages/News';
import CoachesCorner from '@/pages/CoachesCorner';
import Admin from '@/pages/Admin';
import StatsVault from '@/pages/StatsVault';
import Gallery from '@/pages/Gallery';
import Players from '@/pages/Players';
import MyPlayersPage from '@/pages/MyPlayersPage';
import TradingCards from '@/pages/TradingCards';
import Teams from '@/pages/Teams';
import Records from '@/pages/Records';
import Activity from '@/pages/Activity';
import PlayerProfile from '@/pages/PlayerProfile';
import Stories from '@/pages/Stories';
import Members from '@/pages/Members';
import Membership from '@/pages/Membership';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Mfa from '@/pages/Mfa';
import ProtectedRoute from '@/components/ProtectedRoute';
import AdminGate from '@/components/admin/AdminGate';
import CoachGate from '@/components/coach/CoachGate';
import CoachDashboard from '@/pages/CoachDashboard';
import TeamFormPage from '@/pages/TeamFormPage';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Render the main app
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/basketball" element={<SportHome />} />
        <Route path="/baseball" element={<SportHome />} />
        <Route path="/teams" element={<Teams />} />
        <Route path="/teams/:teamId" element={<TeamHub />} />
        <Route path="/forms/:formId" element={<TeamFormPage />} />
        <Route path="/join" element={<Join />} />
        <Route path="/:slug" element={<TeamHub />} />
        <Route path="/:sport/:slug" element={<TeamHub />} />
        <Route path="/schedule" element={<Schedule />} />
        <Route path="/enrollment" element={<RegistrationCenter />} />
        <Route path="/gamechanger" element={<GameChangerHub />} />
        <Route path="/volunteer" element={<VolunteerCenter />} />
        <Route path="/parents" element={<ParentResources />} />
        <Route path="/sponsors" element={<SponsorCenter />} />
        <Route path="/news" element={<News />} />
        <Route path="/coaches" element={<CoachesCorner />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/stories" element={<Stories />} />
        <Route
          element={
            <ProtectedRoute unauthenticatedElement={<Navigate to="/login" replace />} />
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/membership" element={<Membership />} />
          <Route path="/members" element={<Members />} />
          <Route path="/my-players" element={<MyPlayersPage />} />
          <Route path="/players" element={<Players />} />
          <Route path="/players/:playerId" element={<PlayerProfile />} />
          <Route path="/cards" element={<TradingCards />} />
          <Route path="/records" element={<Records />} />
          <Route path="/activity" element={<Activity />} />
        </Route>
        <Route element={<CoachGate />}>
          <Route path="/coach" element={<CoachDashboard />} />
          <Route path="/invite" element={<InviteWorkspace />} />
        </Route>
        <Route element={<AdminGate />}>
          <Route path="/admin" element={<Admin />} />
          <Route path="/vault" element={<StatsVault />} />
        </Route>
      </Route>

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/mfa" element={<Mfa />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App