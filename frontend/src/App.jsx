import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import Navbar from "./components/common/Navbar";
import Footer from "./components/common/Footer";
import HomePage from "./pages/public/HomePage";

function ComingSoon({ title }) {
  return (
    <main className="container section">
      <h1>{title}</h1>
      <p className="text-muted" style={{ marginBlock: "20px" }}>
        This feature is currently under development.
      </p>
      <Link to="/" className="btn btn--primary btn--md">
        Back to home
      </Link>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        <Route path="/" element={<HomePage />} />

        <Route
          path="/doctors"
          element={<ComingSoon title="Find doctors" />}
        />

        <Route
          path="/clinics"
          element={<ComingSoon title="Our clinics" />}
        />

        <Route
          path="/about"
          element={<ComingSoon title="About BookMyDoc" />}
        />

        <Route
          path="/login"
          element={<ComingSoon title="Login" />}
        />

        <Route
          path="/appointments/book"
          element={<ComingSoon title="Book an appointment" />}
        />

        <Route
          path="*"
          element={<ComingSoon title="Page not found" />}
        />
        <Route path="/register" element={<ComingSoon title="Patient registration" />} />
      </Routes>
      <Footer />
    </BrowserRouter>
  );
}
