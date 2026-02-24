#!/usr/bin/env bash
set -e

echo "==> Installing Python dependencies..."
pip install -r backend/requirements.txt

echo "==> Installing Node.js dependencies..."
cd frontend
npm install

echo "==> Building Next.js frontend (static export)..."
npm run build

echo "==> Build complete! Frontend exported to frontend/out/"
ls -la out/
