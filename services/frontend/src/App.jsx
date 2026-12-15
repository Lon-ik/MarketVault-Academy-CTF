import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./auth";
import FlagToast from "./components/FlagToast";
import Layout from "./components/Layout";
import ChallengePage from "./pages/Challenge";
import CheckoutPage from "./pages/Checkout";
import DashboardPage from "./pages/Dashboard";
import LoginPage from "./pages/Login";
import NotFoundPage from "./pages/NotFound";
import PathPage from "./pages/Path";
import ProductDetailsPage from "./pages/ProductDetails";
import ProfilePage from "./pages/Profile";
import RegisterPage from "./pages/Register";
import SearchPage from "./pages/Search";
import ShopPage from "./pages/Shop";
import SupportPage from "./pages/Support";
import TrackPage from "./pages/Track";

const DefensiveLessonsPage = lazy(() => import("./pages/DefensiveLessons"));

function Protected({ children }) {
  const { user, loading } = useAuth();
  const { pathname, search, hash } = useLocation();
  if (loading) {
    return <div className="loading-screen">Проверяю сессию…</div>;
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: pathname + search + hash }} replace />;
  }
  return children;
}

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          element={
            <Protected>
              <Layout />
            </Protected>
          }
        >
          <Route path="/" element={<ShopPage />} />
          <Route path="/product/:id" element={<ProductDetailsPage />} />
          <Route path="/cart" element={<Navigate to="/checkout" replace />} />
          <Route path="/challenges" element={<DashboardPage />} />
          <Route path="/challenges/lessons" element={
            <Suspense fallback={<div className="loading-screen" role="status">Загружаем разборы…</div>}>
              <DefensiveLessonsPage />
            </Suspense>
          } />
          <Route path="/path" element={<PathPage />} />
          <Route path="/track/:id" element={<TrackPage />} />
          <Route path="/challenge/:slug" element={<ChallengePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/support" element={<SupportPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/leaderboard" element={<Navigate to="/path" replace />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <FlagToast />
    </>
  );
}
