import { ModelProvider } from './Models';
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import KeywordResearch from './pages/KeywordResearch';
import TechnicalAudit from './pages/TechnicalAudit';
import CompetitorAnalysis from './pages/CompetitorAnalysis';
import ContentOptimization from './pages/ContentOptimization';
import BlogWriter from './pages/BlogWriter';
import GoogleSearchConsole from './pages/GoogleSearchConsole';
import AIChat from './pages/AIChat';
import SEOImageGenerator from './pages/SEOImageGenerator';
import OrganicSales from './pages/OrganicSales';
import ProductTabs from './pages/ProductTabs';
import WpPostFinder from './pages/WpPostFinder';
import Settings from './pages/Settings';

export default function App() {
  return (
    <ModelProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="keywords" element={<KeywordResearch />} />
          <Route path="audit" element={<TechnicalAudit />} />
          <Route path="competitors" element={<CompetitorAnalysis />} />
          <Route path="content" element={<ContentOptimization />} />
          <Route path="blog" element={<BlogWriter />} />
          <Route path="product-tabs" element={<ProductTabs />} />
          <Route path="wp-post-finder" element={<WpPostFinder />} />
          <Route path="gsc" element={<GoogleSearchConsole />} />
          <Route path="chat" element={<AIChat />} />
          <Route path="images" element={<SEOImageGenerator />} />
          <Route path="sales" element={<OrganicSales />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
    </ModelProvider>
  );
}
