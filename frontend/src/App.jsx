import { IconContext } from '@phosphor-icons/react';
import { ToastProvider } from './components/ui/Toast.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { I18nProvider } from './i18n/I18nProvider.jsx';
import AppRouter from './routes/AppRouter.jsx';

// Phosphor duotone everywhere: a petrol line with a tinted second layer (see .icon tint in global.css).
const iconDefaults = { weight: 'duotone', size: 20, mirrored: false };

export default function App() {
  return (
    <I18nProvider>
      <IconContext.Provider value={iconDefaults}>
        <AuthProvider>
          <ToastProvider>
            <AppRouter />
          </ToastProvider>
        </AuthProvider>
      </IconContext.Provider>
    </I18nProvider>
  );
}
