import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
    subsets: ["latin"],
    weight: ["300", "400", "500", "600", "700", "800", "900"],
    variable: "--font-outfit",
});

export const metadata: Metadata = {
    title: "Pravah — AI-Powered Navi Mumbai Property Valuation",
    description:
        "Get instant, accurate property valuations across Navi Mumbai's key micro-markets using advanced XGBoost machine learning and SHAP-powered market intelligence.",
    keywords:
        "Navi Mumbai, House Price Predictor, Real Estate AI, Property Valuation, Vashi, Kharghar, Panvel, Belapur, XGBoost, SHAP",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className={outfit.variable}>
            <body>
                <nav className="navbar">
                    <div className="logo">Pravah AI</div>
                    <div className="nav-links">
                        <span className="nav-link-premium">
                            <span
                                style={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: "50%",
                                    background: "#34d399",
                                    display: "inline-block",
                                    boxShadow: "0 0 8px rgba(52,211,153,0.5)",
                                }}
                            />
                            Real-Time ML Engine
                        </span>
                    </div>
                </nav>
                {children}
            </body>
        </html>
    );
}
