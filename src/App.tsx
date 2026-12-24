import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PlayerProvider } from 'components/Player';
import BirdPage from 'pages/BirdPage';
import HomePage from 'pages/HomePage';
import LegalPage from 'pages/LegalPage';
import MatchPage from 'pages/MatchPage';
import NotFoundPage from 'pages/NotFoundPage';
import './site.css';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 3, refetchOnWindowFocus: false } } });

const App = () => (
  <QueryClientProvider client={queryClient}>
    <PlayerProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/bird/:eBird" element={<BirdPage />} />
          <Route path="/match" element={<MatchPage />} />
          <Route path="/legal" element={<LegalPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </PlayerProvider>
  </QueryClientProvider>
);

export default App;
