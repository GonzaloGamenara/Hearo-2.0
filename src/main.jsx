// src/main.jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css'; // Acá es donde inyectamos Tailwind y el fondo base

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);