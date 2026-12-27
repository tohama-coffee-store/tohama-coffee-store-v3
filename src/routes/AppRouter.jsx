import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { StorefrontLayout } from '@storefront/layouts/StorefrontLayout';
import { HomePage } from '@storefront/pages/HomePage';
import { CatalogPage } from '@storefront/pages/CatalogPage';
import { ProductDetailPage } from '@storefront/pages/ProductDetailPage';
import { CartPage } from '@storefront/pages/CartPage';
import { FoundationPage } from '@storefront/pages/FoundationPage';
import { AdminLoginPage } from '@admin/pages/AdminLoginPage';
import { ProtectedRoute } from '@admin/components/ProtectedRoute';
import { AdminLayout } from '@admin/layouts/AdminLayout';
import { AdminProductsPage } from '@admin/pages/AdminProductsPage';
import { AdminCategoriesPage } from '@admin/pages/AdminCategoriesPage';

/**
 * الموجه الرئيسي للتطبيق:
 * يفصل بوضوح مسارات واجهة العملاء (/) عن بوابة دخول الإدارة (/admin/login) ولوحة الإدارة المحمية (/admin/*).
 */
export function AppRouter() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        {/* مسارات واجهة العملاء */}
        <Route element={<StorefrontLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<CatalogPage />} />
          <Route path="/category/:slug" element={<CatalogPage />} />
          <Route path="/product/:slug" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/design-system" element={<FoundationPage />} />
        </Route>

        {/* بوابة تسجيل دخول الإدارة */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* مسارات الإدارة المحمية */}
        <Route path="/admin" element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/products" replace />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="*" element={<Navigate to="/admin/products" replace />} />
          </Route>
        </Route>

        {/* توجيه المسارات غير المعروفة إلى الصفحة الرئيسية للمتجر */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
