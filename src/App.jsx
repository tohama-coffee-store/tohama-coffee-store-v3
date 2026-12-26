import { CartProvider } from '@storefront/context/CartContext';
import { AuthProvider } from '@admin/context/AuthContext';
import { AppRouter } from './routes/AppRouter';

export function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <AppRouter />
      </CartProvider>
    </AuthProvider>
  );
}

export default App;
