import { useState } from 'react';
import HomePage, { type Page } from '@/pages/HomePage';
import AuthPage from '@/pages/AuthPage';
import ChatsPage from '@/pages/ChatsPage';
import MyAdsPage from '@/pages/MyAdsPage';
import ProfilePage from '@/pages/ProfilePage';
import AdminPanel from '@/pages/AdminPanel';
import AdminLogin from '@/pages/AdminLogin';
import { AuthProvider, useAuth } from '@/lib/auth';
import type { Ad } from '@/lib/supabase';

type View = 'home' | 'auth' | 'chats' | 'myads' | 'profile' | 'admin' | 'adminlogin';

function Shell() {
  const { userId, isAdmin, loading } = useAuth();
  const [view, setView] = useState<View>('home');
  const [chatAd, setChatAd] = useState<Ad | null>(null);

  function navigate(page: Page) {
    if (page === 'admin') {
      setView(isAdmin ? 'admin' : 'adminlogin');
      return;
    }
    // auth-required pages fall back to the auth screen
    if (['chats', 'myads', 'profile'].includes(page) && !userId) {
      setView('auth');
      return;
    }
    setView(page as View);
  }

  if (view === 'auth') return <AuthPage onBack={() => setView('home')} />;

  if (view === 'adminlogin') {
    return <AdminLogin onSuccess={() => setView('admin')} onBack={() => setView('home')} />;
  }

  if (view === 'admin') {
    if (loading) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-emerald-950">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-400 border-t-transparent" />
        </div>
      );
    }
    if (isAdmin) return <AdminPanel onBack={() => setView('home')} />;
    return <AdminLogin onSuccess={() => setView('admin')} onBack={() => setView('home')} />;
  }

  if (view === 'chats' && userId) {
    return <ChatsPage openAd={chatAd} onClose={() => setView('home')} />;
  }

  if (view === 'myads' && userId) {
    return <MyAdsPage onNew={() => setView('home')} />;
  }

  if (view === 'profile' && userId) {
    return <ProfilePage />;
  }

  return (
    <HomePage
      onNavigate={navigate}
      onOpenChat={(ad) => {
        setChatAd(ad);
        setView(userId ? 'chats' : 'auth');
      }}
    />
  );
}

function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}

export default App;
