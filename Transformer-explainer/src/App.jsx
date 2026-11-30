import { lazy } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';

// Code splitting: each page is its own chunk, loaded on first visit.
const Home = lazy(() => import('./pages/Home.jsx'));
const Introduction = lazy(() => import('./pages/Introduction.jsx'));
const Tokenization = lazy(() => import('./pages/Tokenization.jsx'));
const Embeddings = lazy(() => import('./pages/Embeddings.jsx'));
const SelfAttention = lazy(() => import('./pages/SelfAttention.jsx'));
const MultiHeadAttention = lazy(() => import('./pages/MultiHeadAttention.jsx'));
const FeedForward = lazy(() => import('./pages/FeedForward.jsx'));
const Architecture = lazy(() => import('./pages/Architecture.jsx'));
const Prediction = lazy(() => import('./pages/Prediction.jsx'));
const Playground = lazy(() => import('./pages/Playground.jsx'));
const About = lazy(() => import('./pages/About.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

function Guarded({ children }) {
  const { pathname } = useLocation();
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Guarded><Home /></Guarded>} />
        <Route path="learn">
          <Route index element={<Navigate to="introduction" replace />} />
          <Route path="introduction" element={<Guarded><Introduction /></Guarded>} />
          <Route path="tokenization" element={<Guarded><Tokenization /></Guarded>} />
          <Route path="embeddings" element={<Guarded><Embeddings /></Guarded>} />
          <Route path="self-attention" element={<Guarded><SelfAttention /></Guarded>} />
          <Route path="multi-head-attention" element={<Guarded><MultiHeadAttention /></Guarded>} />
          <Route path="feed-forward" element={<Guarded><FeedForward /></Guarded>} />
          <Route path="architecture" element={<Guarded><Architecture /></Guarded>} />
          <Route path="prediction" element={<Guarded><Prediction /></Guarded>} />
        </Route>
        <Route path="playground" element={<Guarded><Playground /></Guarded>} />
        <Route path="about" element={<Guarded><About /></Guarded>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
