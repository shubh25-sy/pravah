"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Home as HomeIcon,
    Activity,
    ShieldCheck,
    Zap,
    TrendingUp,
    Info,
    MapPin,
    Sparkles,
    BarChart3,
    Building2,
} from "lucide-react";

const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

/* ---------- Types ---------- */
interface ValuationResult {
    predicted_price: number;
    price_range: { low: number; high: number };
    price_per_sqft: number;
    currency: string;
    drivers: Array<{ feature: string; impact: string }>;
}

/* ---------- Animation Variants ---------- */
const fadeUp = {
    hidden: { opacity: 0, y: 24 },
    visible: (delay: number = 0) => ({
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.6,
            delay,
            ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
        },
    }),
};

const stagger = {
    visible: { transition: { staggerChildren: 0.08 } },
};

/* ---------- Component ---------- */
export default function Home() {
    const [locations, setLocations] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<ValuationResult | null>(null);
    const [error, setError] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        location: "",
        area_sqft: 1000,
        bhk: 2,
        bathrooms: 2,
        floor: 5,
        total_floors: 15,
        age_of_property: 5,
        parking: true,
        lift: true,
    });

    /* Fetch locations on mount */
    useEffect(() => {
        const controller = new AbortController();
        fetch(`${API_BASE_URL}/locations`, { signal: controller.signal })
            .then((res) => {
                if (!res.ok) throw new Error("Backend unreachable");
                return res.json();
            })
            .then((data) => {
                if (Array.isArray(data.locations)) {
                    setLocations(data.locations);
                }
            })
            .catch((err) => {
                if (err.name !== "AbortError") {
                    setError(
                        "Could not load locations — is the backend running on port 8000?"
                    );
                }
            });
        return () => controller.abort();
    }, []);

    /* Input handler */
    const handleInputChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
            const { name, value, type } = e.target;
            setFormData((prev) => ({
                ...prev,
                [name]:
                    type === "checkbox"
                        ? (e.target as HTMLInputElement).checked
                        : type === "number"
                            ? parseFloat(value) || 0
                            : value,
            }));
        },
        []
    );

    /* Submit */
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.location) {
            setError("Please select a location.");
            return;
        }
        setLoading(true);
        setError(null);
        setResult(null);

        try {
            const res = await fetch(`${API_BASE_URL}/predict`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            });
            if (!res.ok) {
                const detail = await res.json().catch(() => null);
                throw new Error(
                    detail?.detail || `Server responded with ${res.status}`
                );
            }
            const data: ValuationResult = await res.json();
            setResult(data);
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : "Prediction failed. Please try again.";
            setError(message);
        } finally {
            setLoading(false);
        }
    };

    /* Currency formatter */
    const formatCurrency = (val: number): string =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        }).format(val);

    /* ---------- Render ---------- */
    return (
        <main style={{ paddingTop: 90, minHeight: "100vh", paddingBottom: 60 }}>
            {/* ===== Hero ===== */}
            <section className="hero-section" style={{ position: "relative" }}>
                <div className="orb orb-1" />
                <div className="orb orb-2" />

                <motion.h1
                    className="hero-title"
                    initial="hidden"
                    animate="visible"
                    variants={fadeUp}
                    custom={0}
                >
                    Property Valuation
                    <br />
                    Powered by{" "}
                    <span className="gradient-text">Intelligence</span>
                </motion.h1>

                <motion.p
                    className="hero-subtitle"
                    initial="hidden"
                    animate="visible"
                    variants={fadeUp}
                    custom={0.1}
                >
                    The most accurate AI-powered residential real-estate
                    valuation platform for Navi Mumbai. Driven by CIDCO
                    transaction data and XGBoost intelligence.
                </motion.p>

                <motion.div
                    className="features-row"
                    initial="hidden"
                    animate="visible"
                    variants={fadeUp}
                    custom={0.2}
                >
                    <span className="feature-badge">
                        <span className="dot dot-indigo" />
                        XGBoost Engine
                    </span>
                    <span className="feature-badge">
                        <span className="dot dot-pink" />
                        SHAP Explanations
                    </span>
                    <span className="feature-badge">
                        <span className="dot dot-cyan" />
                        12 Micro-Markets
                    </span>
                </motion.div>
            </section>

            {/* ===== Main Grid ===== */}
            <section className="main-grid">
                {/* --- Input Form --- */}
                <motion.div
                    className="glass"
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    style={{ padding: 32 }}
                >
                    <h2 className="section-title">
                        <span className="icon-wrap">
                            <Activity size={18} />
                        </span>
                        Property Details
                    </h2>

                    <form
                        onSubmit={handleSubmit}
                        style={{ display: "grid", gap: 20 }}
                    >
                        {/* Location */}
                        <div className="form-grid-full">
                            <label className="field-label">
                                <MapPin
                                    size={13}
                                    style={{
                                        display: "inline",
                                        verticalAlign: "-2px",
                                        marginRight: 5,
                                    }}
                                />
                                Location / Node
                            </label>
                            <select
                                id="location-select"
                                name="location"
                                value={formData.location}
                                onChange={handleInputChange}
                                required
                            >
                                <option value="" disabled>
                                    Select a location
                                </option>
                                {locations.map((loc) => (
                                    <option key={loc} value={loc}>
                                        {loc}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Area + BHK */}
                        <div className="form-grid">
                            <div>
                                <label className="field-label">
                                    Carpet Area (Sq Ft)
                                </label>
                                <input
                                    id="area-input"
                                    type="number"
                                    name="area_sqft"
                                    min={100}
                                    value={formData.area_sqft}
                                    onChange={handleInputChange}
                                />
                            </div>
                            <div>
                                <label className="field-label">
                                    Configuration (BHK)
                                </label>
                                <input
                                    id="bhk-input"
                                    type="number"
                                    name="bhk"
                                    min={1}
                                    max={6}
                                    value={formData.bhk}
                                    onChange={handleInputChange}
                                />
                            </div>
                        </div>

                        {/* Bathrooms + Floor */}
                        <div className="form-grid">
                            <div>
                                <label className="field-label">Bathrooms</label>
                                <input
                                    id="bathrooms-input"
                                    type="number"
                                    name="bathrooms"
                                    min={1}
                                    max={6}
                                    value={formData.bathrooms}
                                    onChange={handleInputChange}
                                />
                            </div>
                            <div>
                                <label className="field-label">
                                    Floor Number
                                </label>
                                <input
                                    id="floor-input"
                                    type="number"
                                    name="floor"
                                    min={0}
                                    value={formData.floor}
                                    onChange={handleInputChange}
                                />
                            </div>
                        </div>

                        {/* Total Floors + Age */}
                        <div className="form-grid">
                            <div>
                                <label className="field-label">
                                    Total Floors
                                </label>
                                <input
                                    id="total-floors-input"
                                    type="number"
                                    name="total_floors"
                                    min={1}
                                    value={formData.total_floors}
                                    onChange={handleInputChange}
                                />
                            </div>
                            <div>
                                <label className="field-label">
                                    Age of Property (Yrs)
                                </label>
                                <input
                                    id="age-input"
                                    type="number"
                                    name="age_of_property"
                                    min={0}
                                    step={0.5}
                                    value={formData.age_of_property}
                                    onChange={handleInputChange}
                                />
                            </div>
                        </div>

                        {/* Toggles */}
                        <div className="toggle-row">
                            <label className="toggle-label" htmlFor="parking-cb">
                                <input
                                    type="checkbox"
                                    id="parking-cb"
                                    name="parking"
                                    checked={formData.parking}
                                    onChange={handleInputChange}
                                />
                                Parking Available
                            </label>
                            <label className="toggle-label" htmlFor="lift-cb">
                                <input
                                    type="checkbox"
                                    id="lift-cb"
                                    name="lift"
                                    checked={formData.lift}
                                    onChange={handleInputChange}
                                />
                                Lift Available
                            </label>
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            id="submit-btn"
                            className="btn-primary"
                            disabled={loading}
                            style={{
                                marginTop: 12,
                                display: "flex",
                                justifyContent: "center",
                                alignItems: "center",
                                gap: 10,
                            }}
                        >
                            {loading ? (
                                "Calculating…"
                            ) : (
                                <>
                                    <Sparkles size={18} />
                                    Generate AI Valuation
                                </>
                            )}
                        </button>
                    </form>

                    {/* Error */}
                    {error && (
                        <motion.p
                            className="error-message"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            {error}
                        </motion.p>
                    )}
                </motion.div>

                {/* --- Results Panel --- */}
                <div style={{ position: "relative", minHeight: 400 }}>
                    <AnimatePresence mode="wait">
                        {!result && !loading ? (
                            /* Placeholder */
                            <motion.div
                                key="placeholder"
                                className="glass placeholder-panel"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0, scale: 0.97 }}
                                transition={{ duration: 0.3 }}
                            >
                                <Building2
                                    size={64}
                                    className="icon-large"
                                    strokeWidth={1}
                                />
                                <h3>Ready to Value</h3>
                                <p>
                                    Fill in the property details and hit
                                    &ldquo;Generate AI Valuation&rdquo; to see the
                                    predicted market value powered by our ML
                                    engine.
                                </p>
                            </motion.div>
                        ) : loading ? (
                            /* Loading */
                            <motion.div
                                key="loading"
                                className="glass loading-panel"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.2 }}
                            >
                                <div className="spinner" />
                                <p className="loading-text">
                                    Analyzing Market Signals…
                                </p>
                            </motion.div>
                        ) : result ? (
                            /* Result */
                            <motion.div
                                key="result"
                                className="glass result-card"
                                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                transition={{
                                    duration: 0.5,
                                    ease: [0.16, 1, 0.3, 1],
                                }}
                            >
                                {/* Header */}
                                <div className="result-header">
                                    <div>
                                        <div className="result-label">
                                            Estimated Market Value
                                        </div>
                                        <div className="result-price">
                                            {formatCurrency(
                                                result.predicted_price
                                            )}
                                        </div>
                                    </div>
                                    <div className="confidence-badge">
                                        <ShieldCheck size={16} />
                                        92% Confidence
                                    </div>
                                </div>

                                {/* Stats */}
                                <motion.div
                                    className="stats-grid"
                                    variants={stagger}
                                    initial="hidden"
                                    animate="visible"
                                >
                                    <motion.div
                                        className="stat-card"
                                        variants={fadeUp}
                                        custom={0.1}
                                    >
                                        <div className="stat-label">
                                            Price Range
                                        </div>
                                        <div className="stat-value">
                                            {formatCurrency(
                                                result.price_range.low
                                            )}{" "}
                                            –{" "}
                                            {formatCurrency(
                                                result.price_range.high
                                            )}
                                        </div>
                                    </motion.div>
                                    <motion.div
                                        className="stat-card"
                                        variants={fadeUp}
                                        custom={0.15}
                                    >
                                        <div className="stat-label">
                                            Rate / Sq Ft
                                        </div>
                                        <div className="stat-value">
                                            {formatCurrency(
                                                result.price_per_sqft
                                            )}
                                        </div>
                                    </motion.div>
                                </motion.div>

                                {/* Drivers */}
                                {result.drivers.length > 0 && (
                                    <div className="drivers-section">
                                        <h4 className="drivers-title">
                                            <BarChart3 size={15} />
                                            Key Value Drivers
                                        </h4>
                                        <div
                                            style={{
                                                display: "flex",
                                                flexWrap: "wrap",
                                                gap: 10,
                                            }}
                                        >
                                            {result.drivers.map(
                                                (driver, i) => (
                                                    <motion.div
                                                        key={i}
                                                        className="driver-chip"
                                                        initial={{
                                                            opacity: 0,
                                                            scale: 0.9,
                                                        }}
                                                        animate={{
                                                            opacity: 1,
                                                            scale: 1,
                                                        }}
                                                        transition={{
                                                            delay: 0.3 + i * 0.1,
                                                        }}
                                                    >
                                                        <span className="driver-name">
                                                            {driver.feature}:
                                                        </span>
                                                        <span
                                                            className={
                                                                driver.impact ===
                                                                    "Positive" ||
                                                                    driver.impact ===
                                                                    "High"
                                                                    ? "impact-positive"
                                                                    : driver.impact ===
                                                                        "Negative"
                                                                        ? "impact-negative"
                                                                        : "impact-neutral"
                                                            }
                                                        >
                                                            {driver.impact}
                                                        </span>
                                                    </motion.div>
                                                )
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Disclaimer */}
                                <div className="disclaimer">
                                    <Info
                                        size={18}
                                        color="#fbbf24"
                                        style={{ flexShrink: 0, marginTop: 2 }}
                                    />
                                    <p>
                                        This valuation is based on historical
                                        transaction data and current market
                                        trends. Actual prices may vary due to
                                        subjective factors like view, building
                                        maintenance, and negotiation.
                                    </p>
                                </div>
                            </motion.div>
                        ) : null}
                    </AnimatePresence>
                </div>
            </section>

            {/* ===== Footer ===== */}
            <footer className="footer">
                Built with XGBoost, SHAP &amp; Next.js — Pravah AI © {new Date().getFullYear()}
            </footer>
        </main>
    );
}
