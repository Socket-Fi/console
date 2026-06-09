import Home from "./pages/home/Home";
import Header from "./common/Header";
import { Route, Routes, BrowserRouter as Router } from "react-router-dom";
import NotFound from "./not-found/NotFound";
import "./App.css";
import Footer from "./common/Footer";
import PrivacyPolicy from "./pages/privacy-policy/PrivacyPolicy";
import TermsAndConditions from "./pages/terms-&-conditions/TermsAndConditions";
import ScrollToTop from "./components/ScrollToTop";
import DevelopersPortal from "./pages/home/DevelopersPortal";

function App() {
  return (
    <div className="bg-[#f6f8fc]">
      <Router>
        <ScrollToTop />
        {/* <Header /> */}
        <Routes>
          <Route path="/" element={<DevelopersPortal />} />

          <Route path="privacy-policy" element={<PrivacyPolicy />} />
          <Route path="terms-&-conditions" element={<TermsAndConditions />} />

          <Route path="*" element={<NotFound />} />
        </Routes>

        {/* <Footer /> */}
      </Router>
    </div>
  );
}

export default App;
