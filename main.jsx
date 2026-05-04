import React from 'react';
import { createRoot } from 'react-dom/client';
import EvenlyApp from './App.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <EvenlyApp />
  </React.StrictMode>
);
