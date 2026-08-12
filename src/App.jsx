import { Route, Routes, Navigate } from "react-router-dom";
import Home from "./pages/Home.jsx";
import RouteResults from "./pages/RouteResults.jsx";
import Header from "./components/Header.jsx";

export default function App() {
  return (
    <div className="min-h-full flex flex-col bg-marta-bg text-marta-ink">
      <Header />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/route" element={<RouteResults />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
