import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource-variable/manrope';
import '@fontsource-variable/playfair-display';
import './index.css';
import App from './App';
import { AuroraBackground } from './components/AuroraBackground';
import { ConfigMissing } from './pages/ConfigMissing';
import { isSupabaseConfigured } from './lib/supabase';

// Service Worker регистрируем только в production-сборке (HTTPS или localhost).
// Приложение кэширует оболочку (HTML/JS/CSS/шрифты/иконки), но не данные Supabase:
// для реальной синхронизации нужна сеть.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegisterError(error) {
      console.warn('Service Worker не зарегистрирован:', error);
    },
  });
}

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Не найден корневой элемент #root');

createRoot(rootElement).render(
  <StrictMode>
    {isSupabaseConfigured ? (
      <App />
    ) : (
      <>
        <AuroraBackground />
        <ConfigMissing />
      </>
    )}
  </StrictMode>,
);
