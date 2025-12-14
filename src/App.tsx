import { AuthProvider, useAuth } from './contexts/AuthContext';
import AuthPage from './components/auth/AuthPage';
import OrganizationSetup from './components/onboarding/OrganizationSetup';
import Dashboard from './components/dashboard/Dashboard';

function AppContent() {
  // const { user, userProfile, loading } = useAuth();

  // if (loading) {
  //   return (
  //     <div className="min-h-screen bg-slate-50 flex items-center justify-center">
  //       <div className="text-center">
  //         <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
  //         <p className="text-slate-600">Loading...</p>
  //       </div>
  //     </div>
  //   );
  // }

  // if (!user) {
  //   return <AuthPage />;
  // }

  // if (!userProfile?.organization_id) {
  //   return <OrganizationSetup />;
  // }

  // AUTH DISABLED - Show dashboard directly
  return <Dashboard />;
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
